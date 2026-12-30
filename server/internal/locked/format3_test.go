package locked_test

import (
	"bytes"
	"maps"
	"slices"
	"testing"

	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

func codeOfTheStage4App(header locked.Header, kind byte) string {
	format := uint16(1)
	switch {
	case kind > 11:
		format = 3
	case kind > 6:
		format = 2
	}
	switch {
	case header.Format > 3:
		return "format_new"
	case len(header.Raw) > 180+16*len(header.Removes):
		return "header_bad"
	case kind == 0 || format != header.Format:
		return "content_bad"
	}
	return "accept"
}

func TestExamplesOfFormat3(t *testing.T) {
	stage3 := lockedtest.LoadFormat2(t)
	examples := lockedtest.LoadFormat3(t)
	added := examples.Types
	examples.Types = maps.Clone(stage3.Types)
	maps.Copy(examples.Types, added)
	used := map[string]bool{}
	seen := map[byte]bool{}
	for _, item := range examples.Cases {
		t.Run(item.Name, func(t *testing.T) {
			send := examples.Sends[item.Send]
			if len(send.Changes) != len(item.Stage3) || len(send.Changes) != len(item.Stage4) {
				t.Fatalf("%d changes, %d and %d results", len(send.Changes), len(item.Stage3), len(item.Stage4))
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
				seen[typeNumber(examples, opened.Type)] = true
				if got := codeOfTheApp(header, typeNumber(stage3, opened.Type)); got != item.Stage3[index] {
					t.Errorf("%s in stage 3: got %s, want %s", name, got, item.Stage3[index])
				}
				if got := codeOfTheStage4App(header, typeNumber(examples, opened.Type)); got != item.Stage4[index] {
					t.Errorf("%s in stage 4: got %s, want %s", name, got, item.Stage4[index])
				}
			}
		})
	}
	if len(used) != len(examples.Changes) {
		t.Errorf("the cases use %d of %d changes", len(used), len(examples.Changes))
	}
	for name, number := range added {
		if !seen[number] {
			t.Errorf("no change of the type %s", name)
		}
	}
	for _, item := range examples.Items {
		if locked.Hash(item.Item) != itemOf(t, examples, item.Type, item.ID) {
			t.Errorf("%s %s: different locked number", item.Type, item.ID)
		}
	}
}

func TestChangedBytesOfFormat3AreRefused(t *testing.T) {
	examples := lockedtest.LoadFormat3(t)
	history := examples.History(t, 1)
	send := examples.Sends["all"]
	name := "bill"
	example := examples.Changes[name]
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
	header, box := []byte(example.Header), examples.Box(send, name)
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
