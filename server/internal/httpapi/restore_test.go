package httpapi

import (
	"bytes"
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"path/filepath"
	"testing"
	"time"

	"filippo.io/age"

	"financement/server/internal/account"
	"financement/server/internal/backup"
	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

type testBackup struct {
	path     string
	identity *age.HybridIdentity
}

func (a *testAPI) backUp(t *testing.T) testBackup {
	t.Helper()
	identity, err := age.GenerateHybridIdentity()
	if err != nil {
		t.Fatal(err)
	}
	path, err := backup.New(backup.Options{
		DataFolder: filepath.Join(a.folder, "data"), Folder: t.TempDir(), Recipients: []age.Recipient{identity.Recipient()},
		Keys: testKeys, Now: a.clock.Now, Failed: func(err error) { t.Error(err) },
	}).Make(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	return testBackup{path: path, identity: identity}
}

func (a *testAPI) restore(t *testing.T, made testBackup) (*testAPI, backup.Restored) {
	t.Helper()
	folder := t.TempDir()
	restored, err := backup.Restore(context.Background(), backup.RestoreOptions{
		Backup: made.path, Identities: []age.Identity{made.identity}, ActiveFolder: filepath.Join(a.folder, "data"),
		Target: filepath.Join(folder, "data"), Now: a.clock.Now,
	})
	if err != nil {
		t.Fatal(err)
	}
	api := openAPI(t, folder, a.mail, a.clock)
	if err := errors.Join(api.service.FinishRemovals(context.Background()), api.copies.FinishRemovals(context.Background())); err != nil {
		t.Fatal(err)
	}
	return api, restored
}

func (c *testCopy) on(api *testAPI) *testCopy {
	other := *c
	other.testAPI = api
	return &other
}

func (a *testAPI) generation(t *testing.T, user signedInBody) string {
	t.Helper()
	return read[accountBody](t, a.as(t, user, "GET", "/v1/account", nil)).Generation
}

func (c *testCopy) newerStep(t *testing.T, phone testPhone, known int) stepBody {
	t.Helper()
	newest := c.Newest()
	raw, err := base64.RawURLEncoding.DecodeString(phone.user.Session)
	if err != nil {
		t.Fatal(err)
	}
	body := stepBody{CodeKeyBox: randomBytes(locked.KeyBoxSize), PhoneID: wireID(phone.ID), Signature: phone.SignSession(c.Copy, raw)}
	for _, step := range c.Steps[known:] {
		body.Entries = append(body.Entries, entryBody{Entry: step.Entry, Signature: step.Signature, CodeSignature: step.CodeSignature})
	}
	for _, one := range newest.Phones {
		body.KeyBoxes = append(body.KeyBoxes, keyBoxBody{PhoneID: wireID(one.ID), Box: randomBytes(locked.KeyBoxSize)})
	}
	for key := uint32(1); key < newest.Key; key++ {
		body.OldKeys = append(body.OldKeys, oldKeyBody{OldNumber: key, NewNumber: key + 1, Box: randomBytes(locked.OldKeyBoxSize)})
	}
	return body
}

func TestRestoreOfTwoAccounts(t *testing.T) {
	api := startAPI(t)
	c := api.startCopy(t, sari, sariPassword)
	reader := c.addWithCode(t)
	ofBudi := api.startCopy(t, budi, budiPassword)
	signedOut := api.signedIn(t, sari, sariPassword)
	first, firstChanges := c.newSend(t, c.first, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	c.post(t, c.first, first).wantPlaces(t, 1, 2)
	send, _ := ofBudi.newSend(t, ofBudi.first, lockedtest.ChangeEdit{})
	ofBudi.post(t, ofBudi.first, send).wantPlaces(t, 1)
	reset := api.resetToken(t, sari)
	permission := api.permission(t, c.first.user, account.DeleteCopy, sariPassword)
	made := api.backUp(t)

	api.clock.add(20 * time.Minute)
	second, secondChanges := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	ofReader, readerChanges := c.newSend(t, reader, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{Removes: []locked.ID{firstChanges[0].Header.Change}})
	c.post(t, c.first, second).wantPlaces(t, 3)
	c.post(t, reader, ofReader).wantPlaces(t, 4, 5)
	api.as(t, signedOut, "DELETE", "/v1/sessions/current", nil).wantEmpty(t)
	api.deleteAccount(t, ofBudi.first.user, api.permission(t, ofBudi.first.user, account.DeleteAccount, budiPassword)).wantEmpty(t)
	api.clock.add(-15 * time.Minute)

	restoredAPI, counts := api.restore(t, made)
	if counts.Accounts != 1 || counts.Copies != 1 || counts.Changes != 2 {
		t.Fatalf("got %+v", counts)
	}
	if bytes.Contains(restoredAPI.databaseContent(t), []byte(budi)) {
		t.Fatal("the deleted account came back")
	}
	restoredAPI.as(t, ofBudi.first.user, "GET", "/v1/account", nil).want(t, 401, "account_deleted")
	restoredAPI.signIn(t, budi, budiPassword).want(t, 403, "sign_in_refused")
	restoredAPI.as(t, signedOut, "GET", "/v1/account", nil).want(t, 401, "session_ended")
	restoredAPI.send(t, "POST", "/v1/password-resets/check", tokenBody{reset}, nil).want(t, 404, "link_not_valid")
	restoredAPI.deleteCopy(t, c.first.user, permission).want(t, 403, "permission_refused")
	if before, after := api.generation(t, c.first.user), restoredAPI.generation(t, c.first.user); before == after {
		t.Fatal("the generation did not change")
	}

	after := c.on(restoredAPI)
	if keys := after.keys(t, c.first.user); keys.NewerList != nil || len(keys.KeyBox) == 0 {
		t.Fatalf("got %+v", keys)
	}
	if own := after.page(t, c.first, "").Own; own.NextNumber != 3 {
		t.Fatalf("got %+v", own)
	}
	if own := after.page(t, reader, "").Own; own.NextNumber != 1 {
		t.Fatalf("got %+v", own)
	}
	after.post(t, reader, ofReader).wantPlaces(t, 3, 4)
	after.post(t, c.first, first, second).wantPlaces(t, 1, 2, 5)
	page := after.page(t, reader, "?after=0")
	want := map[locked.ID][]byte{
		firstChanges[0].Header.Change: {}, firstChanges[1].Header.Change: firstChanges[1].Box, secondChanges[0].Header.Change: secondChanges[0].Box,
		readerChanges[0].Header.Change: readerChanges[0].Box, readerChanges[1].Header.Change: readerChanges[1].Box,
	}
	if len(page.Changes) != len(want) {
		t.Fatalf("got %d changes", len(page.Changes))
	}
	for _, got := range page.Changes {
		change, err := locked.ParseChange(got.Header, got.Box, locked.Hash(got.BoxHash))
		if err != nil {
			t.Fatal(err)
		}
		if box, found := want[change.Header.Change]; !found || !bytes.Equal(box, got.Box) {
			t.Fatalf("got a different box for %x", change.Header.Change)
		}
	}
}

func TestPhoneListAfterARestore(t *testing.T) {
	api := startAPI(t)
	c := api.startCopy(t, sari, sariPassword)
	removed := c.addWithCode(t)
	send, _ := c.newSend(t, removed, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	c.post(t, removed, send).wantPlaces(t, 1, 2)
	made := api.backUp(t)

	fromOldCode, _ := c.AddPhone(nil, lockedtest.NewPhone())
	c.remove(t, c.first, removed)
	third := c.addWithCode(t)
	late, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, late).wantPlaces(t, 3)

	restoredAPI, _ := api.restore(t, made)
	after := c.on(restoredAPI)
	wantBehind := func() {
		t.Helper()
		newest := c.Newest()
		keys := after.keys(t, c.first.user)
		if keys.KeyBox != nil || keys.CodeKeyBox != nil || len(keys.List) != 2 || keys.NewerList == nil ||
			keys.NewerList.Number != int64(newest.Number) || keys.NewerList.Hash != wireHash(newest.Hash) {
			t.Fatalf("got %+v", keys)
		}
	}
	wantBehind()
	without := after.signedIn(t, sari, sariPassword)
	if keys := after.keys(t, without); keys.KeyBox != nil || keys.CodeKeyBox != nil || keys.NewerList == nil {
		t.Fatalf("got %+v", keys)
	}
	after.as(t, removed.user, "GET", "/v1/account", nil).want(t, 401, "phone_removed")
	after.connect(t, testPhone{Phone: removed.Phone, user: without}).want(t, 409, "newer_list_needed")
	after.connect(t, testPhone{Phone: c.first.Phone, user: without}).want(t, 409, "newer_list_needed")
	after.changeList(t, without, stepBodyOf(t, fromOldCode), "").want(t, 409, "newer_list_needed")

	third.user = after.signedIn(t, sari, sariPassword)
	correct := c.newerStep(t, third, 2)
	for name, item := range map[string]struct {
		change func(*stepBody)
		status int
		code   string
	}{
		"a list that is not complete": {func(s *stepBody) { s.Entries = s.Entries[:1] }, 409, "newer_list_needed"},
		"a missing entry":             {func(s *stepBody) { s.Entries = s.Entries[1:] }, 409, "order_bad"},
		"a missing old key":           {func(s *stepBody) { s.OldKeys = nil }, 422, "key_boxes_wrong"},
		"a missing key box":           {func(s *stepBody) { s.KeyBoxes = s.KeyBoxes[1:] }, 422, "key_boxes_wrong"},
		"a missing box of the code":   {func(s *stepBody) { s.CodeKeyBox = nil }, 422, "key_boxes_wrong"},
		"a wrong signature":           {func(s *stepBody) { s.Signature = randomBytes(64) }, 422, "signature_bad"},
		"a removed phone":             {func(s *stepBody) { s.PhoneID = wireID(removed.ID) }, 403, "phone_not_listed"},
	} {
		body := correct
		item.change(&body)
		if got := after.changeList(t, third.user, body, ""); got.status != item.status || got.code(t) != item.code {
			t.Errorf("%s: got %d and %s", name, got.status, got.text)
		}
	}
	wantBehind()

	for range 2 {
		after.changeList(t, third.user, correct, "").wantNumber(t, 4)
	}
	keys := after.keys(t, third.user)
	if keys.NewerList != nil || !bytes.Equal(keys.KeyBox, correct.KeyBoxes[1].Box) || len(keys.List) != 4 || len(keys.OldKeys) != 1 || !bytes.Equal(keys.OldKeys[0].Box, correct.OldKeys[0].Box) {
		t.Fatalf("got %+v", keys)
	}
	if keys := after.keys(t, c.first.user); !bytes.Equal(keys.KeyBox, correct.KeyBoxes[0].Box) {
		t.Fatalf("got %+v", keys)
	}
	after.connect(t, testPhone{Phone: removed.Phone, user: without}).want(t, 403, "phone_not_listed")
	after.changeList(t, without, stepBodyOf(t, fromOldCode), "").want(t, 409, "order_bad")
	after.post(t, c.first, late).wantPlaces(t, 3)
	if page := after.page(t, third, ""); len(page.Changes) != 3 {
		t.Fatalf("got %d changes", len(page.Changes))
	}
	if err := restoredAPI.copies.FinishRemovals(context.Background()); err != nil {
		t.Fatal(err)
	}
	if keys := after.keys(t, third.user); keys.NewerList != nil {
		t.Fatalf("got %+v", keys)
	}
}

func TestRestoreDropsChangesAboveTheCheckpoint(t *testing.T) {
	api := startAPI(t)
	c := api.startCopy(t, sari, sariPassword)
	removed := c.addWithCode(t)
	send, _ := c.newSend(t, removed, lockedtest.ChangeEdit{})
	c.post(t, removed, send).wantPlaces(t, 1)
	kept := removed.Last
	hidden, _ := c.newSend(t, removed, lockedtest.ChangeEdit{})
	c.post(t, removed, hidden).wantPlaces(t, 2)
	made := api.backUp(t)
	c.change(t, fmt.Sprintf("DELETE FROM changes WHERE place = 2; UPDATE phones SET last_number = 1, last_hash = x'%x' WHERE phone_id = x'%x'", kept.Hash[:], removed.ID[:]))
	removed.Last = kept
	c.remove(t, c.first, removed)

	restoredAPI, _ := api.restore(t, made)
	after := c.on(restoredAPI)
	after.changeList(t, c.first.user, c.newerStep(t, c.first, 2), "").wantNumber(t, 3)
	if page := after.page(t, c.first, ""); len(page.Changes) != 1 || page.Changes[0].Place != 1 {
		t.Fatalf("got %+v", page.Changes)
	}
	next, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	after.post(t, c.first, next).wantPlaces(t, 3)
}

func TestACopyThatIsNewerThanTheBackup(t *testing.T) {
	api := startAPI(t)
	user := api.create(t, sari, sariPassword)
	made := api.backUp(t)
	api.prove(t, tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")).wantEmpty(t)
	c := api.startCopyAs(t, user, sari, sariPassword)
	c.addWithCode(t)
	send, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, send).wantPlaces(t, 1)

	restoredAPI, _ := api.restore(t, made)
	after := c.on(restoredAPI)
	body := c.newerStep(t, c.first, 0)
	after.keysMissing(t, c.first)
	after.changeList(t, user, body, "").want(t, 403, "email_not_proved")
	restoredAPI.clock.add(time.Hour)
	restoredAPI.as(t, user, "POST", "/v1/email-proofs/links", nil)
	restoredAPI.prove(t, tokenOf(t, api.mail.wait(t, sari, 2)[1], "/email-proof")).wantEmpty(t)
	after.as(t, user, "POST", "/v1/copy", stepBodyOf(t, c.Steps[0])).want(t, 409, "newer_list_needed")
	short := body
	short.Entries = body.Entries[:1]
	after.changeList(t, user, short, "").want(t, 409, "newer_list_needed")
	unknown := *c
	unknown.testAPI = restoredAPI
	unknown.Copy = lockedtest.StartCopy(t, c.Account(), c.first.Phone)
	after.changeList(t, user, unknown.newerStep(t, c.first, 0), "").want(t, 404, "copy_missing")
	for range 2 {
		after.changeList(t, user, body, "").wantNumber(t, 2)
	}
	after.post(t, c.first, send).wantPlaces(t, 1)
	if keys := after.keys(t, user); keys.NewerList != nil || len(keys.List) != 2 || !bytes.Equal(keys.KeyBox, body.KeyBoxes[0].Box) {
		t.Fatalf("got %+v", keys)
	}
}

func TestADeletedCopyStaysAwayAfterARestore(t *testing.T) {
	api := startAPI(t)
	c := api.startCopy(t, sari, sariPassword)
	send, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, send).wantPlaces(t, 1)
	made := api.backUp(t)
	api.deleteCopy(t, c.first.user, api.permission(t, c.first.user, account.DeleteCopy, sariPassword)).wantEmpty(t)
	restoredAPI, counts := api.restore(t, made)
	if counts.Accounts != 1 || counts.Copies != 0 || counts.Changes != 0 {
		t.Fatalf("got %+v", counts)
	}
	after := c.on(restoredAPI)
	after.wantNoRows(t)
	after.keysMissing(t, c.first)
	after.changeList(t, c.first.user, c.newerStep(t, c.first, 0), "").want(t, 409, "copy_deleted")
}

func TestEmptyBoxesOnlyAfterARestore(t *testing.T) {
	api := startAPI(t)
	c := api.startCopy(t, sari, sariPassword)
	reader := c.addWithCode(t)
	send, changes := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	empty := send
	empty.Changes = []changeBody{bodyOf(changes[0])}
	empty.Changes[0].Box = nil
	c.post(t, c.first, empty).want(t, 422, "box_damaged")
	restoredAPI, _ := api.restore(t, api.backUp(t))
	after := c.on(restoredAPI)
	after.post(t, c.first, empty).wantPlaces(t, 1)
	if page := after.page(t, reader, ""); len(page.Changes) != 1 || len(page.Changes[0].Box) != 0 {
		t.Fatalf("got %+v", page.Changes)
	}
}

func TestStartCorrectsThePlaceOfThePhoneList(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.startCopy(t, budi, budiPassword)
	other.addWithCode(t)
	removed := c.openDatabase(t, "removals.db")
	for _, statement := range []string{"DELETE FROM phone_lists", "UPDATE phone_lists SET number = 1, entry_hash = zeroblob(32) WHERE number = 2"} {
		if _, err := removed.Exec(statement); err != nil {
			t.Fatal(err)
		}
		if err := c.copies.FinishRemovals(context.Background()); err != nil {
			t.Fatal(err)
		}
		lists, err := c.removals.PhoneLists(context.Background())
		if err != nil || len(lists) != 2 {
			t.Fatalf("got %+v and %v", lists, err)
		}
		for _, list := range lists {
			if newest := c.Newest(); list.Number != 1 || !bytes.Equal(list.Entry, newest.Hash[:]) {
				if newest = other.Newest(); list.Number != 2 || !bytes.Equal(list.Entry, newest.Hash[:]) {
					t.Fatalf("got %+v", list)
				}
			}
		}
		if keys := other.keys(t, other.first.user); keys.NewerList != nil || len(keys.KeyBox) == 0 {
			t.Fatalf("got %+v", keys)
		}
	}
}
