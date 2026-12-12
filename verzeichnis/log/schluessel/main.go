// schluessel legt die Schlüssel des Prototyps in einem Ordner an (Aufruf über verzeichnis/schluessel.sh).
//
// Vorhandene private Dateien bleiben unangetastet. Die öffentlichen Dateien werden jedes Mal aus den privaten
// abgeleitet, damit beide immer zusammenpassen. Private Schlüssel werden nie ausgegeben.
package main

import (
	"crypto/rand"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"os"
	"path/filepath"
	"strings"

	fnote "github.com/transparency-dev/formats/note"
	"github.com/transparency-dev/formats/policy"
	"golang.org/x/mod/sumdb/note"
)

// Name des Logs: steht im Schlüssel und als erste Zeile (Origin) in jedem Prüfpunkt.
const logName = "love-bln-world/verzeichnis-prototyp"

var ordner = flag.String("ordner", "/secrets", "Zielordner")

func main() {
	flag.Parse()
	log.SetFlags(0)
	oeffentlich := filepath.Join(*ordner, "oeffentlich")
	pruefe(os.MkdirAll(oeffentlich, 0o755))

	logVKey := signaturschluessel("log", logName)
	var regel strings.Builder
	fmt.Fprintf(&regel, "# Zeugen-Regel (C2SP tlog-policy): 2 von 3 Zeugen müssen gegenzeichnen.\nlog %s\n", logVKey)
	for _, zeuge := range []string{"zeuge-a", "zeuge-b", "zeuge-c"} {
		// Zeugen zeichnen mit Zeitstempel (cosignature/v1) und brauchen dafür eine eigene Schlüsselform.
		vkey, err := fnote.VKeyToCosignatureV1(signaturschluessel(zeuge, zeuge))
		pruefe(err)
		fmt.Fprintf(&regel, "witness %s %s http://%s:8100\n", zeuge, vkey, zeuge)
	}
	regel.WriteString("group zeugen 2 zeuge-a zeuge-b zeuge-c\nquorum zeugen\n")
	pruefe((&policy.TLogPolicy{}).Unmarshal([]byte(regel.String())))

	for _, club := range []string{"club-a", "club-b"} {
		geheimnis := make([]byte, 32)
		_, err := rand.Read(geheimnis)
		pruefe(err)
		schreibeNeu(club, fmt.Sprintf("%x", geheimnis))
	}

	logs := fmt.Sprintf("Logs:\n  - Origin: %s\n    URL: http://log:2024\n    PublicKey: %s\n", logName, logVKey)
	pruefe(os.WriteFile(filepath.Join(oeffentlich, "zeugen-regel"), []byte(regel.String()), 0o644))
	pruefe(os.WriteFile(filepath.Join(oeffentlich, "logs.yaml"), []byte(logs), 0o644))
}

// signaturschluessel legt bei Bedarf einen Ed25519-Schlüssel an und gibt den öffentlichen Teil zurück.
func signaturschluessel(datei, name string) string {
	geheim, _, err := note.GenerateKey(rand.Reader, name)
	pruefe(err)
	schreibeNeu(datei, geheim)
	roh, err := os.ReadFile(filepath.Join(*ordner, datei))
	pruefe(err)
	vkey, err := oeffentlicherTeil(string(roh))
	if err != nil {
		log.Fatalf("%s: %v", datei, err)
	}
	return vkey
}

func schreibeNeu(datei, inhalt string) {
	f, err := os.OpenFile(filepath.Join(*ordner, datei), os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o600)
	if errors.Is(err, fs.ErrExist) {
		fmt.Println(datei, "vorhanden, bleibt")
		return
	}
	pruefe(err)
	_, err = f.WriteString(inhalt)
	pruefe(errors.Join(err, f.Close()))
	fmt.Println(datei, "angelegt")
}

func pruefe(err error) {
	if err != nil {
		log.Fatal(err)
	}
}
