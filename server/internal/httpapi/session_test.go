package httpapi

import (
	"bytes"
	"context"
	"encoding/base64"
	"net/http"
	"strings"
	"testing"
	"time"
)

func (a *testAPI) as(t *testing.T, user signedInBody, method, path string, body any) reply {
	t.Helper()
	return a.send(t, method, path, body, http.Header{
		"Authorization": {"Bearer " + user.Session},
		"Account-Id":    {user.Account.AccountID},
	})
}

func (a *testAPI) signedIn(t *testing.T, email, password string) signedInBody {
	t.Helper()
	got := a.signIn(t, email, password)
	if got.status != http.StatusCreated {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	return read[signedInBody](t, got)
}

func (a *testAPI) wantSignedIn(t *testing.T, user signedInBody) {
	t.Helper()
	got := a.as(t, user, "GET", "/v1/account", nil)
	if got.status != http.StatusOK || read[accountBody](t, got).AccountID != user.Account.AccountID {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
}

func (r reply) wantEmpty(t *testing.T) {
	t.Helper()
	if r.status != http.StatusNoContent || r.text != "" {
		t.Fatalf("got %d and %s", r.status, r.text)
	}
}

func TestReadTheAccount(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	got := read[accountBody](t, api.as(t, made, "GET", "/v1/account", nil))
	if got != made.Account || got.Generation == "" {
		t.Fatalf("got %+v", got)
	}
}

func TestRequestWithoutAValidSession(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	changed := "A" + made.Session[1:]
	if changed == made.Session {
		changed = "B" + made.Session[1:]
	}
	cases := []struct{ name, value, code string }{
		{"none", "", "session_required"},
		{"different scheme", "Basic " + made.Session, "session_required"},
		{"empty", "Bearer ", "session_required"},
		{"changed", "Bearer " + changed, "session_ended"},
		{"stored hash", "Bearer " + base64.RawURLEncoding.EncodeToString(api.sessionHashes(t, made)[0]), "session_ended"},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			got := api.send(t, "GET", "/v1/account", nil, http.Header{"Authorization": {test.value}, "Account-Id": {made.Account.AccountID}})
			got.want(t, 401, test.code)
			if got.header.Get("WWW-Authenticate") != "Bearer" {
				t.Error("the answer does not tell the scheme")
			}
		})
	}
}

func (a *testAPI) sessionHashes(t *testing.T, user signedInBody) [][]byte {
	t.Helper()
	id, err := base64.RawURLEncoding.DecodeString(user.Account.AccountID)
	if err != nil {
		t.Fatal(err)
	}
	hashes, err := a.store.ListSessions(context.Background(), id)
	if err != nil {
		t.Fatal(err)
	}
	return hashes
}

func TestSessionIsExaminedBeforeTheBody(t *testing.T) {
	api := startAPI(t)
	body := strings.Repeat("a", 70<<10)
	api.send(t, "DELETE", "/v1/sessions", body, nil).want(t, 401, "session_required")
}

func TestSignOutHere(t *testing.T) {
	api := startAPI(t)
	here := api.create(t, sari, sariPassword)
	other := api.signedIn(t, sari, sariPassword)
	api.as(t, here, "DELETE", "/v1/sessions/current", nil).wantEmpty(t)
	api.as(t, here, "GET", "/v1/account", nil).want(t, 401, "session_ended")
	api.wantSignedIn(t, other)
}

func TestSignOutEverywhere(t *testing.T) {
	api := startAPI(t)
	first := api.create(t, sari, sariPassword)
	second := api.signedIn(t, sari, sariPassword)
	stranger := api.create(t, budi, budiPassword)
	api.as(t, first, "DELETE", "/v1/sessions", nil).wantEmpty(t)
	for _, user := range []signedInBody{first, second} {
		api.as(t, user, "GET", "/v1/account", nil).want(t, 401, "signed_out_everywhere")
	}
	api.wantSignedIn(t, stranger)
	api.wantSignedIn(t, api.signedIn(t, sari, sariPassword))
}

func TestSessionEndsAfter180DaysWithoutUse(t *testing.T) {
	api := startAPI(t)
	used := api.create(t, sari, sariPassword)
	unused := api.signedIn(t, sari, sariPassword)
	const day = 24 * time.Hour
	api.clock.add(179 * day)
	api.wantSignedIn(t, used)
	api.clock.add(day)
	api.as(t, unused, "GET", "/v1/account", nil).want(t, 401, "session_ended")
	api.wantSignedIn(t, used)
	if err := api.service.DeleteOld(context.Background()); err != nil {
		t.Fatal(err)
	}
	if count := len(api.sessionHashes(t, used)); count != 1 {
		t.Fatalf("the database has %d sessions", count)
	}
	api.wantSignedIn(t, used)
}

func TestRemovedSessionStaysOutAfterAStop(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	api.as(t, made, "DELETE", "/v1/sessions/current", nil).wantEmpty(t)
	entries, err := api.removals.All(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	other := api.signedIn(t, sari, sariPassword)
	entries[0].Hash = api.sessionHashes(t, other)[0]
	if err := api.removals.Add(context.Background(), entries[0]); err != nil {
		t.Fatal(err)
	}
	api.wantSignedIn(t, other)
	if err := api.service.FinishRemovals(context.Background()); err != nil {
		t.Fatal(err)
	}
	api.as(t, other, "GET", "/v1/account", nil).want(t, 401, "session_ended")
}

func TestDatabaseHasNoReadableToken(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	api.as(t, made, "DELETE", "/v1/sessions/current", nil).wantEmpty(t)
	signedIn := api.signedIn(t, sari, sariPassword)
	content := api.databaseContent(t)
	if !bytes.Contains(content, []byte(sari)) {
		t.Fatal("the search does not find the control text")
	}
	for _, token := range []string{made.Session, signedIn.Session} {
		raw, err := base64.RawURLEncoding.DecodeString(token)
		if err != nil {
			t.Fatal(err)
		}
		if bytes.Contains(content, []byte(token)) || bytes.Contains(content, raw) {
			t.Fatal("the database has a readable token")
		}
	}
	if bytes.Contains(content, []byte(sariPassword)) {
		t.Fatal("the database has a readable password")
	}
	if strings.Contains(api.log.String(), signedIn.Session) || strings.Contains(api.log.String(), sari) {
		t.Fatal("the log has a token or an email")
	}
}
