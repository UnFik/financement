package httpapi

import (
	"bytes"
	"context"
	"encoding/base64"
	"errors"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"sync"
	"testing"
	"time"

	"financement/server/internal/mail"
)

const newPassword = "burung menari di atas pagar"

type testMail struct {
	mutex    sync.Mutex
	messages []mail.Message
	hold     chan struct{}
	broken   bool
}

func (m *testMail) Send(_ context.Context, message mail.Message) error {
	m.mutex.Lock()
	hold, broken := m.hold, m.broken
	m.mutex.Unlock()
	if hold != nil {
		<-hold
	}
	if broken {
		return errors.New("the mail does not work")
	}
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.messages = append(m.messages, message)
	return nil
}

func (m *testMail) set(hold chan struct{}, broken bool) {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	m.hold, m.broken = hold, broken
}

func (m *testMail) to(email string) []mail.Message {
	m.mutex.Lock()
	defer m.mutex.Unlock()
	var found []mail.Message
	for _, message := range m.messages {
		if message.To == email {
			found = append(found, message)
		}
	}
	return found
}

func (m *testMail) wait(t *testing.T, email string, count int) []mail.Message {
	t.Helper()
	for range 500 {
		if found := m.to(email); len(found) >= count {
			if len(found) > count {
				t.Fatalf("got %d emails, want %d", len(found), count)
			}
			return found
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatalf("got %d emails, want %d", len(m.to(email)), count)
	return nil
}

var linkShape = regexp.MustCompile(`http\S+`)

func tokenOf(t *testing.T, message mail.Message, path string) string {
	t.Helper()
	link, err := url.Parse(linkShape.FindString(message.Text))
	if err != nil {
		t.Fatal(err)
	}
	if link.Host != "127.0.0.1:8787" || link.Path != path || link.RawQuery != "" || len(link.Fragment) != 43 {
		t.Fatalf("got the link %s", link)
	}
	return link.Fragment
}

func (a *testAPI) prove(t *testing.T, token string) reply {
	t.Helper()
	return a.send(t, "POST", "/v1/email-proofs", tokenBody{token}, nil)
}

func (a *testAPI) isProved(t *testing.T, user signedInBody) bool {
	t.Helper()
	return read[accountBody](t, a.as(t, user, "GET", "/v1/account", nil)).EmailProved
}

func (a *testAPI) resetToken(t *testing.T, email string) string {
	t.Helper()
	count := len(a.mail.to(email))
	if got := a.send(t, "POST", "/v1/password-resets", emailBody{email}, nil); got.status != http.StatusAccepted || got.text != "" {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	return tokenOf(t, a.mail.wait(t, email, count+1)[count], "/password-reset")
}

func (a *testAPI) reset(t *testing.T, token, password string) reply {
	t.Helper()
	return a.send(t, "POST", "/v1/password-resets/complete", newPasswordBody{token, password}, nil)
}

func changed(token string) string {
	first := "A"
	if token[0] == 'A' {
		first = "B"
	}
	return first + token[1:]
}

func TestProofLinkTime(t *testing.T) {
	for _, test := range []struct {
		name   string
		age    time.Duration
		proved bool
	}{{"23 hours", 23 * time.Hour, true}, {"25 hours", 25 * time.Hour, false}} {
		t.Run(test.name, func(t *testing.T) {
			api := startAPI(t)
			made := api.create(t, sari, sariPassword)
			token := tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
			api.clock.add(test.age)
			got := api.prove(t, token)
			if test.proved {
				got.wantEmpty(t)
			} else {
				got.want(t, 404, "link_not_valid")
			}
			if api.isProved(t, made) != test.proved {
				t.Fatal("the state of the email is wrong")
			}
		})
	}
}

func TestProofLinkCanBeOpenedAgain(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	token := tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
	api.prove(t, changed(token)).want(t, 404, "link_not_valid")
	if api.isProved(t, made) {
		t.Fatal("a changed link proved the email")
	}
	for range 2 {
		api.prove(t, token).wantEmpty(t)
		if !api.isProved(t, made) {
			t.Fatal("the email is not proved")
		}
	}
	api.as(t, made, "POST", "/v1/email-proofs/links", nil).want(t, 409, "email_proved")
}

func TestNewProofLink(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	api.as(t, made, "POST", "/v1/email-proofs/links", nil).wantEmpty(t)
	api.as(t, made, "POST", "/v1/email-proofs/links", nil).wantEmpty(t)
	refused := api.as(t, made, "POST", "/v1/email-proofs/links", nil)
	refused.want(t, 429, "too_many_links")
	if refused.header.Get("Retry-After") != "3600" {
		t.Fatalf("got %v", refused.header)
	}
	api.prove(t, tokenOf(t, api.mail.wait(t, sari, 3)[1], "/email-proof")).wantEmpty(t)
	if !api.isProved(t, made) {
		t.Fatal("the new link did not prove the email")
	}
}

func TestAccountStaysWhenTheMailFails(t *testing.T) {
	api := startAPI(t)
	api.allowFailures()
	api.mail.set(nil, true)
	made := api.create(t, sari, sariPassword)
	if got := api.as(t, made, "POST", "/v1/email-proofs/links", nil); got.status != http.StatusInternalServerError {
		t.Fatalf("got %d", got.status)
	}
	api.mail.set(nil, false)
	api.as(t, made, "POST", "/v1/email-proofs/links", nil).wantEmpty(t)
	if strings.Contains(api.log.String(), sari) {
		t.Fatal("the log has the email")
	}
}

func TestLinkOfOneKindDoesNotWorkForTheOther(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, sari, sariPassword)
	proof := tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
	reset := api.resetToken(t, sari)
	api.reset(t, proof, newPassword).want(t, 404, "link_not_valid")
	api.prove(t, reset).want(t, 404, "link_not_valid")
	if api.isProved(t, made) {
		t.Fatal("a reset link proved the email")
	}
}

func TestResetRequestGivesTheSameAnswer(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	hold := make(chan struct{})
	api.mail.set(hold, false)
	known := api.send(t, "POST", "/v1/password-resets", emailBody{sari}, nil)
	unknown := api.send(t, "POST", "/v1/password-resets", emailBody{budi}, nil)
	known.header.Del("Date")
	unknown.header.Del("Date")
	if known.status != http.StatusAccepted || unknown.status != known.status || unknown.text != known.text || len(unknown.header) != len(known.header) {
		t.Fatalf("got %+v and %+v", known, unknown)
	}
	if len(api.mail.to(sari)) != 1 {
		t.Fatal("the answer waited for the email")
	}
	close(hold)
	api.mail.wait(t, sari, 2)
	api.resetToken(t, sari)
	if len(api.mail.to(budi)) != 0 {
		t.Fatal("an email without an account got a link")
	}
	api.send(t, "POST", "/v1/password-resets", emailBody{"sari@"}, nil).want(t, 422, "email_not_correct")
}

func TestThreeResetLinksInOneHour(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	api.create(t, budi, budiPassword)
	for range 3 {
		api.resetToken(t, sari)
	}
	if got := api.send(t, "POST", "/v1/password-resets", emailBody{sari}, nil); got.status != http.StatusAccepted || got.text != "" {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	api.resetToken(t, budi)
	api.mail.wait(t, sari, 4)
	api.clock.add(time.Hour)
	api.resetToken(t, sari)
}

func TestResetLinkTime(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	token := api.resetToken(t, sari)
	api.clock.add(59 * time.Minute)
	api.send(t, "POST", "/v1/password-resets/check", tokenBody{token}, nil).wantEmpty(t)
	api.reset(t, token, "passwordpassword").want(t, 422, "password_too_easy")
	api.reset(t, token, "sari@example.com").want(t, 422, "password_too_easy")
	api.reset(t, token, "kopi tubruk ab").want(t, 422, "password_too_short")
	api.signedIn(t, sari, sariPassword)
	api.reset(t, token, newPassword).wantEmpty(t)
	api.signIn(t, sari, sariPassword).want(t, 403, "sign_in_refused")
	api.signedIn(t, sari, newPassword)
	api.reset(t, token, budiPassword).want(t, 404, "link_not_valid")
	api.send(t, "POST", "/v1/password-resets/check", tokenBody{token}, nil).want(t, 404, "link_not_valid")

	late := api.resetToken(t, sari)
	api.clock.add(61 * time.Minute)
	api.send(t, "POST", "/v1/password-resets/check", tokenBody{late}, nil).want(t, 404, "link_not_valid")
	api.reset(t, late, sariPassword).want(t, 404, "link_not_valid")
	api.signedIn(t, sari, newPassword)
}

func TestNewResetLinkEndsTheOldOne(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	old, latest := api.resetToken(t, sari), api.resetToken(t, sari)
	api.reset(t, old, newPassword).want(t, 404, "link_not_valid")
	api.reset(t, latest, newPassword).wantEmpty(t)
}

func TestParallelResetsUseTheLinkOneTime(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	token := api.resetToken(t, sari)
	complete := 0
	for _, got := range parallel(5, func() reply { return api.reset(t, token, newPassword) }) {
		if got.status == http.StatusNoContent {
			complete++
			continue
		}
		got.want(t, 404, "link_not_valid")
	}
	if complete != 1 {
		t.Fatalf("the link worked %d times", complete)
	}
}

func TestResetEndsTheSessionsTheLinksAndTheWait(t *testing.T) {
	api := startAPI(t)
	first := api.create(t, sari, sariPassword)
	second := api.signedIn(t, sari, sariPassword)
	stranger := api.create(t, budi, budiPassword)
	proof := tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
	api.failFiveTimes(t, sari)
	api.clock.add(2 * time.Minute)
	api.signIn(t, sari, sariPassword).want(t, 429, "too_many_passwords")
	api.reset(t, api.resetToken(t, sari), newPassword).wantEmpty(t)
	for _, user := range []signedInBody{first, second} {
		api.as(t, user, "GET", "/v1/account", nil).want(t, 401, "password_changed")
	}
	api.prove(t, proof).want(t, 404, "link_not_valid")
	signedIn := api.signedIn(t, sari, newPassword)
	if signedIn.Account.AccountID != first.Account.AccountID {
		t.Fatal("the account is different")
	}
	api.wantSignedIn(t, stranger)
}

func TestLinksAreInNoLogAndNotReadable(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	proof := tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")
	reset := api.resetToken(t, sari)
	api.prove(t, proof).wantEmpty(t)
	api.send(t, "POST", "/v1/password-resets/check", tokenBody{reset}, nil).wantEmpty(t)
	content := api.databaseContent(t)
	for _, token := range []string{proof, reset} {
		raw, err := base64.RawURLEncoding.DecodeString(token)
		if err != nil {
			t.Fatal(err)
		}
		if bytes.Contains(content, []byte(token)) || bytes.Contains(content, raw) || strings.Contains(api.log.String(), token) {
			t.Fatal("a link is readable")
		}
	}
}

func TestPages(t *testing.T) {
	api := startAPI(t)
	asset := regexp.MustCompile(`(?:href|src)="(/[^"]+)"`)
	for path, texts := range map[string][]string{
		"/email-proof":    {"Tautan tidak berlaku"},
		"/password-reset": {"Tautan tidak berlaku lagi", "Minta tautan baru", "financement://password-reset", "tidak membuka catatan di HP baru", "HP lama atau kode pemulihan"},
	} {
		page := api.send(t, "GET", path, nil, nil)
		if page.status != http.StatusOK || page.header.Get("Content-Type") != "text/html; charset=utf-8" {
			t.Fatalf("%s gives %d and %v", path, page.status, page.header)
		}
		if page.header.Get("Content-Security-Policy") != pagePolicy || page.header.Get("Referrer-Policy") != "no-referrer" {
			t.Fatalf("%s has the headers %v", path, page.header)
		}
		for _, text := range texts {
			if !strings.Contains(page.text, text) {
				t.Errorf("%s does not have %q", path, text)
			}
		}
		assets := asset.FindAllStringSubmatch(page.text, -1)
		if len(assets) != 2 {
			t.Fatalf("%s has %d files", path, len(assets))
		}
		for _, match := range assets {
			if got := api.send(t, "GET", match[1], nil, nil); got.status != http.StatusOK {
				t.Errorf("%s gives %d", match[1], got.status)
			}
		}
	}
	if got := api.send(t, "GET", "/web/page.js", nil, nil); got.status != http.StatusOK {
		t.Errorf("page.js gives %d", got.status)
	}
}
