package locked_test

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/hkdf"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"slices"
	"strings"
	"testing"

	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

const label = "financement/v1/"

var format1Types = map[string]byte{"wallet": 1, "category": 2, "record": 3, "favorite": 4, "phone": 5, "note": 6}

type content struct {
	Type string `json:"type"`
	ID   string `json:"id"`
}

func derive(t *testing.T, key, salt []byte, name string) []byte {
	t.Helper()
	derived, err := hkdf.Key(sha256.New, key, salt, label+name+"\x00", 32)
	if err != nil {
		t.Fatal(err)
	}
	return derived
}

func open(t *testing.T, examples lockedtest.Format2, change locked.Change, want json.RawMessage) content {
	t.Helper()
	block, err := aes.NewCipher(derive(t, examples.DataKeys[change.Header.Key-1].Key, examples.Copy, "changes"))
	if err != nil {
		t.Fatal(err)
	}
	sealed, err := cipher.NewGCM(block)
	if err != nil {
		t.Fatal(err)
	}
	plain, err := sealed.Open(nil, change.Box[:sealed.NonceSize()], change.Box[sealed.NonceSize():], change.Header.Raw)
	if err != nil {
		t.Fatal(err)
	}
	var text string
	if err := json.Unmarshal(want, &text); err != nil {
		t.Fatal(err)
	}
	expected := make([]byte, 2048)
	binary.BigEndian.PutUint32(expected, uint32(len(text)))
	copy(expected[4:], text)
	if !bytes.Equal(plain, expected) {
		t.Fatal("the box does not have the bytes of the content")
	}
	var opened content
	if err := json.Unmarshal([]byte(text), &opened); err != nil {
		t.Fatal(err)
	}
	return opened
}

func typeNumber(examples lockedtest.Format2, name string) byte {
	if number, found := format1Types[name]; found {
		return number
	}
	return examples.Types[name]
}

func itemOf(t *testing.T, examples lockedtest.Format2, kind, id string) locked.Hash {
	t.Helper()
	raw, err := hex.DecodeString(strings.ReplaceAll(id, "-", ""))
	if err != nil {
		t.Fatal(err)
	}
	mac := hmac.New(sha256.New, derive(t, examples.DataKeys[0].Key, examples.Copy, "items"))
	mac.Write([]byte(label + "item\x00"))
	mac.Write([]byte{typeNumber(examples, kind)})
	mac.Write(raw)
	return locked.Hash(mac.Sum(nil))
}

func codeOfTheApp(header locked.Header, kind byte) string {
	switch {
	case header.Format > 2:
		return "format_new"
	case len(header.Raw) > 180+16*len(header.Removes):
		return "header_bad"
	case kind == 0 || (kind > 6) != (header.Format == 2):
		return "content_bad"
	}
	return "accept"
}

func signedSend(send lockedtest.Send) locked.Send {
	signed := locked.Send{Phone: locked.ID(send.Phone), First: send.First, Signature: send.Signature}
	for _, hash := range send.Hashes {
		signed.Hashes = append(signed.Hashes, locked.Hash(hash))
	}
	return signed
}

func TestExamplesOfFormat2(t *testing.T) {
	examples := lockedtest.LoadFormat2(t)
	used := map[string]bool{}
	for _, item := range examples.Cases {
		t.Run(item.Name, func(t *testing.T) {
			send := examples.Sends[item.Send]
			if len(send.Changes) != len(item.Stage3) {
				t.Fatalf("%d changes and %d results", len(send.Changes), len(item.Stage3))
			}
			history := examples.History(t, 1)
			chain := history.Chain(locked.ID(send.Phone))
			var previous locked.Hash
			for index, name := range send.Changes {
				used[name] = true
				example := examples.Changes[name]
				change, err := locked.ParseChange(example.Header, examples.Box(send, name), locked.Hash(example.BoxHash))
				if err != nil {
					t.Fatalf("%s: %v", name, err)
				}
				header := change.Header
				if !bytes.Equal(change.Hash[:], example.Hash) {
					t.Fatalf("%s: different hash", name)
				}
				if header.Number != send.First+uint32(index) || header.Previous != previous {
					t.Fatalf("%s: the number or the previous hash is not correct", name)
				}
				for _, err := range []error{history.CheckChange(signedSend(send), change), history.CheckOpen(header), chain.Check(change)} {
					if err != nil {
						t.Fatalf("%s: %v", name, err)
					}
				}
				chain.Know(header.Number, header.Change, change.Hash, header.Previous)
				previous = change.Hash
				opened := open(t, examples, change, example.Content)
				if header.Item != itemOf(t, examples, opened.Type, opened.ID) {
					t.Errorf("%s: different locked number of the item", name)
				}
				if got := codeOfTheApp(header, typeNumber(examples, opened.Type)); got != item.Stage3[index] {
					t.Errorf("%s: got %s, want %s", name, got, item.Stage3[index])
				}
			}
		})
	}
	if len(used) != len(examples.Changes) {
		t.Errorf("the cases use %d of %d changes", len(used), len(examples.Changes))
	}
	for _, item := range examples.Items {
		if locked.Hash(item.Item) != itemOf(t, examples, item.Type, item.ID) {
			t.Errorf("%s %s: different locked number", item.Type, item.ID)
		}
	}
}

func TestChangedBytesOfFormat2AreRefused(t *testing.T) {
	examples := lockedtest.LoadFormat2(t)
	history := examples.History(t, 1)
	send := examples.Sends["limit-in-format-3"]
	example := examples.Changes["limit-in-format-3"]
	check := func(header, box, signature []byte) string {
		signed := signedSend(send)
		signed.Signature = signature
		change, err := locked.ParseChange(header, box, locked.Hash(example.BoxHash))
		if err == nil {
			err = history.CheckChange(signed, change)
		}
		return codeOf(err)
	}
	changed := func(raw []byte, position int) []byte {
		other := slices.Clone(raw)
		other[position] ^= 1
		return other
	}
	header, box := []byte(example.Header), examples.Box(send, "limit-in-format-3")
	noFormat := slices.Clone(header)
	noFormat[4], noFormat[5] = 0, 0
	for name, got := range map[string][2]string{
		"no change":           {check(header, box, send.Signature), "accept"},
		"format 0":            {check(noFormat, box, send.Signature), "header_bad"},
		"changed header byte": {check(changed(header, 60), box, send.Signature), "not_signed"},
		"changed format":      {check(changed(header, 5), box, send.Signature), "not_signed"},
		"changed box byte":    {check(header, changed(box, 40), send.Signature), "box_damaged"},
		"changed signature":   {check(header, box, changed(send.Signature, 0)), "signature_bad"},
	} {
		if got[0] != got[1] {
			t.Errorf("%s: got %s, want %s", name, got[0], got[1])
		}
	}
}
