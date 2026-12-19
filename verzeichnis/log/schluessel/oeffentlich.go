package main

import (
	"crypto/ed25519"
	"encoding/base64"
	"errors"
	"strings"

	"golang.org/x/mod/sumdb/note"
)

// oeffentlicherTeil leitet aus PRIVATE+KEY+<name>+<hash>+<base64(0x01 || seed)> den öffentlichen Schlüssel ab.
func oeffentlicherTeil(geheim string) (string, error) {
	unterschrift, err := note.NewSigner(geheim) // prüft Form, Verfahren und Hash
	if err != nil {
		return "", err
	}
	teile := strings.SplitN(geheim, "+", 5)
	roh, err := base64.StdEncoding.DecodeString(teile[len(teile)-1])
	if err != nil || len(roh) != 1+ed25519.SeedSize {
		return "", errors.New("unerwartete Schlüsselform")
	}
	offen := ed25519.NewKeyFromSeed(roh[1:]).Public().(ed25519.PublicKey)
	return note.NewEd25519VerifierKey(unterschrift.Name(), offen)
}
