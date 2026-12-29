package contenttest

import (
	"encoding/base64"
	"encoding/hex"
	"testing"
)

func TestHasFindsEachForm(t *testing.T) {
	const text = "Bakso Pak Min"
	for _, content := range []string{
		"x" + text + "x",
		hex.EncodeToString([]byte("1" + text)),
		base64.StdEncoding.EncodeToString([]byte(text)),
		base64.StdEncoding.EncodeToString([]byte("1" + text + "1")),
		base64.RawURLEncoding.EncodeToString([]byte("12" + text + "12")),
		"B\x00a\x00k\x00s\x00o\x00 \x00P\x00a\x00k\x00 \x00M\x00i\x00n\x00",
	} {
		if !Has([]byte(content), text) {
			t.Errorf("the search does not find %q", content)
		}
	}
	if Has([]byte("Bakso Pak Mun"), text) {
		t.Error("the search finds a different text")
	}
}
