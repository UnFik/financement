package httpapi

import (
	"context"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"financement/server/internal/contenttest"
	"financement/server/internal/lockedtest"
)

func (a *testAPI) openDatabase(t *testing.T, name string) *sql.DB {
	t.Helper()
	key := map[string][]byte{"server.db": testKeys.Database, "removals.db": testKeys.Removals}[name]
	return contenttest.Open(t, filepath.Join(a.folder, "data", name), key)
}

func (a *testAPI) change(t *testing.T, statement string) {
	t.Helper()
	if _, err := a.openDatabase(t, "server.db").ExecContext(context.Background(), statement); err != nil {
		t.Fatal(err)
	}
}

func (a *testAPI) databaseContent(t *testing.T) []byte {
	t.Helper()
	return slices.Concat(contenttest.Values(t, a.openDatabase(t, "server.db")), contenttest.Values(t, a.openDatabase(t, "removals.db")))
}

func textsOf(value any) []string {
	var texts []string
	switch value := value.(type) {
	case map[string]any:
		for _, part := range value {
			texts = append(texts, textsOf(part)...)
		}
	case []any:
		for _, part := range value {
			texts = append(texts, textsOf(part)...)
		}
	case json.Number:
		texts = append(texts, value.String())
	case string:
		texts = append(texts, value)
	}
	return slices.DeleteFunc(texts, func(text string) bool { return len(text) < 4 })
}

func contentTexts(t *testing.T, change lockedtest.Change) []string {
	t.Helper()
	var text string
	if err := json.Unmarshal(change.Content, &text); err != nil {
		t.Fatal(err)
	}
	decoder := json.NewDecoder(strings.NewReader(text))
	decoder.UseNumber()
	var value any
	if err := decoder.Decode(&value); err != nil {
		t.Fatal(err)
	}
	return textsOf(value)
}

func TestNoReadableTextAfterASync(t *testing.T) {
	examples := lockedtest.Load(t)
	api := startAPI(t)
	user := api.exampleAccount(t, examples, 3)
	var absent []string
	for _, name := range []string{"a-1-2", "b-1", "c-1", "c-2", "c-3"} {
		example := examples.Sends[name]
		api.change(t, fmt.Sprintf("UPDATE sessions SET phone_id = x'%x'", []byte(example.Phone)))
		body := sendBody{First: example.First, Signature: example.Signature}
		for _, hash := range example.Hashes {
			body.Hashes = append(body.Hashes, hash...)
		}
		for _, change := range example.Changes {
			one := examples.Changes[change]
			body.Changes = append(body.Changes, changeBody{Header: one.Header, Box: examples.Box(example, change), BoxHash: wireHash(one.BoxHash)})
			absent = append(absent, contentTexts(t, one)...)
		}
		if got := api.as(t, user, "POST", "/v1/copy/changes", sendsBody{Sends: []sendBody{body}}); got.status != 200 {
			t.Fatalf("%s: got %d and %s", name, got.status, got.text)
		}
	}
	if !slices.Contains(absent, "Kopi") || !slices.Contains(absent, "Bakso ☕") || !slices.Contains(absent, "2000000") {
		t.Fatalf("the sample texts are not complete: %q", absent)
	}
	for _, code := range examples.RecoveryCodes {
		absent = append(absent, code.Text, strings.ReplaceAll(code.Text, " ", ""), string(code.Secret))
	}
	for _, key := range examples.DataKeys {
		absent = append(absent, string(key.Key))
	}
	proof := tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
	for _, token := range []string{user.Session, proof, api.resetToken(t, sari)} {
		raw, err := base64.RawURLEncoding.DecodeString(token)
		if err != nil {
			t.Fatal(err)
		}
		absent = append(absent, token, string(raw))
	}
	absent = append(absent, sariPassword)

	const control = "Control text of a box"
	c := api.startCopy(t, budi, budiPassword)
	send, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{Box: []byte(control + strings.Repeat(".", 2000))})
	c.post(t, c.first, send).wantPlaces(t, 1)

	restoredAPI, _ := api.restore(t, api.backUp(t))
	for name, content := range map[string][]byte{"the server": api.databaseContent(t), "the backup": restoredAPI.databaseContent(t)} {
		for _, text := range []string{control, sari, string(examples.Copy)} {
			if !contenttest.Has(content, text) {
				t.Errorf("%s: the search does not find the control text %q", name, text)
			}
		}
		for _, text := range absent {
			if contenttest.Has(content, text) {
				t.Errorf("%s has the readable text %q", name, text)
			}
		}
	}
	for _, text := range append(absent, sari, budi, control) {
		if contenttest.Has([]byte(api.log.String()), text) {
			t.Errorf("the log has the text %q", text)
		}
	}
	if !strings.Contains(api.log.String(), "/v1/copy/changes") {
		t.Error("the log has no request")
	}
}
