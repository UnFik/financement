package lockedtest

import (
	"encoding/hex"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"financement/server/internal/locked"
)

type Bytes []byte

func (b *Bytes) UnmarshalText(text []byte) error {
	decoded, err := hex.DecodeString(string(text))
	*b = decoded
	return err
}

type Send struct {
	Phone     Bytes             `json:"phone"`
	First     uint32            `json:"first"`
	Hashes    []Bytes           `json:"hashes"`
	Signature Bytes             `json:"signature"`
	Changes   []string          `json:"changes"`
	Empty     []string          `json:"empty"`
	Exchange  map[string]string `json:"exchange"`
}

type Change struct {
	Header  Bytes           `json:"header"`
	Box     string          `json:"box"`
	BoxHash Bytes           `json:"box_hash"`
	Hash    Bytes           `json:"hash"`
	Content json.RawMessage `json:"content"`
}

type Entry struct {
	Entry         Bytes `json:"entry"`
	Signature     Bytes `json:"signature"`
	CodeSignature Bytes `json:"code_signature"`
}

type ListCase struct {
	Name      string `json:"name"`
	After     int    `json:"after"`
	Entry     string `json:"entry"`
	Expect    string `json:"expect"`
	CheckedBy string `json:"checked_by"`
}

type ReceiveCase struct {
	Name   string   `json:"name"`
	List   int      `json:"list"`
	Before []string `json:"before"`
	Page   []string `json:"page"`
	Expect []string `json:"expect"`
}

type KeyBox struct {
	Name     string `json:"name"`
	Key      int    `json:"key"`
	Receiver Bytes  `json:"receiver"`
	Box      Bytes  `json:"box"`
}

type Session struct {
	Phone     Bytes `json:"phone"`
	Token     Bytes `json:"token"`
	Signature Bytes `json:"signature"`
}

type Examples struct {
	Account  Bytes `json:"account"`
	Copy     Bytes `json:"copy"`
	DataKeys []struct {
		Key Bytes `json:"key"`
	} `json:"data_keys"`
	RecoveryCodes []struct {
		Text   string `json:"text"`
		Secret Bytes  `json:"secret"`
	} `json:"recovery_codes"`
	Boxes    map[string]Bytes  `json:"boxes"`
	Changes  map[string]Change `json:"changes"`
	Sends    map[string]Send   `json:"sends"`
	Entries  map[string]Entry  `json:"entries"`
	KeyBoxes []KeyBox          `json:"key_boxes"`
	List     []struct {
		Entry string `json:"entry"`
		Hash  Bytes  `json:"hash"`
	} `json:"list"`
	ListRefuse     []ListCase    `json:"list_refuse"`
	Receive        []ReceiveCase `json:"receive"`
	Session        Session       `json:"session"`
	SessionsRefuse []struct {
		Session
		Name string `json:"name"`
	} `json:"sessions_refuse"`
	OldKeyBox struct {
		Box Bytes `json:"box"`
	} `json:"old_key_box"`
	Approval struct {
		Join  Bytes `json:"join"`
		Value Bytes `json:"value"`
	} `json:"approval"`
}

func Load(t testing.TB) Examples {
	t.Helper()
	var examples Examples
	read(t, "add-account-and-sync/examples/format-1.json", &examples)
	return examples
}

type Item struct {
	Type string `json:"type"`
	ID   string `json:"id"`
	Item Bytes  `json:"item"`
}

type Format2Case struct {
	Name   string   `json:"name"`
	Send   string   `json:"send"`
	Stage3 []string `json:"stage_3"`
	Stage4 []string `json:"stage_4"`
}

type Format2 struct {
	Examples
	Types map[string]byte
	Items []Item
	Cases []Format2Case
}

func LoadFormat2(t testing.TB) Format2 {
	t.Helper()
	return loadNewer(t, "add-budgets/examples/format-2.json")
}

func LoadFormat3(t testing.TB) Format2 {
	t.Helper()
	return loadNewer(t, "add-bills/examples/format-3.json")
}

func loadNewer(t testing.TB, inChange string) Format2 {
	t.Helper()
	var file struct {
		Types   map[string]byte   `json:"types"`
		Items   []Item            `json:"items"`
		Changes map[string]Change `json:"changes"`
		Sends   map[string]Send   `json:"sends"`
		Receive []Format2Case     `json:"receive"`
	}
	read(t, inChange, &file)
	examples := Load(t)
	examples.Changes, examples.Sends, examples.Receive, examples.Boxes = file.Changes, file.Sends, nil, map[string]Bytes{}
	for name, change := range examples.Changes {
		box, err := hex.DecodeString(change.Box)
		if err != nil {
			t.Fatal(err)
		}
		examples.Boxes[name], change.Box = box, name
		examples.Changes[name] = change
	}
	return Format2{Examples: examples, Types: file.Types, Items: file.Items, Cases: file.Receive}
}

func read(t testing.TB, inChange string, target any) {
	t.Helper()
	root := filepath.Join("..", "..", "..", "openspec", "changes")
	var paths []string
	for _, pattern := range []string{filepath.Join(root, inChange), filepath.Join(root, "archive", "*"+inChange)} {
		found, err := filepath.Glob(pattern)
		if err != nil {
			t.Fatal(err)
		}
		paths = append(paths, found...)
	}
	if len(paths) != 1 {
		t.Fatalf("found %d files with examples", len(paths))
	}
	content, err := os.ReadFile(paths[0])
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(content, target); err != nil {
		t.Fatal(err)
	}
}

func (e Examples) Step(name string) locked.Step {
	entry := e.Entries[name]
	return locked.Step{Entry: entry.Entry, Signature: entry.Signature, CodeSignature: entry.CodeSignature}
}

func (e Examples) History(t testing.TB, count int) *locked.History {
	t.Helper()
	history := locked.NewHistory(locked.ID(e.Account), locked.ID(e.Copy))
	for _, item := range e.List[:count] {
		entry, err := history.Add(e.Step(item.Entry))
		if err != nil {
			t.Fatalf("entry %s: %v", item.Entry, err)
		}
		if entry.Hash != locked.Hash(item.Hash) {
			t.Fatalf("entry %s has a different hash", item.Entry)
		}
	}
	return history
}

func (e Examples) Box(send Send, name string) []byte {
	for _, empty := range send.Empty {
		if empty == name {
			return nil
		}
	}
	if other, found := send.Exchange[name]; found {
		return e.Boxes[other]
	}
	return e.Boxes[e.Changes[name].Box]
}
