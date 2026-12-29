package httpapi

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"strings"
	"testing"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/removals"
)

func (a *testAPI) checkPassword(t *testing.T, user signedInBody, purpose account.Purpose, password string) reply {
	t.Helper()
	return a.as(t, user, "POST", "/v1/password-checks", passwordCheckBody{Password: password, Purpose: purpose})
}

func (a *testAPI) permission(t *testing.T, user signedInBody, purpose account.Purpose, password string) string {
	t.Helper()
	got := a.checkPassword(t, user, purpose, password)
	if got.status != http.StatusCreated {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	return read[permissionBody](t, got).Permission
}

func (a *testAPI) deleteAccount(t *testing.T, user signedInBody, permission string) reply {
	t.Helper()
	return a.send(t, "DELETE", "/v1/account", nil, http.Header{
		"Authorization":       {"Bearer " + user.Session},
		"Account-Id":          {user.Account.AccountID},
		"Password-Permission": {permission},
	})
}

func (a *testAPI) accountHash(t *testing.T, user signedInBody) []byte {
	t.Helper()
	id, err := base64.RawURLEncoding.DecodeString(user.Account.AccountID)
	if err != nil {
		t.Fatal(err)
	}
	hash := sha256.Sum256(id)
	return hash[:]
}

func TestPasswordCheck(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	api.checkPassword(t, made, "other", sariPassword).want(t, 400, "purpose_not_known")
	for _, purpose := range []account.Purpose{account.AddPhone, account.NewKeys} {
		api.checkPassword(t, made, purpose, sariPassword).want(t, 403, "phone_not_listed")
	}
	got := read[permissionBody](t, api.checkPassword(t, made, account.DeleteCopy, sariPassword))
	if len(got.Permission) != 43 || got.ExpiresAt != api.clock.Now().Add(10*time.Minute).UnixMilli() {
		t.Fatalf("got %+v", got)
	}
	for range 5 {
		api.checkPassword(t, made, account.DeleteAccount, budiPassword).want(t, 403, "password_wrong")
	}
	api.checkPassword(t, made, account.DeleteAccount, sariPassword).want(t, 429, "too_many_passwords")
	api.signIn(t, sari, sariPassword).want(t, 429, "too_many_passwords")
	api.wantSignedIn(t, made)
}

func TestPermissionIsForOneStepAndOneSession(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	other := api.signedIn(t, sari, sariPassword)
	stranger := api.create(t, budi, budiPassword)
	own := api.permission(t, made, account.DeleteAccount, sariPassword)
	api.deleteAccount(t, made, "").want(t, 403, "permission_refused")
	api.deleteAccount(t, made, changed(own)).want(t, 403, "permission_refused")
	api.deleteAccount(t, other, own).want(t, 403, "permission_refused")
	api.deleteAccount(t, stranger, own).want(t, 403, "permission_refused")
	api.deleteAccount(t, made, api.permission(t, made, account.DeleteCopy, sariPassword)).want(t, 403, "permission_refused")
	api.clock.add(10 * time.Minute)
	api.deleteAccount(t, made, own).want(t, 403, "permission_refused")
	api.wantSignedIn(t, made)
	api.wantSignedIn(t, stranger)
}

func TestDeleteTheAccount(t *testing.T) {
	api := startAPI(t)
	here := api.create(t, sari, sariPassword)
	other := api.signedIn(t, sari, sariPassword)
	stranger := api.create(t, budi, budiPassword)
	proof := tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
	api.prove(t, proof).wantEmpty(t)
	reset := api.resetToken(t, sari)
	api.signIn(t, sari, budiPassword).want(t, 403, "sign_in_refused")
	permission := api.permission(t, here, account.DeleteAccount, sariPassword)
	for range 2 {
		api.deleteAccount(t, here, permission).wantEmpty(t)
	}
	api.deleteAccount(t, here, "").wantEmpty(t)

	notice := api.mail.wait(t, sari, 3)[2]
	if !strings.Contains(notice.Text, "29 Desember 2026 pukul 15.00 WIB") || !strings.Contains(notice.Text, "sudah dihapus") {
		t.Fatalf("got %s", notice.Text)
	}
	content := api.databaseContent(t)
	id, err := base64.RawURLEncoding.DecodeString(here.Account.AccountID)
	if err != nil {
		t.Fatal(err)
	}
	if bytes.Contains(content, []byte(sari)) || bytes.Contains(content, id) || !bytes.Contains(content, []byte(budi)) {
		t.Fatal("the database has data of the deleted account or lost the other account")
	}
	api.as(t, other, "GET", "/v1/account", nil).want(t, 401, "account_deleted")
	withoutID := http.Header{"Authorization": {"Bearer " + other.Session}}
	api.send(t, "GET", "/v1/account", nil, withoutID).want(t, 401, "session_ended")
	api.signIn(t, sari, sariPassword).want(t, 403, "sign_in_refused")
	api.prove(t, proof).want(t, 404, "link_not_valid")
	api.reset(t, reset, newPassword).want(t, 404, "link_not_valid")
	api.wantSignedIn(t, stranger)

	again := api.create(t, sari, newPassword)
	if again.Account.AccountID == here.Account.AccountID || again.Account.EmailProved {
		t.Fatalf("got %+v", again.Account)
	}
	api.as(t, other, "GET", "/v1/account", nil).want(t, 401, "account_deleted")
	api.deleteAccount(t, here, permission).wantEmpty(t)
	api.wantSignedIn(t, again)
}

func TestParallelDeletionsGiveTheSameAnswer(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	permission := api.permission(t, made, account.DeleteAccount, sariPassword)
	for _, got := range parallel(5, func() reply { return api.deleteAccount(t, made, permission) }) {
		got.wantEmpty(t)
	}
	api.mail.wait(t, sari, 2)
}

func TestStopBetweenTheTwoStepsOfADeletion(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	stranger := api.create(t, budi, budiPassword)
	permission := api.permission(t, made, account.DeleteAccount, sariPassword)
	api.change(t, "CREATE TRIGGER stop BEFORE DELETE ON accounts BEGIN SELECT RAISE(ABORT, 'stop'); END")
	if got := api.deleteAccount(t, made, permission); got.status != http.StatusInternalServerError {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	if !bytes.Contains(api.databaseContent(t), []byte(sari)) {
		t.Fatal("the account is gone before the stop")
	}
	api.change(t, "DROP TRIGGER stop")
	for range 2 {
		if err := api.service.FinishRemovals(context.Background()); err != nil {
			t.Fatal(err)
		}
	}
	if bytes.Contains(api.databaseContent(t), []byte(sari)) {
		t.Fatal("the start did not complete the deletion")
	}
	api.deleteAccount(t, made, permission).wantEmpty(t)
	api.wantSignedIn(t, stranger)
}

func TestOldPasswordStaysOutAfterARestore(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	stranger := api.create(t, budi, budiPassword)
	api.clock.add(time.Minute)
	err := api.removals.Add(context.Background(), removals.Entry{Kind: removals.Password, Hash: api.accountHash(t, made), At: api.clock.Now()})
	if err != nil {
		t.Fatal(err)
	}
	if err := api.service.FinishRemovals(context.Background()); err != nil {
		t.Fatal(err)
	}
	api.as(t, made, "GET", "/v1/account", nil).want(t, 401, "password_changed")
	api.signIn(t, sari, sariPassword).want(t, 403, "sign_in_refused")
	api.reset(t, api.resetToken(t, sari), newPassword).wantEmpty(t)
	signedIn := api.signedIn(t, sari, newPassword)
	if err := api.service.FinishRemovals(context.Background()); err != nil {
		t.Fatal(err)
	}
	api.wantSignedIn(t, signedIn)
	api.wantSignedIn(t, stranger)
}
