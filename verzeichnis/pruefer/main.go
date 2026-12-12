// gegenzeichnung holt den Prüfpunkt des Logs und prüft ihn gegen die Zeugen-Regel (Werkzeug für pruefer.py).
//
// Endstand 0 = vom Log signiert und nach der Regel gegengezeichnet; nur dann Ausgabe "<Größe> <Wurzelwert in Base64>".
// Endstand 1 = nicht gegengezeichnet, 2 = Regel oder Prüfpunkt nicht lesbar.
package main

import (
	"encoding/base64"
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"

	"github.com/transparency-dev/formats/policy"
)

var (
	adresse = flag.String("log", "http://log:2024", "Adresse des Logs")
	regel   = flag.String("zeugen-regel", "/etc/verzeichnis/zeugen-regel", "Zeugen-Regel im Format C2SP tlog-policy")
)

func main() {
	flag.Parse()
	roh, err := os.ReadFile(*regel)
	beiFehler(err)
	var zeugen policy.TLogPolicy
	beiFehler(zeugen.Unmarshal(roh))
	if zeugen.Quorum == "none" {
		beiFehler(fmt.Errorf("zeugen-regel ohne Zeugen"))
	}
	punkt, err := hole(*adresse + "/checkpoint")
	beiFehler(err)

	// Verify prüft die Signatur des Logs, seinen Namen in der ersten Zeile und die Gegenzeichnungen in einem.
	geprueft, err := zeugen.Verify(punkt)
	if err != nil {
		fmt.Fprintln(os.Stderr, "nicht gegengezeichnet:", err)
		os.Exit(1)
	}
	fmt.Println(geprueft.Size, base64.StdEncoding.EncodeToString(geprueft.Hash))
}

func hole(url string) ([]byte, error) {
	// Eigener Transport, also ohne Proxy: Das Log liegt im internen Netz.
	antwort, err := (&http.Client{Timeout: 15 * time.Second, Transport: &http.Transport{}}).Get(url)
	if err != nil {
		return nil, err
	}
	defer antwort.Body.Close()
	if antwort.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%s antwortet mit %s", url, antwort.Status)
	}
	return io.ReadAll(io.LimitReader(antwort.Body, 1<<20))
}

func beiFehler(err error) {
	if err != nil {
		fmt.Fprintln(os.Stderr, "nicht lesbar:", err)
		os.Exit(2)
	}
}
