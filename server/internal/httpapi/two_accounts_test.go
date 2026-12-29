package httpapi

import (
	"crypto/rand"
	"encoding/base64"
	"net/http"
	"slices"
	"strings"
	"testing"

	"financement/server/internal/account"
)

type twoAccounts struct {
	*testAPI
	sari     signedInBody
	budi     signedInBody
	sariLink string
}

type accountCase func(*testing.T, *twoAccounts)

type accountCases struct {
	read   accountCase
	change accountCase
	delete accountCase
}

var casesOfData = map[dataType]accountCases{
	dataAccount:    {read: readAccount, change: changeAccount, delete: deleteAccount},
	dataSession:    {read: readSession, change: changeSession, delete: deleteSession},
	dataPermission: {read: readPermission, change: changePermission, delete: deletePermission},
	dataLink:       {read: readLink, change: changeLink, delete: deleteLink},
	dataCopy:       {read: readCopy, change: changeCopy, delete: deleteCopy},
	dataPhone:      {read: readPhone, change: changePhone, delete: deletePhone},
	dataJoin:       {read: readJoin, change: changeJoin, delete: deleteJoin},
	dataChange:     {read: readChange, change: changeChange, delete: deleteChange},
}

var routesWithoutSession = []string{
	"POST /v1/accounts",
	"POST /v1/sessions",
	"POST /v1/email-proofs",
	"POST /v1/password-resets",
	"POST /v1/password-resets/check",
	"POST /v1/password-resets/complete",
}

func missingCases(routes []route, cases map[dataType]accountCases) []string {
	var missing []string
	for _, item := range routes {
		found := cases[item.data]
		for name, one := range map[string]accountCase{"read": found.read, "change": found.change, "delete": found.delete} {
			text := name + " " + string(item.data)
			if item.data != dataNone && one == nil && !slices.Contains(missing, text) {
				missing = append(missing, text)
			}
		}
	}
	slices.Sort(missing)
	return missing
}

func TestEachDataTypeHasItsCases(t *testing.T) {
	routes := allRoutes(nil, nil)
	if missing := missingCases(routes, casesOfData); len(missing) != 0 {
		t.Fatalf("these cases are missing: %v", missing)
	}
	routes = append(routes, route{pattern: "GET /v1/sample", data: "sample", session: true}, route{pattern: "GET /v1/empty", session: true})
	partial := map[dataType]accountCases{"sample": {read: readAccount}}
	for data, cases := range casesOfData {
		partial[data] = cases
	}
	want := []string{"change ", "change sample", "delete ", "delete sample", "read "}
	if missing := missingCases(routes, partial); !slices.Equal(missing, want) {
		t.Fatalf("the check found %q", missing)
	}
}

func TestTwoAccounts(t *testing.T) {
	for data, cases := range casesOfData {
		for name, one := range map[string]accountCase{"read": cases.read, "change": cases.change, "delete": cases.delete} {
			t.Run(string(data)+"/"+name, func(t *testing.T) {
				api := startAPI(t)
				two := &twoAccounts{testAPI: api, sari: api.create(t, sari, sariPassword), budi: api.create(t, budi, budiPassword)}
				two.sariLink = tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
				one(t, two)
			})
		}
	}
}

func TestEachRouteNeedsASession(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	var open []string
	for _, item := range allRoutes(api.service, api.copies) {
		if item.data == dataNone {
			continue
		}
		if !item.session {
			open = append(open, item.pattern)
			continue
		}
		method, path, _ := strings.Cut(item.pattern, " ")
		body := map[string]string{"account_id": made.Account.AccountID, "email": sari}
		api.send(t, method, path, body, http.Header{"Account-Id": {made.Account.AccountID}}).want(t, 401, "session_required")
		api.as(t, signedInBody{Session: changed(made.Session), Account: made.Account}, method, path, body).want(t, 401, "session_ended")
	}
	slices.Sort(open)
	want := slices.Sorted(slices.Values(routesWithoutSession))
	if !slices.Equal(open, want) {
		t.Fatalf("these routes work without a session: %v", open)
	}
	api.wantSignedIn(t, made)
}

func (w *twoAccounts) asBudiForSari(t *testing.T, method, path string) reply {
	t.Helper()
	return w.asBudiFor(t, method, path, w.sari.Account.AccountID)
}

func (w *twoAccounts) asBudiFor(t *testing.T, method, path, accountID string) reply {
	t.Helper()
	return w.send(t, method, path+"?account_id="+accountID, map[string]string{"account_id": accountID, "email": sari}, http.Header{
		"Authorization": {"Bearer " + w.budi.Session},
		"Account-Id":    {accountID},
	})
}

func (w *twoAccounts) wantSariUnchanged(t *testing.T) {
	t.Helper()
	got := read[accountBody](t, w.as(t, w.sari, "GET", "/v1/account", nil))
	if got != w.sari.Account {
		t.Fatalf("got %+v, want %+v", got, w.sari.Account)
	}
	if user := w.signedIn(t, sari, sariPassword); user.Account != w.sari.Account {
		t.Fatalf("got %+v, want %+v", user.Account, w.sari.Account)
	}
}

func readAccount(t *testing.T, w *twoAccounts) {
	id := make([]byte, 16)
	rand.Read(id)
	known, unknown := w.asBudiForSari(t, "GET", "/v1/account"), w.asBudiFor(t, "GET", "/v1/account", base64.RawURLEncoding.EncodeToString(id))
	if known.text != unknown.text || known.status != unknown.status || read[accountBody](t, known) != w.budi.Account {
		t.Fatalf("got %s and %s", known.text, unknown.text)
	}
	w.signIn(t, sari, budiPassword).want(t, 403, "sign_in_refused")
}

func changeAccount(t *testing.T, w *twoAccounts) {
	w.asBudiForSari(t, "POST", "/v1/email-proofs/links").wantEmpty(t)
	w.prove(t, tokenOf(t, w.mail.wait(t, budi, 2)[1], "/email-proof")).wantEmpty(t)
	w.reset(t, w.resetToken(t, budi), newPassword).wantEmpty(t)
	w.mail.wait(t, sari, 1)
	w.send(t, "POST", "/v1/accounts", credentials{sari, budiPassword}, nil).want(t, 409, "email_has_account")
	w.wantSariUnchanged(t)
}

func deleteAccount(t *testing.T, w *twoAccounts) {
	w.asBudiForSari(t, "DELETE", "/v1/account").want(t, 403, "permission_refused")
	w.testAPI.deleteAccount(t, w.budi, w.permission(t, w.sari, account.DeleteAccount, sariPassword)).want(t, 403, "permission_refused")
	mixed := signedInBody{Session: w.budi.Session, Account: w.sari.Account}
	w.testAPI.deleteAccount(t, mixed, w.permission(t, w.budi, account.DeleteAccount, budiPassword)).wantEmpty(t)
	w.as(t, w.budi, "GET", "/v1/account", nil).want(t, 401, "account_deleted")
	w.wantSariUnchanged(t)
}

func readSession(t *testing.T, w *twoAccounts) {
	for _, hash := range w.sessionHashes(t, w.sari) {
		user := signedInBody{Session: base64.RawURLEncoding.EncodeToString(hash), Account: w.sari.Account}
		w.as(t, user, "GET", "/v1/account", nil).want(t, 401, "session_ended")
	}
	if got := w.asBudiForSari(t, "GET", "/v1/account"); strings.Contains(got.text, w.sari.Session) || strings.Contains(got.text, sari) {
		t.Fatalf("got %s", got.text)
	}
}

func changeSession(t *testing.T, w *twoAccounts) {
	before := len(w.sessionHashes(t, w.sari))
	w.signedIn(t, budi, budiPassword)
	if after := len(w.sessionHashes(t, w.sari)); after != before {
		t.Fatalf("Sari has %d sessions, want %d", after, before)
	}
	w.wantSariUnchanged(t)
}

func deleteSession(t *testing.T, w *twoAccounts) {
	other := w.signedIn(t, budi, budiPassword)
	w.asBudiForSari(t, "DELETE", "/v1/sessions/current").wantEmpty(t)
	w.budi = other
	w.asBudiForSari(t, "DELETE", "/v1/sessions").wantEmpty(t)
	w.wantSariUnchanged(t)
}

func readPermission(t *testing.T, w *twoAccounts) {
	w.checkPassword(t, w.budi, account.DeleteAccount, sariPassword).want(t, 403, "password_wrong")
	mixed := signedInBody{Session: w.budi.Session, Account: w.sari.Account}
	w.checkPassword(t, mixed, account.DeleteAccount, sariPassword).want(t, 403, "password_wrong")
}

func changePermission(t *testing.T, w *twoAccounts) {
	own := w.permission(t, w.sari, account.DeleteAccount, sariPassword)
	mixed := signedInBody{Session: w.budi.Session, Account: w.sari.Account}
	made := w.permission(t, mixed, account.DeleteAccount, budiPassword)
	w.testAPI.deleteAccount(t, w.sari, made).want(t, 403, "permission_refused")
	w.testAPI.deleteAccount(t, w.sari, own).wantEmpty(t)
	w.wantSignedIn(t, w.budi)
}

func deletePermission(t *testing.T, w *twoAccounts) {
	own := w.permission(t, w.sari, account.DeleteAccount, sariPassword)
	w.testAPI.deleteAccount(t, w.budi, own).want(t, 403, "permission_refused")
	w.asBudiForSari(t, "DELETE", "/v1/sessions").wantEmpty(t)
	w.testAPI.deleteAccount(t, w.sari, own).wantEmpty(t)
}

func readLink(t *testing.T, w *twoAccounts) {
	w.asBudiForSari(t, "POST", "/v1/email-proofs/links").wantEmpty(t)
	w.mail.wait(t, budi, 2)
	w.mail.wait(t, sari, 1)
	w.send(t, "POST", "/v1/password-resets/check", tokenBody{w.sari.Account.AccountID}, nil).want(t, 404, "link_not_valid")
}

func changeLink(t *testing.T, w *twoAccounts) {
	reset := w.resetToken(t, sari)
	w.resetToken(t, budi)
	w.send(t, "POST", "/v1/password-resets/check", tokenBody{reset}, nil).wantEmpty(t)
	w.prove(t, w.sariLink).wantEmpty(t)
	if w.isProved(t, w.budi) {
		t.Fatal("the link of Sari proved the email of Budi")
	}
}

func deleteLink(t *testing.T, w *twoAccounts) {
	reset := w.resetToken(t, sari)
	w.reset(t, w.resetToken(t, budi), newPassword).wantEmpty(t)
	w.prove(t, w.sariLink).wantEmpty(t)
	w.reset(t, reset, "paman menanam padi di kebun").wantEmpty(t)
}
