// sonde fragt für den healthcheck, ob der Zeuge antwortet (das Laufzeit-Image hat weder Shell noch curl).
// Der Zeuge kennt nur POST /add-checkpoint; ein GET beantwortet er mit 405, und genau das heißt: Er ist da.
package main

import (
	"net/http"
	"os"
	"time"
)

func main() {
	antwort, err := (&http.Client{Timeout: 2 * time.Second}).Get("http://127.0.0.1:8100/add-checkpoint")
	if err != nil || antwort.StatusCode != http.StatusMethodNotAllowed {
		os.Exit(1)
	}
}
