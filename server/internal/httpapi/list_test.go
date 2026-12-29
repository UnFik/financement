package httpapi

import (
	"bytes"
	"fmt"
	"net/http"
	"slices"
	"testing"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

func TestStartACopy(t *testing.T) {
	api := startAPI(t)
	phone := lockedtest.NewPhone()
	made := api.create(t, sari, sariPassword)
	copy := lockedtest.StartCopy(t, idOf(t, made.Account.AccountID), phone)
	body := stepBodyOf(t, copy.Steps[0])
	api.as(t, made, "GET", "/v1/copy/keys", nil).want(t, 404, "copy_missing")
	api.as(t, made, "POST", "/v1/copy", body).want(t, 403, "email_not_proved")
	api.prove(t, tokenOf(t, api.mail.wait(t, sari, 1)[0], "/email-proof")).wantEmpty(t)

	refused := []struct {
		name   string
		change func(*stepBody)
		status int
		code   string
	}{
		{"no box for the code", func(b *stepBody) { b.CodeKeyBox = nil }, 422, "key_boxes_wrong"},
		{"no box for the phone", func(b *stepBody) { b.KeyBoxes = nil }, 422, "key_boxes_wrong"},
		{"box for another phone", func(b *stepBody) { b.KeyBoxes = []keyBoxBody{{PhoneID: wireID{1}, Box: b.CodeKeyBox}} }, 422, "key_boxes_wrong"},
		{"box two times", func(b *stepBody) { b.KeyBoxes = append(b.KeyBoxes, b.KeyBoxes...) }, 422, "key_boxes_wrong"},
		{"short box", func(b *stepBody) { b.CodeKeyBox = b.CodeKeyBox[1:] }, 422, "key_boxes_wrong"},
		{"old key", func(b *stepBody) { b.OldKeys = []oldKeyBody{{OldNumber: 0, NewNumber: 1, Box: randomBytes(60)}} }, 422, "key_boxes_wrong"},
		{"no entry", func(b *stepBody) { b.Entries = nil }, 400, "body_not_correct"},
		{"two entries", func(b *stepBody) { b.Entries = append(b.Entries, b.Entries...) }, 400, "body_not_correct"},
	}
	for _, test := range refused {
		changed := stepBodyOf(t, copy.Steps[0])
		test.change(&changed)
		t.Run(test.name, func(t *testing.T) { api.as(t, made, "POST", "/v1/copy", changed).want(t, test.status, test.code) })
	}
	other := lockedtest.StartCopy(t, locked.ID{9}, phone)
	api.as(t, made, "POST", "/v1/copy", stepBodyOf(t, other.Steps[0])).want(t, 422, "wrong_copy")

	for range 2 {
		api.as(t, made, "POST", "/v1/copy", body).wantNumber(t, 1)
	}
	second := lockedtest.StartCopy(t, idOf(t, made.Account.AccountID), phone)
	api.as(t, made, "POST", "/v1/copy", stepBodyOf(t, second.Steps[0])).want(t, 409, "copy_exists")
	got := read[accountBody](t, api.as(t, made, "GET", "/v1/account", nil))
	if got.CopyID == nil || idOf(t, *got.CopyID) != copy.ID() || got.ListNumber != 1 {
		t.Fatalf("got %+v", got)
	}
}

func TestKeysForAPhoneAndForTheCode(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	stranger := c.signedIn(t, sari, sariPassword)
	own, withCode := c.keys(t, c.first.user), c.keys(t, stranger)
	if len(own.KeyBox) != locked.KeyBoxSize || own.CodeKeyBox != nil || withCode.KeyBox != nil || len(withCode.CodeKeyBox) != locked.KeyBoxSize {
		t.Fatalf("got %+v and %+v", own, withCode)
	}
	if locked.ID(own.CopyID) != c.ID() || len(own.List) != 1 || !bytes.Equal(own.List[0].Entry, c.Steps[0].Entry) || len(own.OldKeys) != 0 {
		t.Fatalf("got %+v", own)
	}
}

func TestExamplesOfTheListThroughTheServer(t *testing.T) {
	examples := lockedtest.Load(t)
	for after := range len(examples.List) {
		t.Run(fmt.Sprintf("after entry %d", after), func(t *testing.T) {
			api := startAPI(t)
			user := api.exampleAccount(t, examples, after)
			path := "/v1/copy"
			if after > 0 {
				path = "/v1/copy/keys"
				signer := examples.History(t, after).Newest().Phones[0].ID
				api.change(t, fmt.Sprintf("UPDATE sessions SET phone_id = x'%x'", signer[:]))
			}
			for _, item := range examples.ListRefuse {
				if item.After != after {
					continue
				}
				step := examples.Step(item.Entry)
				body := stepBody{Entries: []entryBody{{Entry: step.Entry, Signature: step.Signature, CodeSignature: step.CodeSignature}}}
				want := item.Expect
				if item.CheckedBy == "app" {
					want = "join_not_valid"
				}
				if got := api.as(t, user, "POST", path, body); got.code(t) != want {
					t.Errorf("%s: got %s, want %s", item.Name, got.text, want)
				}
			}
			if after == 0 {
				api.as(t, user, "GET", "/v1/copy/keys", nil).want(t, 404, "copy_missing")
				return
			}
			if list := read[keysBody](t, api.as(t, user, "GET", "/v1/copy/keys", nil)).List; len(list) != after {
				t.Fatalf("the list has %d entries", len(list))
			}
		})
	}
}

func (a *testAPI) exampleAccount(t *testing.T, examples lockedtest.Examples, entries int) signedInBody {
	t.Helper()
	made := a.createProved(t, sari, sariPassword)
	own := idOf(t, made.Account.AccountID)
	accountID, copyID := []byte(examples.Account), []byte(examples.Copy)
	statement := fmt.Sprintf(`BEGIN; PRAGMA defer_foreign_keys = ON;
UPDATE accounts SET id = x'%[1]x' WHERE id = x'%[2]x';
UPDATE sessions SET account_id = x'%[1]x' WHERE account_id = x'%[2]x';
UPDATE email_links SET account_id = x'%[1]x' WHERE account_id = x'%[2]x';`, accountID, own[:])
	if entries > 0 {
		statement += fmt.Sprintf("INSERT INTO copies (account_id, copy_id, list_number, created_at) VALUES (x'%x', x'%x', %d, 0);", accountID, copyID, entries)
	}
	for index := range entries {
		entry := examples.Entries[examples.List[index].Entry]
		code := "NULL"
		if len(entry.CodeSignature) > 0 {
			code = fmt.Sprintf("x'%x'", []byte(entry.CodeSignature))
		}
		statement += fmt.Sprintf("INSERT INTO phone_list VALUES (x'%x', %d, x'%x', x'%x', %s, x'%x');",
			accountID, index+1, []byte(entry.Entry), []byte(entry.Signature), code, []byte(examples.List[index].Hash))
	}
	history := examples.History(t, entries)
	listed := map[locked.ID]bool{}
	for index := range entries {
		entry, _ := history.Entry(uint32(index + 1))
		for _, phone := range entry.Phones {
			if listed[phone.ID] {
				continue
			}
			listed[phone.ID] = true
			removed := "NULL"
			if _, stays := history.Newest().Phone(phone.ID); !stays {
				removed = "1"
			}
			statement += fmt.Sprintf("INSERT INTO phones (account_id, phone_id, sign_key, box_key, removed_at) VALUES (x'%x', x'%x', x'%x', x'%x', %s);",
				accountID, phone.ID[:], phone.SignKey[:], phone.BoxKey[:], removed)
		}
	}
	a.change(t, statement+"COMMIT;")
	made.Account.AccountID = wireText(t, wireID(accountID))
	return made
}

func wireText(t *testing.T, id wireID) string {
	t.Helper()
	text, err := id.MarshalText()
	if err != nil {
		t.Fatal(err)
	}
	return string(text)
}

func (c *testCopy) join(t *testing.T, phone testPhone) (joinBody, reply) {
	t.Helper()
	body := joinBody{JoinID: wireID(randomBytes(16)), PhoneID: wireID(phone.ID), SignKey: wireHash(phone.SignKey), BoxKey: wireHash(phone.BoxKey)}
	return body, c.as(t, phone.user, "POST", "/v1/copy/joins", body)
}

func (c *testCopy) joinState(t *testing.T, user signedInBody, join joinBody) reply {
	t.Helper()
	return c.as(t, user, "GET", "/v1/copy/joins/"+wireText(t, join.JoinID), nil)
}

func TestAddAPhoneWithAQR(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	added := c.newPhone(t)
	join, made := c.join(t, added)
	expires := c.clock.Now().Add(5 * time.Minute).UnixMilli()
	if made.status != http.StatusCreated || read[joinTimeBody](t, made).ExpiresAt != expires {
		t.Fatalf("got %d and %s", made.status, made.text)
	}
	c.clock.add(time.Minute)
	if again := c.as(t, added.user, "POST", "/v1/copy/joins", join); again.text != made.text {
		t.Fatalf("got %s", again.text)
	}
	changed := join
	changed.BoxKey[0]++
	c.as(t, added.user, "POST", "/v1/copy/joins", changed).want(t, 409, "join_exists")
	if got := read[joinStateBody](t, c.joinState(t, added.user, join)); got.State != "waiting" || got.Approval != nil || got.ExpiresAt != expires {
		t.Fatalf("got %+v", got)
	}

	step, code := c.AddPhone(c.first.Phone, added.Phone)
	body := stepBodyOf(t, step)
	permission := c.permission(t, c.first.user, account.AddPhone, sariPassword)
	c.changeList(t, c.first.user, body, permission).want(t, 404, "join_not_valid")
	body.JoinID, body.Approval = join.JoinID, randomBytes(32)
	c.changeList(t, added.user, body, permission).want(t, 403, "phone_not_listed")
	c.changeList(t, c.first.user, body, "").want(t, 403, "permission_refused")
	c.changeList(t, c.first.user, body, c.newKeysPermission(t, c.first, locked.ID{})).want(t, 403, "permission_refused")
	short := body
	short.Approval = body.Approval[1:]
	c.changeList(t, c.first.user, short, permission).want(t, 404, "join_not_valid")
	for range 2 {
		c.changeList(t, c.first.user, body, permission).wantNumber(t, 2)
	}
	c.changeList(t, c.first.user, body, "").wantNumber(t, 2)
	c.Keep(t, step, code)

	c.clock.add(20 * time.Hour)
	got := read[joinStateBody](t, c.joinState(t, added.user, join))
	if got.State != "accepted" || got.ListNumber != 2 || !bytes.Equal(got.Approval, body.Approval) {
		t.Fatalf("got %+v", got)
	}
	c.connect(t, added).wantEmpty(t)
	if keys := c.keys(t, added.user); !bytes.Equal(keys.KeyBox, body.KeyBoxes[0].Box) || len(keys.List) != 2 {
		t.Fatalf("got %+v", keys)
	}

	next := c.newPhone(t)
	step, _ = c.AddPhone(c.first.Phone, next.Phone)
	used := stepBodyOf(t, step)
	used.JoinID, used.Approval = join.JoinID, body.Approval
	c.changeList(t, c.first.user, used, c.permission(t, c.first.user, account.AddPhone, sariPassword)).want(t, 404, "join_not_valid")
}

func TestJoinIsValidFor5Minutes(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	added := c.newPhone(t)
	join, _ := c.join(t, added)
	step, _ := c.AddPhone(c.first.Phone, added.Phone)
	body := stepBodyOf(t, step)
	body.JoinID, body.Approval = join.JoinID, randomBytes(32)
	permission := c.permission(t, c.first.user, account.AddPhone, sariPassword)
	c.clock.add(5 * time.Minute)
	c.changeList(t, c.first.user, body, permission).want(t, 404, "join_not_valid")
	c.joinState(t, added.user, join).want(t, 404, "join_not_valid")
}

func TestTwoPhonesAddAnEntryAtTheSameTime(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	type attempt struct {
		phone      testPhone
		body       stepBody
		permission string
	}
	var attempts []attempt
	for _, phone := range []testPhone{c.first, other} {
		step, _ := c.NewKeys(phone.Phone, nil)
		attempts = append(attempts, attempt{phone, stepBodyOf(t, step), c.newKeysPermission(t, phone, locked.ID{})})
	}
	replies := make(chan int, len(attempts))
	for index, one := range attempts {
		go func() {
			if c.changeList(t, one.phone.user, one.body, one.permission).status == http.StatusCreated {
				replies <- index
			}
			replies <- -1
		}()
	}
	winners, winner := 0, 0
	for finished := 0; finished < len(attempts); {
		if index := <-replies; index >= 0 {
			winners, winner = winners+1, index
		} else {
			finished++
		}
	}
	if winners != 1 {
		t.Fatalf("%d phones added entry 3", winners)
	}
	loser := attempts[1-winner]
	c.changeList(t, loser.phone.user, loser.body, loser.permission).want(t, 409, "order_bad")
	list := c.keys(t, loser.phone.user).List
	c.Keep(t, locked.Step(list[2]), lockedtest.Code{})
	step, _ := c.NewKeys(loser.phone.Phone, nil)
	c.changeList(t, loser.phone.user, stepBodyOf(t, step), loser.permission).wantNumber(t, 4)
}

func TestRemoveAPhone(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	removed, third := c.addWithCode(t), c.addWithCode(t)
	step, _ := c.NewKeys(c.first.Phone, []locked.ID{removed.ID})
	body := stepBodyOf(t, step)
	c.changeList(t, c.first.user, body, "").want(t, 403, "permission_refused")
	c.changeList(t, c.first.user, body, c.newKeysPermission(t, c.first, locked.ID{})).want(t, 403, "permission_refused")
	c.changeList(t, c.first.user, body, c.newKeysPermission(t, c.first, third.ID)).want(t, 403, "permission_refused")
	unused, _ := c.NewKeys(c.first.Phone, nil)
	permission := c.newKeysPermission(t, c.first, removed.ID)
	c.changeList(t, c.first.user, stepBodyOf(t, unused), permission).want(t, 403, "permission_refused")
	c.changeList(t, removed.user, body, permission).want(t, 403, "phone_not_listed")
	missing := body
	missing.OldKeys = nil
	c.changeList(t, c.first.user, missing, permission).want(t, 422, "key_boxes_wrong")
	both, _ := c.NewKeys(c.first.Phone, []locked.ID{removed.ID, third.ID})
	c.changeList(t, c.first.user, stepBodyOf(t, both), permission).want(t, 403, "permission_refused")
	c.changeList(t, c.first.user, body, permission).wantNumber(t, 4)

	c.as(t, removed.user, "GET", "/v1/copy/keys", nil).want(t, 401, "phone_removed")
	c.wantSignedIn(t, third.user)
	removed.user = c.signedIn(t, sari, sariPassword)
	c.connect(t, removed).want(t, 403, "phone_not_listed")
	keys := c.keys(t, third.user)
	if !bytes.Equal(keys.KeyBox, body.KeyBoxes[1].Box) || len(keys.OldKeys) != 1 || keys.OldKeys[0].NewNumber != 2 {
		t.Fatalf("got %+v", keys)
	}
	boxes, err := c.openDatabase(t, "server.db", 1).Query("SELECT key_number, receiver FROM key_boxes")
	if err != nil {
		t.Fatal(err)
	}
	defer boxes.Close()
	count := 0
	for ; boxes.Next(); count++ {
		var number int
		var receiver []byte
		if err := boxes.Scan(&number, &receiver); err != nil {
			t.Fatal(err)
		}
		if number != 2 || bytes.Equal(receiver, removed.ID[:]) {
			t.Errorf("there is a box of key %d for %x", number, receiver)
		}
	}
	if err := boxes.Err(); err != nil || count != 3 {
		t.Fatalf("there are %d boxes: %v", count, err)
	}
}

func TestLeaveTheList(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	leaving := c.addWithCode(t)
	step, code := c.Leave(leaving.Phone)
	c.changeList(t, c.first.user, stepBodyOf(t, step), "").want(t, 403, "phone_not_listed")
	c.changeList(t, leaving.user, stepBodyOf(t, step), "").wantNumber(t, 3)
	c.Keep(t, step, code)
	c.changeList(t, leaving.user, stepBodyOf(t, step), "").want(t, 401, "session_ended")
	if keys := c.keys(t, c.first.user); len(keys.List) != 3 {
		t.Fatalf("got %d entries", len(keys.List))
	}
}

func TestConnectASession(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	again := testPhone{Phone: c.first.Phone, user: c.signedIn(t, sari, sariPassword)}
	c.as(t, again.user, "PUT", "/v1/sessions/current/phone", connectBody{PhoneID: wireID(again.ID), Signature: randomBytes(64)}).want(t, 422, "signature_bad")
	other := testPhone{Phone: lockedtest.NewPhone(), user: again.user}
	c.connect(t, other).want(t, 403, "phone_not_listed")
	c.wantSignedIn(t, c.first.user)
	for range 2 {
		c.connect(t, again).wantEmpty(t)
	}
	c.as(t, c.first.user, "GET", "/v1/account", nil).want(t, 401, "session_ended")
	c.wantSignedIn(t, again.user)
}

func TestOldCheckpointIsRefused(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	change := other.Change(t, c.Copy, lockedtest.ChangeEdit{})
	c.change(t, fmt.Sprintf("UPDATE phones SET last_number = 1, last_hash = x'%x' WHERE phone_id = x'%x'", change.Hash[:], other.ID[:]))
	permission := c.newKeysPermission(t, c.first, other.ID)
	old, _ := c.NewKeys(c.first.Phone, []locked.ID{other.ID})
	c.changeList(t, c.first.user, stepBodyOf(t, old), permission).want(t, 409, "checkpoint_old")
	wrong := other.Last
	wrong.Hash[0]++
	different, _ := c.NewKeys(c.first.Phone, []locked.ID{other.ID}, wrong)
	c.changeList(t, c.first.user, stepBodyOf(t, different), permission).want(t, 409, "checkpoint_old")
	leave, _ := c.Leave(c.first.Phone)
	c.changeList(t, c.first.user, stepBodyOf(t, leave), "").want(t, 409, "checkpoint_old")
	correct, _ := c.NewKeys(c.first.Phone, []locked.ID{other.ID}, other.Last)
	c.changeList(t, c.first.user, stepBodyOf(t, correct), permission).wantNumber(t, 3)
}

func TestPasswordCheckOfAListedPhone(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	stranger := testPhone{user: c.signedIn(t, sari, sariPassword)}
	c.failFiveTimes(t, sari)
	c.checkPassword(t, stranger.user, account.DeleteCopy, sariPassword).want(t, 429, "too_many_passwords")
	c.checkRemoval(t, stranger, other.ID, sariPassword).want(t, 403, "phone_not_listed")
	c.newKeysPermission(t, c.first, other.ID)
	for range 5 {
		c.checkRemoval(t, c.first, other.ID, budiPassword).want(t, 403, "password_wrong")
	}
	c.checkRemoval(t, c.first, other.ID, sariPassword).want(t, 429, "too_many_passwords")
	c.permission(t, other.user, account.AddPhone, sariPassword)
	for _, wrong := range []locked.ID{c.first.ID, {7}} {
		c.clock.add(15 * time.Minute)
		c.checkRemoval(t, c.first, wrong, sariPassword).want(t, 422, "phone_to_remove_wrong")
	}
	id := wireID(other.ID)
	c.as(t, c.first.user, "POST", "/v1/password-checks", passwordCheckBody{Password: sariPassword, Purpose: account.DeleteCopy, PhoneID: &id}).want(t, 422, "phone_to_remove_wrong")
}

func (w *twoAccounts) startCopies(t *testing.T) (*testCopy, *testCopy) {
	t.Helper()
	w.prove(t, w.sariLink).wantEmpty(t)
	w.prove(t, tokenOf(t, w.mail.wait(t, budi, 1)[0], "/email-proof")).wantEmpty(t)
	var copies []*testCopy
	for _, user := range []struct {
		made            signedInBody
		email, password string
	}{{w.sari, sari, sariPassword}, {w.budi, budi, budiPassword}} {
		c := &testCopy{testAPI: w.testAPI, email: user.email, password: user.password, first: testPhone{Phone: lockedtest.NewPhone(), user: user.made}}
		c.Copy = lockedtest.StartCopy(t, idOf(t, user.made.Account.AccountID), c.first.Phone)
		w.as(t, user.made, "POST", "/v1/copy", stepBodyOf(t, c.Steps[0])).wantNumber(t, 1)
		c.connect(t, c.first).wantEmpty(t)
		copies = append(copies, c)
	}
	return copies[0], copies[1]
}

func (c *testCopy) wantUnchanged(t *testing.T, before keysBody) {
	t.Helper()
	after := c.keys(t, c.first.user)
	if len(after.List) != len(before.List) || !bytes.Equal(after.KeyBox, before.KeyBox) || after.CopyID != before.CopyID {
		t.Fatalf("got %+v, want %+v", after, before)
	}
}

func readCopy(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	got := read[keysBody](t, w.asBudiForSari(t, "GET", "/v1/copy/keys"))
	if locked.ID(got.CopyID) != ofBudi.ID() || bytes.Equal(got.KeyBox, ofSari.keys(t, ofSari.first.user).KeyBox) {
		t.Fatalf("got %+v", got)
	}
}

func changeCopy(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	before := ofSari.keys(t, ofSari.first.user)
	step, _ := ofSari.NewKeys(ofSari.first.Phone, nil)
	permission := ofBudi.newKeysPermission(t, ofBudi.first, locked.ID{})
	ofBudi.changeList(t, w.budi, stepBodyOf(t, step), permission).want(t, 422, "wrong_copy")
	ofSari.changeList(t, w.sari, stepBodyOf(t, step), permission).want(t, 403, "permission_refused")
	own, _ := ofBudi.NewKeys(ofBudi.first.Phone, nil)
	ofBudi.changeList(t, w.budi, stepBodyOf(t, own), permission).wantNumber(t, 2)
	ofSari.wantUnchanged(t, before)
}

func deleteCopy(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	before := ofSari.keys(t, ofSari.first.user)
	w.asBudiForSari(t, "DELETE", "/v1/copy").want(t, 403, "permission_refused")
	mixed := signedInBody{Session: w.budi.Session, Account: w.sari.Account}
	w.testAPI.deleteCopy(t, mixed, w.permission(t, w.sari, account.DeleteCopy, sariPassword)).want(t, 403, "permission_refused")
	w.testAPI.deleteCopy(t, mixed, w.permission(t, mixed, account.DeleteCopy, budiPassword)).wantEmpty(t)
	ofBudi.keysMissing(t, ofBudi.first)
	ofSari.wantUnchanged(t, before)
	w.testAPI.deleteAccount(t, w.budi, w.permission(t, w.budi, account.DeleteAccount, budiPassword)).wantEmpty(t)
	ofSari.wantUnchanged(t, before)
}

func readPhone(t *testing.T, w *twoAccounts) {
	ofSari, _ := w.startCopies(t)
	id := wireID(ofSari.first.ID)
	w.as(t, w.budi, "POST", "/v1/password-checks", passwordCheckBody{Password: budiPassword, Purpose: account.NewKeys, PhoneID: &id}).want(t, 422, "phone_to_remove_wrong")
}

func changePhone(t *testing.T, w *twoAccounts) {
	ofSari, _ := w.startCopies(t)
	stranger := testPhone{Phone: ofSari.first.Phone, user: w.signedIn(t, budi, budiPassword)}
	ofSari.connect(t, stranger).want(t, 403, "phone_not_listed")
	w.wantSignedIn(t, w.sari)
}

func deletePhone(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	other := ofBudi.addWithCode(t)
	ofBudi.remove(t, ofBudi.first, other)
	w.as(t, other.user, "GET", "/v1/account", nil).want(t, 401, "phone_removed")
	ofSari.wantUnchanged(t, ofSari.keys(t, ofSari.first.user))
}

func readJoin(t *testing.T, w *twoAccounts) {
	ofSari, _ := w.startCopies(t)
	join, _ := ofSari.join(t, ofSari.newPhone(t))
	w.asBudiForSari(t, "GET", "/v1/copy/joins/"+wireText(t, join.JoinID)).want(t, 404, "join_not_valid")
}

func changeJoin(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	added := ofBudi.newPhone(t)
	join, _ := ofSari.join(t, testPhone{Phone: added.Phone, user: w.sari})
	step, _ := ofBudi.AddPhone(ofBudi.first.Phone, added.Phone)
	body := stepBodyOf(t, step)
	body.JoinID, body.Approval = join.JoinID, randomBytes(32)
	ofBudi.changeList(t, w.budi, body, w.permission(t, w.budi, account.AddPhone, budiPassword)).want(t, 404, "join_not_valid")
	changed := join
	changed.SignKey[0]++
	if got := w.as(t, w.budi, "POST", "/v1/copy/joins", changed); got.status != http.StatusCreated {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	if got := read[joinStateBody](t, ofSari.joinState(t, w.sari, join)); got.State != "waiting" {
		t.Fatalf("got %+v", got)
	}
}

func deleteJoin(t *testing.T, w *twoAccounts) {
	ofSari, _ := w.startCopies(t)
	join, _ := ofSari.join(t, ofSari.newPhone(t))
	w.testAPI.deleteAccount(t, w.budi, w.permission(t, w.budi, account.DeleteAccount, budiPassword)).wantEmpty(t)
	if got := ofSari.joinState(t, w.sari, join); got.status != http.StatusOK {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
}

func TestSignedKeysHaveNoOrderOfReceivers(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	c.addWithCode(t)
	step, _ := c.NewKeys(c.first.Phone, nil)
	body := stepBodyOf(t, step)
	slices.Reverse(body.KeyBoxes)
	c.changeList(t, c.first.user, body, c.newKeysPermission(t, c.first, locked.ID{})).wantNumber(t, 3)
}
