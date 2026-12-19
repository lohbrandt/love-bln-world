// verzeichnis-log: kleines Programm um die Bibliothek Tessera (POSIX-Ablage).
//
//	POST /add        Körper = ein Eintrag, Antwort = Index als Zahl (erst, wenn er dauerhaft im Log steht)
//	                 Mit Kopfzeile X-Groesse: N nur, wenn das Log genau N Einträge hat, sonst 412
//	GET  /checkpoint letzter veröffentlichter Prüfpunkt, gegengezeichnet nach der Zeugen-Regel
//	GET  /tile/...   Kacheln und Eintragsbündel nach C2SP tlog-tiles
//	GET  /groesse    Zahl der Einträge im Log, auch solcher, die noch kein Prüfpunkt abdeckt
//	GET  /gesund     200, sobald das Log Einträge annimmt
//
// Gleiche Einträge werden absichtlich NICHT zusammengefasst (anders als im Beispiel der Quelle): Ein Fisch darf am
// selben Tag zweimal schwimmen, und das ergibt zweimal dieselbe Zeile.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"sync"
	"syscall"
	"time"

	fnote "github.com/transparency-dev/formats/note"
	"github.com/transparency-dev/formats/policy"
	"github.com/transparency-dev/tessera"
	"github.com/transparency-dev/tessera/storage/posix"
)

// Die Schnittstelle nimmt höchstens 4 KiB an; mehr braucht auch das Log nicht.
const maxEintrag = 4096

var (
	ablage     = flag.String("ablage", "/daten", "Ordner für das Log")
	horcht     = flag.String("horcht", ":2024", "Adresse, auf der das Log horcht")
	schluessel = flag.String("schluessel", "/run/secrets/log", "Datei mit dem Signaturschlüssel des Logs")
	regel      = flag.String("zeugen-regel", "/etc/verzeichnis/zeugen-regel", "Zeugen-Regel im Format C2SP tlog-policy")
	pruefe     = flag.String("pruefe", "", "nur diese Adresse abfragen und enden (für den healthcheck)")
)

func main() {
	flag.Parse()
	if err := start(); err != nil {
		slog.Error("Log beendet", slog.Any("fehler", err))
		os.Exit(1)
	}
}

func start() error {
	if *pruefe != "" {
		return frage(*pruefe)
	}
	ctx, stopp := signal.NotifyContext(context.Background(), syscall.SIGTERM, os.Interrupt)
	defer stopp()

	roh, err := os.ReadFile(*schluessel)
	if err != nil {
		return err
	}
	unterschrift, err := fnote.NewSigner(string(roh))
	if err != nil {
		return fmt.Errorf("signaturschlüssel: %w", err)
	}
	if roh, err = os.ReadFile(*regel); err != nil {
		return err
	}
	var zeugen policy.TLogPolicy
	if err := zeugen.Unmarshal(roh); err != nil {
		return fmt.Errorf("zeugen-regel: %w", err)
	}
	if zeugen.Quorum == "none" {
		return errors.New("zeugen-regel ohne Zeugen: Das Log startet nicht")
	}

	treiber, err := posix.New(ctx, posix.Config{Path: *ablage})
	if err != nil {
		return err
	}
	// Ohne FailOpen: Reichen die Gegenzeichnungen nicht, bleibt der alte Prüfpunkt stehen.
	// Der Kontext ist bewusst nicht ctx, damit beim Beenden der letzte Prüfpunkt noch entstehen kann.
	log, beende, leser, err := tessera.NewAppender(context.Background(), treiber, tessera.NewAppendOptions().
		WithCheckpointSigner(unterschrift).
		WithCheckpointInterval(time.Second).
		WithCheckpointPublicationTimeout(5*time.Second).
		WithBatching(256, 100*time.Millisecond).
		WithShutdownTimeout(5*time.Second).
		WithWitnessPolicy(zeugen, &tessera.WitnessOptions{Timeout: 3 * time.Second}))
	if err != nil {
		return err
	}

	wege := http.NewServeMux()
	wege.HandleFunc("POST /add", anhaengen(log, leser))
	dateien := http.FileServer(http.Dir(*ablage))
	wege.Handle("GET /checkpoint", dateien)
	wege.Handle("GET /tile/", dateien)
	wege.HandleFunc("GET /groesse", groesse(leser))
	wege.HandleFunc("GET /gesund", func(w http.ResponseWriter, _ *http.Request) { fmt.Fprintln(w, "ok") })

	server := &http.Server{Addr: *horcht, Handler: wege, ReadTimeout: 10 * time.Second}
	ende := make(chan error, 1)
	go func() { ende <- server.ListenAndServe() }()
	select {
	case err := <-ende:
		return err
	case <-ctx.Done():
	}
	frist, fertig := context.WithTimeout(context.Background(), 8*time.Second)
	defer fertig()
	return errors.Join(server.Shutdown(frist), beende(frist))
}

// anhaengen nimmt immer nur einen Eintrag zur gleichen Zeit an: Größe prüfen, anhängen und auf das Ergebnis warten
// gehören zusammen. Das läuft auch zu Ende, wenn die Gegenseite nicht mehr wartet; sonst könnte ein Eintrag noch
// nach der nächsten Prüfung ankommen.
func anhaengen(log *tessera.Appender, leser tessera.LogReader) http.HandlerFunc {
	var einzeln sync.Mutex
	return func(w http.ResponseWriter, r *http.Request) {
		eintrag, err := io.ReadAll(http.MaxBytesReader(w, r.Body, maxEintrag))
		var zuGross *http.MaxBytesError
		switch {
		case errors.As(err, &zuGross):
			http.Error(w, "eintrag zu gross", http.StatusRequestEntityTooLarge)
			return
		case err != nil || len(eintrag) == 0:
			http.Error(w, "eintrag fehlt", http.StatusBadRequest)
			return
		}
		ctx := context.WithoutCancel(r.Context())
		einzeln.Lock()
		defer einzeln.Unlock()
		if erwartet := r.Header.Get("X-Groesse"); erwartet != "" {
			soll, err := strconv.ParseUint(erwartet, 10, 64)
			if err != nil {
				http.Error(w, "x-groesse ungueltig", http.StatusBadRequest)
				return
			}
			ist, err := leser.IntegratedSize(ctx)
			if err != nil {
				slog.Error("Größe nicht lesbar", slog.Any("fehler", err))
				http.Error(w, "groesse nicht lesbar", http.StatusServiceUnavailable)
				return
			}
			if ist != soll {
				http.Error(w, "andere groesse", http.StatusPreconditionFailed)
				return
			}
		}
		index, err := log.Add(ctx, tessera.NewEntry(eintrag))()
		if err != nil {
			slog.Error("Anhängen fehlgeschlagen", slog.Any("fehler", err))
			http.Error(w, "nicht angehaengt", http.StatusServiceUnavailable)
			return
		}
		fmt.Fprintf(w, "%d", index.Index)
	}
}

// groesse nennt den Stand, bis zu dem Einträge gelesen werden können. Der Prüfpunkt kann dahinter zurückliegen, solange
// Gegenzeichnungen fehlen.
func groesse(leser tessera.LogReader) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		zahl, err := leser.IntegratedSize(r.Context())
		if err != nil {
			slog.Error("Größe nicht lesbar", slog.Any("fehler", err))
			http.Error(w, "groesse nicht lesbar", http.StatusServiceUnavailable)
			return
		}
		fmt.Fprintf(w, "%d", zahl)
	}
}

func frage(adresse string) error {
	antwort, err := (&http.Client{Timeout: 2 * time.Second}).Get(adresse)
	if err != nil {
		return err
	}
	defer antwort.Body.Close()
	if antwort.StatusCode != http.StatusOK {
		return fmt.Errorf("%s antwortet mit %s", adresse, antwort.Status)
	}
	return nil
}
