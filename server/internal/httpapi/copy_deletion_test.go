package httpapi

import (
	"bytes"
	"context"
	"net/http"
	"strings"
	"testing"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

func (a *testAPI) deleteCopy(t *testing.T, user signedInBody, permission string) reply {
	t.Helper()
	return a.send(t, "DELETE", "/v1/copy", nil, http.Header{
		"Authorization": {"Bearer " + user.Session}, "Account-Id": {user.Account.AccountID}, "Password-Permission": {permission},
	})
}

func (c *testCopy) wantNoRows(t *testing.T) {
	t.Helper()
	for _, table := range []string{"copies", "phone_list", "phones", "key_boxes", "old_keys", "joins", "sends", "changes", "removed_changes"} {
		if count := c.count(t, table); count != 0 {
			t.Errorf("%s has %d rows", table, count)
		}
	}
}

func TestDeleteTheCopy(t *testing.T) {
	api := startAPI(t)
	c := api.startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	marker := bytes.Repeat([]byte("locked"), 40)
	send, changes := c.newSend(t, other, lockedtest.ChangeEdit{Box: marker})
	c.post(t, other, send).wantPlaces(t, 1)
	send, _ = c.newSend(t, other, lockedtest.ChangeEdit{Removes: []locked.ID{changes[0].Header.Change}}, lockedtest.ChangeEdit{Box: marker})
	c.post(t, other, send).wantPlaces(t, 2, 3)
	step, code := c.NewKeys(c.first.Phone, nil, other.Last)
	c.changeList(t, c.first.user, stepBodyOf(t, step), c.newKeysPermission(t, c.first, locked.RecoveryKey)).wantNumber(t, 3)
	c.Keep(t, step, code)
	_, joined := c.join(t, c.newPhone(t))
	if joined.status != http.StatusCreated {
		t.Fatalf("got %d and %s", joined.status, joined.text)
	}

	for _, permission := range []string{"", c.newKeysPermission(t, c.first, other.ID), api.permission(t, other.user, account.DeleteCopy, sariPassword)} {
		api.deleteCopy(t, c.first.user, permission).want(t, 403, "permission_refused")
	}
	own := api.permission(t, c.first.user, account.DeleteCopy, sariPassword)
	api.clock.add(10 * time.Minute)
	api.deleteCopy(t, c.first.user, own).want(t, 403, "permission_refused")
	if !bytes.Contains(api.databaseContent(t), marker) {
		t.Fatal("a refused request deleted the content")
	}

	permission := api.permission(t, c.first.user, account.DeleteCopy, sariPassword)
	for range 2 {
		api.deleteCopy(t, c.first.user, permission).wantEmpty(t)
	}
	api.deleteCopy(t, other.user, "").wantEmpty(t)
	c.wantNoRows(t)
	if bytes.Contains(api.databaseContent(t), marker) {
		t.Fatal("the database has the content of the deleted copy")
	}
	letters := api.mail.wait(t, sari, 2)
	if len(letters) != 2 || !strings.Contains(letters[1].Subject, "Salinan di server") || !strings.Contains(letters[1].Text, "29 Desember 2026 pukul 15.10 WIB") {
		t.Fatalf("got %+v", letters)
	}

	for _, phone := range []testPhone{c.first, other} {
		got := read[accountBody](t, api.as(t, phone.user, "GET", "/v1/account", nil))
		if got.CopyID != nil || got.ListNumber != 0 || !got.EmailProved {
			t.Fatalf("got %+v", got)
		}
		api.as(t, phone.user, "GET", "/v1/copy/changes", nil).want(t, 404, "copy_missing")
		api.as(t, phone.user, "POST", "/v1/copy", stepBodyOf(t, c.Steps[0])).want(t, 409, "copy_deleted")
	}

	again := &testCopy{testAPI: api, email: sari, password: sariPassword, first: testPhone{Phone: lockedtest.NewPhone(), user: other.user}}
	again.Copy = lockedtest.StartCopy(t, c.Account(), again.first.Phone)
	api.as(t, again.first.user, "POST", "/v1/copy", stepBodyOf(t, again.Steps[0])).wantNumber(t, 1)
	api.deleteCopy(t, c.first.user, permission).want(t, 403, "permission_refused")
	again.connect(t, again.first).wantEmpty(t)
	send, _ = again.newSend(t, again.first, lockedtest.ChangeEdit{})
	again.post(t, again.first, send).wantPlaces(t, 1)
}

func TestStopBetweenTheTwoStepsOfTheDeletionOfACopy(t *testing.T) {
	api := startAPI(t)
	c := api.startCopy(t, sari, sariPassword)
	other := api.startCopy(t, budi, budiPassword)
	permission := api.permission(t, c.first.user, account.DeleteCopy, sariPassword)
	api.change(t, "CREATE TRIGGER stop BEFORE DELETE ON copies BEGIN SELECT RAISE(ABORT, 'stop'); END")
	if got := api.deleteCopy(t, c.first.user, permission); got.status != http.StatusInternalServerError {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	if count := c.count(t, "copies"); count != 2 {
		t.Fatalf("got %d copies", count)
	}
	api.change(t, "DROP TRIGGER stop")
	for range 2 {
		if err := api.copies.FinishRemovals(context.Background()); err != nil {
			t.Fatal(err)
		}
	}
	c.keysMissing(t, c.first)
	other.keys(t, other.first.user)
	api.wantSignedIn(t, c.first.user)
}

func (c *testCopy) keysMissing(t *testing.T, phone testPhone) {
	t.Helper()
	c.as(t, phone.user, "GET", "/v1/copy/keys", nil).want(t, 404, "copy_missing")
}
