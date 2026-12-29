package httpapi

import (
	"crypto/rand"
	"encoding/base64"
	"net/http"
	"testing"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

type testPhone struct {
	*lockedtest.Phone
	user signedInBody
}

type testCopy struct {
	*testAPI
	*lockedtest.Copy
	email    string
	password string
	first    testPhone
}

func (a *testAPI) createProved(t *testing.T, email, password string) signedInBody {
	t.Helper()
	made := a.create(t, email, password)
	a.prove(t, tokenOf(t, a.mail.wait(t, email, 1)[0], "/email-proof")).wantEmpty(t)
	return made
}

func idOf(t *testing.T, text string) locked.ID {
	t.Helper()
	id, err := base64.RawURLEncoding.DecodeString(text)
	if err != nil {
		t.Fatal(err)
	}
	return locked.ID(id)
}

func (a *testAPI) startCopy(t *testing.T, email, password string) *testCopy {
	t.Helper()
	return a.startCopyAs(t, a.createProved(t, email, password), email, password)
}

func (a *testAPI) startCopyAs(t *testing.T, user signedInBody, email, password string) *testCopy {
	t.Helper()
	first := testPhone{Phone: lockedtest.NewPhone(), user: user}
	c := &testCopy{testAPI: a, email: email, password: password, first: first}
	c.Copy = lockedtest.StartCopy(t, idOf(t, first.user.Account.AccountID), first.Phone)
	a.as(t, first.user, "POST", "/v1/copy", stepBodyOf(t, c.Steps[0])).wantNumber(t, 1)
	c.connect(t, first).wantEmpty(t)
	return c
}

func (r reply) wantNumber(t *testing.T, number uint32) {
	t.Helper()
	if r.status != http.StatusCreated || read[listNumberBody](t, r).ListNumber != number {
		t.Fatalf("got %d and %s, want list number %d", r.status, r.text, number)
	}
}

func randomBytes(size int) []byte {
	content := make([]byte, size)
	rand.Read(content)
	return content
}

func stepBodyOf(t *testing.T, step locked.Step) stepBody {
	t.Helper()
	entry, err := locked.ParseEntry(step.Entry)
	if err != nil {
		t.Fatal(err)
	}
	body := stepBody{Entries: []entryBody{{Entry: step.Entry, Signature: step.Signature, CodeSignature: step.CodeSignature}}}
	receivers := entry.Phones
	switch entry.Kind {
	case locked.Add:
		receivers = receivers[len(receivers)-1:]
	case locked.Leave:
		receivers = nil
	default:
		body.CodeKeyBox = randomBytes(locked.KeyBoxSize)
	}
	for _, phone := range receivers {
		body.KeyBoxes = append(body.KeyBoxes, keyBoxBody{PhoneID: wireID(phone.ID), Box: randomBytes(locked.KeyBoxSize)})
	}
	if entry.Kind == locked.NewKeys {
		body.OldKeys = []oldKeyBody{{OldNumber: entry.Key - 1, NewNumber: entry.Key, Box: randomBytes(locked.OldKeyBoxSize)}}
	}
	return body
}

func (c *testCopy) connect(t *testing.T, phone testPhone) reply {
	t.Helper()
	token, err := base64.RawURLEncoding.DecodeString(phone.user.Session)
	if err != nil {
		t.Fatal(err)
	}
	return c.as(t, phone.user, "PUT", "/v1/sessions/current/phone", connectBody{
		PhoneID: wireID(phone.ID), Signature: phone.SignSession(c.Copy, token),
	})
}

func (c *testCopy) changeList(t *testing.T, user signedInBody, body stepBody, permission string) reply {
	t.Helper()
	return c.send(t, "POST", "/v1/copy/keys", body, http.Header{
		"Authorization": {"Bearer " + user.Session}, "Account-Id": {user.Account.AccountID}, "Password-Permission": {permission},
	})
}

func (c *testCopy) newPhone(t *testing.T) testPhone {
	t.Helper()
	return testPhone{Phone: lockedtest.NewPhone(), user: c.signedIn(t, c.email, c.password)}
}

func (c *testCopy) addWithCode(t *testing.T) testPhone {
	t.Helper()
	added := c.newPhone(t)
	step, code := c.AddPhone(nil, added.Phone)
	c.changeList(t, added.user, stepBodyOf(t, step), "").wantNumber(t, c.Newest().Number+1)
	c.Keep(t, step, code)
	c.connect(t, added).wantEmpty(t)
	return added
}

func (c *testCopy) checkRemoval(t *testing.T, phone testPhone, removed locked.ID, password string) reply {
	t.Helper()
	body := passwordCheckBody{Password: password, Purpose: account.NewKeys}
	if removed != (locked.ID{}) {
		id := wireID(removed)
		body.PhoneID = &id
	}
	return c.as(t, phone.user, "POST", "/v1/password-checks", body)
}

func (c *testCopy) newKeysPermission(t *testing.T, phone testPhone, removed locked.ID) string {
	t.Helper()
	got := c.checkRemoval(t, phone, removed, c.password)
	if got.status != http.StatusCreated {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	return read[permissionBody](t, got).Permission
}

func (c *testCopy) remove(t *testing.T, phone testPhone, removed ...testPhone) {
	t.Helper()
	var ids []locked.ID
	last := []locked.Checkpoint{phone.Last}
	var id locked.ID
	for _, one := range removed {
		ids, last, id = append(ids, one.ID), append(last, one.Last), one.ID
	}
	step, code := c.NewKeys(phone.Phone, ids, last...)
	c.changeList(t, phone.user, stepBodyOf(t, step), c.newKeysPermission(t, phone, id)).wantNumber(t, c.Newest().Number+1)
	c.Keep(t, step, code)
}

func (c *testCopy) keys(t *testing.T, user signedInBody) keysBody {
	t.Helper()
	got := c.as(t, user, "GET", "/v1/copy/keys", nil)
	if got.status != http.StatusOK {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	return read[keysBody](t, got)
}
