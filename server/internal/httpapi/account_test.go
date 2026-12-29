package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/config"
	"financement/server/internal/copies"
	"financement/server/internal/removals"
	"financement/server/internal/store"
)

const (
	sari         = "sari@example.com"
	budi         = "budi@example.com"
	sariPassword = "gajah minum teh di atap"
	budiPassword = "kucing membaca koran pagi"
)

var testKeys = sync.OnceValue(func() config.Keys {
	keys, err := config.ParseKeys(bytes.Repeat([]byte("1f"), 32))
	if err != nil {
		panic(err)
	}
	return keys
})()

type testClock struct {
	mutex sync.Mutex
	now   time.Time
}

func (c *testClock) Now() time.Time {
	c.mutex.Lock()
	defer c.mutex.Unlock()
	return c.now
}

func (c *testClock) add(duration time.Duration) {
	c.mutex.Lock()
	defer c.mutex.Unlock()
	c.now = c.now.Add(duration)
}

type testAPI struct {
	running
	clock    *testClock
	store    *store.Store
	removals *removals.List
	service  *account.Service
	copies   *copies.Service
	mail     *testMail
	folder   string
	failures atomic.Bool
}

func startAPI(t *testing.T) *testAPI {
	t.Helper()
	t.Parallel()
	return openAPI(t, t.TempDir(), &testMail{}, &testClock{now: time.Date(2026, 12, 29, 8, 0, 0, 0, time.UTC)})
}

func openAPI(t *testing.T, folder string, mail *testMail, clock *testClock) *testAPI {
	t.Helper()
	api := &testAPI{mail: mail, clock: clock, folder: folder}
	var err error
	api.store, err = store.Open(context.Background(), filepath.Join(api.folder, "data", "server.db"), testKeys.Database)
	if err != nil {
		t.Fatal(err)
	}
	api.removals, err = removals.Open(context.Background(), filepath.Join(api.folder, "data", "removals.db"), testKeys.Removals)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := errors.Join(api.store.Close(), api.removals.Close()); err != nil {
			t.Error(err)
		}
	})
	api.service = account.New(account.Options{
		Store:    api.store,
		Removals: api.removals,
		LimitKey: testKeys.Limits,
		Mail:     api.mail,
		BaseURL:  "http://127.0.0.1:8787",
		Now:      api.clock.Now,
		Failed: func(err error) {
			if !api.failures.Load() {
				t.Error(err)
			}
		},
	})
	work, stop := context.WithCancel(context.Background())
	var group sync.WaitGroup
	group.Go(func() { api.service.Work(work) })
	t.Cleanup(func() {
		stop()
		group.Wait()
	})
	api.copies = copies.New(copies.Options{Store: api.store, Accounts: api.service, Removals: api.removals, Now: api.clock.Now})
	log := &safeBuffer{}
	api.running = startServer(t, New(api.service, api.copies, slog.New(slog.NewJSONHandler(log, nil))), log)
	return api
}

func (a *testAPI) allowFailures() {
	a.failures.Store(true)
}

type reply struct {
	status int
	header http.Header
	text   string
}

func (r reply) code(t *testing.T) string {
	t.Helper()
	return read[problemBody](t, r).Code
}

func read[T any](t *testing.T, r reply) T {
	t.Helper()
	var value T
	if err := json.Unmarshal([]byte(r.text), &value); err != nil {
		t.Fatalf("%d %s: %v", r.status, r.text, err)
	}
	return value
}

func (a *testAPI) send(t *testing.T, method, path string, body any, header http.Header) reply {
	t.Helper()
	var content io.Reader
	if body != nil {
		text, err := json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
		content = bytes.NewReader(text)
	}
	request, err := http.NewRequest(method, "http://"+a.address+path, content)
	if err != nil {
		t.Fatal(err)
	}
	for name, values := range header {
		request.Header[name] = values
	}
	if body != nil {
		request.Header.Set("Content-Type", "application/json")
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	text, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatal(err)
	}
	return reply{status: response.StatusCode, header: response.Header, text: string(text)}
}

func (a *testAPI) create(t *testing.T, email, password string) signedInBody {
	t.Helper()
	got := a.send(t, "POST", "/v1/accounts", credentials{email, password}, nil)
	if got.status != http.StatusCreated {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	return read[signedInBody](t, got)
}

func (a *testAPI) signIn(t *testing.T, email, password string) reply {
	t.Helper()
	return a.send(t, "POST", "/v1/sessions", credentials{email, password}, nil)
}

func (r reply) want(t *testing.T, status int, code string) {
	t.Helper()
	if r.status != status || r.code(t) != code {
		t.Fatalf("got %d and %s, want %d and %s", r.status, r.text, status, code)
	}
}

func TestMakeAnAccountAndSignIn(t *testing.T) {
	api := startAPI(t)
	made := api.create(t, "Sari@example.com", sariPassword)
	if made.Session == "" || made.Account.Email != "Sari@example.com" || made.Account.EmailProved || made.Account.CopyID != nil || made.Account.ListNumber != 0 {
		t.Fatalf("got %+v", made)
	}
	got := api.signIn(t, sari, sariPassword)
	if got.status != http.StatusCreated {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	signedIn := read[signedInBody](t, got)
	if signedIn.Account != made.Account || signedIn.Session == made.Session {
		t.Fatalf("got %+v, want the account %+v and a new session", signedIn, made.Account)
	}
}

func TestInputOfANewAccount(t *testing.T) {
	api := startAPI(t)
	cases := []struct{ name, email, password, code string }{
		{"email not complete", "sari@", sariPassword, "email_not_correct"},
		{"14 characters", sari, "kopi tubruk ab", "password_too_short"},
		{"too long", sari, sariPassword + strings.Repeat(" kopi susu", 11), "password_too_long"},
		{"password two times", sari, "passwordpassword", "password_too_easy"},
		{"digits", sari, "123456789012345", "password_too_easy"},
		{"one letter", sari, "aaaaaaaaaaaaaaa", "password_too_easy"},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			api.send(t, "POST", "/v1/accounts", credentials{test.email, test.password}, nil).want(t, 422, test.code)
		})
	}
	api.create(t, sari, "kopi tubruk abu")
}

func TestTwoFastRequestsMakeOneAccount(t *testing.T) {
	api := startAPI(t)
	replies := parallel(4, func() reply {
		return api.send(t, "POST", "/v1/accounts", credentials{sari, sariPassword}, nil)
	})
	made := 0
	for _, got := range replies {
		if got.status == http.StatusCreated {
			made++
			continue
		}
		got.want(t, 409, "email_has_account")
	}
	if made != 1 {
		t.Fatalf("%d requests made an account", made)
	}
}

func parallel(count int, work func() reply) []reply {
	replies := make([]reply, count)
	var group sync.WaitGroup
	for index := range replies {
		group.Go(func() { replies[index] = work() })
	}
	group.Wait()
	return replies
}

func TestEmailHasAnAccount(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	api.send(t, "POST", "/v1/accounts", credentials{"Sari@example.com", budiPassword}, nil).want(t, 409, "email_has_account")
	if got := api.signIn(t, sari, sariPassword); got.status != http.StatusCreated {
		t.Fatalf("the first password gives %d", got.status)
	}
	api.signIn(t, sari, budiPassword).want(t, 403, "sign_in_refused")
}

func TestWrongPasswordAndUnknownEmailGiveTheSameAnswer(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	wrong, unknown := api.signIn(t, sari, budiPassword), api.signIn(t, budi, budiPassword)
	wrong.want(t, 403, "sign_in_refused")
	wrong.header.Del("Date")
	unknown.header.Del("Date")
	if wrong.text != unknown.text || wrong.status != unknown.status || len(wrong.header) != len(unknown.header) {
		t.Fatalf("got %+v and %+v", wrong, unknown)
	}
}

func TestTenNewAccountsInOneHour(t *testing.T) {
	api := startAPI(t)
	api.create(t, sari, sariPassword)
	api.send(t, "POST", "/v1/accounts", credentials{sari, sariPassword}, nil).want(t, 409, "email_has_account")
	for index := range 9 {
		api.create(t, "sample"+string(rune('a'+index))+"@example.com", sariPassword)
	}
	refused := api.send(t, "POST", "/v1/accounts", credentials{budi, budiPassword}, nil)
	refused.want(t, 429, "too_many_accounts")
	if body := read[problemBody](t, refused); body.RetryAfterSeconds != 3600 || refused.header.Get("Retry-After") != "3600" {
		t.Fatalf("got %s", refused.text)
	}
	api.clock.add(time.Hour)
	api.create(t, budi, budiPassword)
}
