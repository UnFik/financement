package httpapi

import (
	"net/http"
	"testing"
	"time"
)

func (a *testAPI) failFiveTimes(t *testing.T, email string) {
	t.Helper()
	for range 5 {
		a.signIn(t, email, "this is a wrong password").want(t, 403, "sign_in_refused")
	}
}

func TestWaitAfterFiveWrongPasswords(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	api.failFiveTimes(t, "SARI@example.com")
	api.clock.add(time.Minute)
	if got := api.as(t, made, "GET", "/v1/account", nil); got.status != http.StatusOK {
		t.Fatalf("the other session gives %d", got.status)
	}
	refused := api.signIn(t, sari, sariPassword)
	refused.want(t, 429, "too_many_passwords")
	if wait := read[problemBody](t, refused).RetryAfterSeconds; wait != 14*60 {
		t.Fatalf("the wait is %d seconds", wait)
	}
	api.clock.add(14*time.Minute - time.Millisecond)
	api.signIn(t, sari, sariPassword).want(t, 429, "too_many_passwords")
	api.clock.add(time.Millisecond)
	api.signIn(t, sari, "this is a wrong password").want(t, 403, "sign_in_refused")
	if got := api.signIn(t, sari, sariPassword); got.status != http.StatusCreated {
		t.Fatalf("got %d after the wait", got.status)
	}
}

func TestUnknownEmailWaitsToo(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	api.failFiveTimes(t, sari)
	api.failFiveTimes(t, budi)
	known, unknown := api.signIn(t, sari, sariPassword), api.signIn(t, budi, sariPassword)
	unknown.want(t, 429, "too_many_passwords")
	if known.text != unknown.text {
		t.Fatalf("got %s and %s", known.text, unknown.text)
	}
}

func TestFourWrongPasswords(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	for range 2 {
		for range 4 {
			api.signIn(t, sari, "this is a wrong password").want(t, 403, "sign_in_refused")
		}
		if got := api.signIn(t, sari, sariPassword); got.status != http.StatusCreated {
			t.Fatalf("got %d and %s", got.status, got.text)
		}
	}
}

func TestOldFailuresDoNotCount(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	for range 3 {
		for range 4 {
			api.signIn(t, sari, "this is a wrong password").want(t, 403, "sign_in_refused")
		}
		api.clock.add(15 * time.Minute)
	}
}

func TestParallelPasswordsGetNoSixthAttempt(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	examined := 0
	for _, got := range parallel(20, func() reply { return api.signIn(t, sari, "this is a wrong password") }) {
		if got.status == http.StatusForbidden {
			examined++
			continue
		}
		got.want(t, 429, "too_many_passwords")
	}
	if examined != 5 {
		t.Fatalf("the server examined %d passwords", examined)
	}
}
