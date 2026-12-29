package locked_test

import (
	"bytes"
	"encoding/binary"
	"errors"
	"slices"
	"testing"

	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

var checkedByApp = []string{"wait", "format_new", "missing", "emptied", "box_bad", "content_bad", "item_wrong"}

func codeOf(err error) string {
	var refusal locked.Refusal
	if errors.As(err, &refusal) {
		return string(refusal)
	}
	return "accept"
}

func TestExamplesOfTheList(t *testing.T) {
	examples := lockedtest.Load(t)
	examples.History(t, len(examples.List))
	for _, item := range examples.ListRefuse {
		t.Run(item.Name, func(t *testing.T) {
			history := examples.History(t, item.After)
			want := item.Expect
			if item.CheckedBy == "app" {
				want = "accept"
			}
			if _, err := history.Add(examples.Step(item.Entry)); codeOf(err) != want {
				t.Fatalf("got %s, want %s", codeOf(err), want)
			}
		})
	}
}

func TestExamplesOfTheChanges(t *testing.T) {
	examples := lockedtest.Load(t)
	for _, item := range examples.Receive {
		t.Run(item.Name, func(t *testing.T) {
			history := examples.History(t, item.List)
			receiver := receiver{examples: examples, history: history, chains: map[locked.ID]*locked.Chain{}}
			for _, code := range receiver.page(item.Before) {
				if code != "accept" {
					t.Fatalf("a change before the page got %s", code)
				}
			}
			for index, code := range receiver.page(item.Page) {
				want := item.Expect[index]
				if slices.Contains(checkedByApp, want) {
					want = "accept"
				}
				if code != want {
					t.Errorf("change %d got %s, want %s", index, code, want)
				}
			}
		})
	}
}

type receiver struct {
	examples lockedtest.Examples
	history  *locked.History
	chains   map[locked.ID]*locked.Chain
}

func (r receiver) page(sends []string) []string {
	var codes []string
	byPhone := map[locked.ID]map[int]locked.Change{}
	for _, name := range sends {
		send := r.examples.Sends[name]
		signed := locked.Send{Phone: locked.ID(send.Phone), First: send.First, Signature: send.Signature}
		for _, hash := range send.Hashes {
			signed.Hashes = append(signed.Hashes, locked.Hash(hash))
		}
		for _, changeName := range send.Changes {
			example := r.examples.Changes[changeName]
			change, err := locked.ParseChange(example.Header, r.examples.Box(send, changeName), locked.Hash(example.BoxHash))
			if err == nil && !bytes.Equal(change.Hash[:], example.Hash) {
				err = errors.New("different hash")
			}
			if err == nil {
				err = r.history.CheckChange(signed, change)
			}
			if err == nil {
				err = r.history.CheckOpen(change.Header)
			}
			codes = append(codes, codeOf(err))
			if err == nil {
				phone := change.Header.Phone
				if byPhone[phone] == nil {
					byPhone[phone] = map[int]locked.Change{}
				}
				byPhone[phone][len(codes)-1] = change
			}
		}
	}
	for phone, changes := range byPhone {
		if r.chains[phone] == nil {
			r.chains[phone] = r.history.Chain(phone)
		}
		for _, index := range r.chains[phone].Order(changes) {
			change := changes[index]
			if err := r.chains[phone].Check(change); err != nil {
				codes[index] = codeOf(err)
				continue
			}
			r.chains[phone].Know(change.Header.Number, change.Header.Change, change.Hash, change.Header.Previous)
		}
	}
	return codes
}

func TestSessionSignature(t *testing.T) {
	examples := lockedtest.Load(t)
	newest := examples.History(t, 1).Newest()
	signed := func(session lockedtest.Session) bool {
		phone, found := newest.Phone(locked.ID(session.Phone))
		return found && locked.SessionSigned(newest.Account, newest.Copy, phone, locked.TokenHash(session.Token), session.Signature)
	}
	if !signed(examples.Session) {
		t.Error("the correct signature was refused")
	}
	for _, session := range examples.SessionsRefuse {
		if signed(session.Session) {
			t.Errorf("%s was accepted", session.Name)
		}
	}
}

func TestHeaderHasAtMost4096Ids(t *testing.T) {
	short := lockedtest.Load(t).Changes["a1"].Header[:178]
	for count, want := range map[int]string{0: "accept", 4096: "accept", 4097: "header_bad"} {
		header := binary.BigEndian.AppendUint16(slices.Clone([]byte(short)), uint16(count))
		header = append(header, make([]byte, 16*count)...)
		parsed, err := locked.ParseHeader(header)
		if codeOf(err) != want {
			t.Errorf("%d ids got %s, want %s", count, codeOf(err), want)
		}
		if err == nil && len(parsed.Removes) != count {
			t.Errorf("%d ids gave %d", count, len(parsed.Removes))
		}
	}
}

func FuzzParse(f *testing.F) {
	examples := lockedtest.Load(f)
	f.Add([]byte(examples.Changes["a1"].Header))
	f.Add([]byte(examples.Step(examples.List[3].Entry).Entry))
	f.Fuzz(func(t *testing.T, raw []byte) {
		_, _ = locked.ParseHeader(raw)
		_, _ = locked.ParseEntry(raw)
	})
}
