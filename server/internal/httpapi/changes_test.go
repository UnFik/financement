package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"slices"
	"testing"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/lockedtest"
)

func bodyOf(change locked.Change) changeBody {
	return changeBody{Header: change.Header.Raw, Box: change.Box, BoxHash: wireHash(change.BoxHash)}
}

func (c *testCopy) sendOf(phone testPhone, changes ...locked.Change) sendBody {
	send := phone.Send(c.Copy, changes...)
	body := sendBody{First: send.First, Signature: send.Signature}
	for index, change := range changes {
		body.Hashes = append(body.Hashes, send.Hashes[index][:]...)
		body.Changes = append(body.Changes, bodyOf(change))
	}
	return body
}

func (c *testCopy) newSend(t *testing.T, phone testPhone, edits ...lockedtest.ChangeEdit) (sendBody, []locked.Change) {
	t.Helper()
	var changes []locked.Change
	for _, edit := range edits {
		changes = append(changes, phone.Change(t, c.Copy, edit))
	}
	return c.sendOf(phone, changes...), changes
}

func (c *testCopy) post(t *testing.T, phone testPhone, sends ...sendBody) reply {
	t.Helper()
	return c.as(t, phone.user, "POST", "/v1/copy/changes", sendsBody{Sends: sends})
}

func (r reply) wantPlaces(t *testing.T, places ...int64) {
	t.Helper()
	if r.status != http.StatusOK || !slices.Equal(read[placesBody](t, r).Places, places) {
		t.Fatalf("got %d and %s, want places %v", r.status, r.text, places)
	}
}

func (c *testCopy) page(t *testing.T, phone testPhone, query string) pageBody {
	t.Helper()
	got := c.as(t, phone.user, "GET", "/v1/copy/changes"+query, nil)
	if got.status != http.StatusOK {
		t.Fatalf("got %d and %s", got.status, got.text)
	}
	return read[pageBody](t, got)
}

func (c *testCopy) count(t *testing.T, table string) int {
	t.Helper()
	var count int
	if err := c.openDatabase(t, "server.db", 1).QueryRow("SELECT COUNT(*) FROM " + table).Scan(&count); err != nil {
		t.Fatal(err)
	}
	return count
}

func (c *testCopy) lose(t *testing.T, phone testPhone, number int) {
	t.Helper()
	c.change(t, fmt.Sprintf("DELETE FROM changes WHERE phone_id = x'%x' AND phone_number = %d", phone.ID[:], number))
}

func TestExamplesOfTheChangesThroughTheServer(t *testing.T) {
	examples := lockedtest.Load(t)
	checkedByApp := []string{"wait", "format_new", "missing", "emptied", "box_bad", "content_bad", "item_wrong"}
	serverOnly := map[string]string{
		"one-change-is-missing":           "number_wrong",
		"removed-phone-rewrites-with-gap": "phone_not_listed",
		"removed-phone-rewrites":          "phone_not_listed",
		"removed-phone-true-history":      "phone_not_listed",
		"after-removal":                   "phone_not_listed",
		"phone-not-in-list":               "phone_not_listed",
		"all-phones-new-phone":            "phone_not_listed",
	}
	for count := 1; count <= len(examples.List); count++ {
		t.Run(fmt.Sprintf("list with %d entries", count), func(t *testing.T) {
			api := startAPI(t)
			user := api.exampleAccount(t, examples, count)
			for _, item := range examples.Receive {
				if item.List != count {
					continue
				}
				api.change(t, "DELETE FROM changes; DELETE FROM sends; DELETE FROM removed_changes; UPDATE copies SET last_place = 0; UPDATE phones SET last_number = 0, last_hash = zeroblob(32)")
				send := func(name string) string {
					example := examples.Sends[name]
					body := sendBody{First: example.First, Signature: example.Signature}
					for _, hash := range example.Hashes {
						body.Hashes = append(body.Hashes, hash...)
					}
					for _, change := range example.Changes {
						one := examples.Changes[change]
						body.Changes = append(body.Changes, changeBody{Header: one.Header, Box: examples.Box(example, change), BoxHash: wireHash(one.BoxHash)})
					}
					api.change(t, fmt.Sprintf("UPDATE sessions SET phone_id = x'%x'", []byte(example.Phone)))
					got := api.as(t, user, "POST", "/v1/copy/changes", sendsBody{Sends: []sendBody{body}})
					if got.status == http.StatusOK {
						return "accept"
					}
					return got.code(t)
				}
				want, special := serverOnly[item.Name]
				for index, name := range item.Before {
					if got := send(name); got != "accept" && !special {
						t.Fatalf("%s: send %d before got %s", item.Name, index, got)
					}
				}
				if !special {
					want = "accept"
					for _, code := range item.Expect {
						if code != "accept" && !slices.Contains(checkedByApp, code) {
							want = code
							break
						}
					}
				}
				got := "accept"
				for _, name := range item.Page {
					if code := send(name); code != "accept" {
						got = code
						break
					}
				}
				if got != want {
					t.Errorf("%s: got %s, want %s of %v", item.Name, got, want, item.Expect)
				}
			}
		})
	}
}

func TestSendAndGetChanges(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	first, changes := c.newSend(t, c.first, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	c.post(t, c.first, first).wantPlaces(t, 1, 2)
	second, more := c.newSend(t, other, lockedtest.ChangeEdit{})
	third, last := c.newSend(t, other, lockedtest.ChangeEdit{})
	c.post(t, other, second, third).wantPlaces(t, 3, 4)
	changes = slices.Concat(changes, more, last)

	page := c.page(t, other, "")
	if page.LastPlace != 4 || page.More || page.ListNumber != 2 || len(page.Changes) != 4 || len(page.Sends) != 3 {
		t.Fatalf("got %+v", page)
	}
	account := read[accountBody](t, c.as(t, other.user, "GET", "/v1/account", nil))
	if wireText(t, page.Generation) != account.Generation {
		t.Fatalf("got generation %s, want %s", wireText(t, page.Generation), account.Generation)
	}
	for index, got := range page.Changes {
		want := changes[index]
		send := page.Sends[got.Send]
		position := int(int64(want.Header.Number) - send.First)
		if got.Place != int64(index+1) || !bytes.Equal(got.Header, want.Header.Raw) || !bytes.Equal(got.Box, want.Box) || got.BoxHash != wireHash(want.BoxHash) {
			t.Errorf("change %d is different", index)
		}
		if send.PhoneID != wireID(want.Header.Phone) || !bytes.Equal(send.Hashes[32*position:32*position+32], want.Hash[:]) {
			t.Errorf("change %d has the wrong send", index)
		}
	}
	if own := page.Own; own.NextNumber != 3 || len(own.Missing) != 0 || len(own.Repairs) != 0 {
		t.Fatalf("got %+v", own)
	}
	if page := c.page(t, other, "?after=1&limit=2"); len(page.Changes) != 2 || page.Changes[0].Place != 2 || !page.More {
		t.Fatalf("got %+v", page)
	}
	if page := c.page(t, other, "?after=4"); len(page.Changes) != 0 || page.More || page.LastPlace != 4 {
		t.Fatalf("got %+v", page)
	}
	for _, query := range []string{"?after=-1", "?limit=0", "?limit=101", "?after=x"} {
		c.as(t, other.user, "GET", "/v1/copy/changes"+query, nil).want(t, 400, "body_not_correct")
	}
	rows, err := c.openDatabase(t, "server.db", 1).Query("SELECT change_id, item_id, phone_id, phone_number, key_number FROM changes ORDER BY place")
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	for index := 0; rows.Next(); index++ {
		var id, item, phone []byte
		var number, key uint32
		if err := rows.Scan(&id, &item, &phone, &number, &key); err != nil {
			t.Fatal(err)
		}
		header := changes[index].Header
		if locked.ID(id) != header.Change || locked.Hash(item) != header.Item || locked.ID(phone) != header.Phone || number != header.Number || key != header.Key {
			t.Errorf("the columns of change %d are different from the header", index)
		}
	}
}

func TestAPageHasALargestSize(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	for range 3 {
		body, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{Box: randomBytes(900_000)})
		if got := c.post(t, c.first, body); got.status != http.StatusOK {
			t.Fatalf("got %d and %s", got.status, got.text)
		}
	}
	first := c.page(t, c.first, "")
	if len(first.Changes) != 2 || !first.More {
		t.Fatalf("got %d changes", len(first.Changes))
	}
	if rest := c.page(t, c.first, "?after=2"); len(rest.Changes) != 1 || rest.More {
		t.Fatalf("got %d changes", len(rest.Changes))
	}
}

func TestARepeatedSendStoresOneChange(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	body, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	content, err := json.Marshal(sendsBody{Sends: []sendBody{body}})
	if err != nil {
		t.Fatal(err)
	}
	connection, err := net.Dial("tcp", c.address)
	if err != nil {
		t.Fatal(err)
	}
	fmt.Fprintf(connection, "POST /v1/copy/changes HTTP/1.1\r\nHost: %s\r\nAuthorization: Bearer %s\r\nAccount-Id: %s\r\nContent-Type: application/json\r\nContent-Length: %d\r\n\r\n%s",
		c.address, c.first.user.Session, c.first.user.Account.AccountID, len(content), content)
	limit, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	for c.count(t, "changes") == 0 {
		if limit.Err() != nil {
			t.Fatal("the first request was not stored")
		}
		time.Sleep(5 * time.Millisecond)
	}
	if err := connection.Close(); err != nil {
		t.Fatal(err)
	}

	replies := make(chan reply, 4)
	for range cap(replies) {
		go func() { replies <- c.post(t, c.first, body) }()
	}
	for range cap(replies) {
		got := <-replies
		got.wantPlaces(t, 1, 2)
	}
	if changes, sends := c.count(t, "changes"), c.count(t, "sends"); changes != 2 || sends != 1 {
		t.Fatalf("there are %d changes and %d sends", changes, sends)
	}
	next, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, body, next).wantPlaces(t, 1, 2, 3)
}

func TestARefusedRequestStoresNothing(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	good, changes := c.newSend(t, c.first, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	part, short, tail := good, good, good
	part.Changes = good.Changes[:1]
	short.Hashes = good.Hashes[:33]
	tail.Changes = good.Changes[1:]
	tail.First, tail.Hashes = 2, good.Hashes[32:]
	tail.Signature = c.sendOf(c.first, changes[1]).Signature
	next, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{ID: changes[0].Header.Change})
	empty := *other.Phone
	noBox, _ := c.newSend(t, testPhone{Phone: &empty}, lockedtest.ChangeEdit{Box: []byte{}})
	ofOther, _ := c.newSend(t, other, lockedtest.ChangeEdit{})
	for _, test := range []struct {
		name   string
		phone  testPhone
		sends  []sendBody
		status int
		code   string
	}{
		{"no send", c.first, nil, 400, "body_not_correct"},
		{"no change", c.first, []sendBody{{First: 1, Hashes: good.Hashes, Signature: good.Signature}}, 400, "body_not_correct"},
		{"short hashes", c.first, []sendBody{short}, 400, "body_not_correct"},
		{"too many changes", c.first, slices.Repeat([]sendBody{good}, 51), 400, "body_not_correct"},
		{"a part of a send", c.first, []sendBody{part}, 422, "send_not_complete"},
		{"not the next number", c.first, []sendBody{tail}, 409, "number_wrong"},
		{"one id for two changes", c.first, []sendBody{good, next}, 409, "fork"},
		{"empty box", other, []sendBody{noBox}, 422, "box_damaged"},
		{"send of another phone", c.first, []sendBody{good, ofOther}, 422, "not_signed"},
	} {
		t.Run(test.name, func(t *testing.T) { c.post(t, test.phone, test.sends...).want(t, test.status, test.code) })
	}
	c.change(t, "UPDATE accounts SET email_proved_at = NULL")
	c.post(t, c.first, good).want(t, 403, "email_not_proved")
	c.change(t, "UPDATE accounts SET email_proved_at = 1")
	if changes, sends := c.count(t, "changes"), c.count(t, "sends"); changes != 0 || sends != 0 {
		t.Fatalf("there are %d changes and %d sends", changes, sends)
	}
	c.post(t, c.first, good).wantPlaces(t, 1, 2)
}

func TestThePhoneIsCheckedBeforeTheBody(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	stranger := c.signedIn(t, sari, sariPassword)
	large := map[string]string{"text": string(bytes.Repeat([]byte{'a'}, largeBody+1))}
	c.as(t, stranger, "POST", "/v1/copy/changes", large).want(t, 403, "phone_not_listed")
	c.as(t, stranger, "GET", "/v1/copy/changes", nil).want(t, 403, "phone_not_listed")
	c.as(t, stranger, "POST", "/v1/copy/repairs", placesBody{Places: []int64{1}}).want(t, 403, "phone_not_listed")
	c.as(t, c.first.user, "POST", "/v1/copy/changes", large).want(t, 413, "body_too_large")
	c.change(t, "DELETE FROM copies")
	c.as(t, c.first.user, "GET", "/v1/copy/changes", nil).want(t, 404, "copy_missing")
}

func TestSendsOfAPhoneAreRefusedDuringItsRemoval(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	removed := c.addWithCode(t)
	sent, _ := c.newSend(t, removed, lockedtest.ChangeEdit{})
	c.post(t, removed, sent).wantPlaces(t, 1)
	before := removed.Last
	late, _ := c.newSend(t, removed, lockedtest.ChangeEdit{})
	permission := c.newKeysPermission(t, c.first, removed.ID)
	c.post(t, removed, late).want(t, 409, "phone_held")
	c.post(t, removed, sent).wantPlaces(t, 1)
	own, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, own).wantPlaces(t, 2)
	step, _ := c.NewKeys(c.first.Phone, []locked.ID{removed.ID}, before, c.first.Last)
	c.changeList(t, c.first.user, stepBodyOf(t, step), permission).wantNumber(t, 3)
	c.post(t, removed, late).want(t, 401, "phone_removed")
}

func TestAStoppedRemovalLetsThePhoneSendAgain(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	late, _ := c.newSend(t, other, lockedtest.ChangeEdit{})
	c.newKeysPermission(t, c.first, other.ID)
	c.post(t, other, late).want(t, 409, "phone_held")
	c.clock.add(10 * time.Minute)
	c.post(t, other, late).wantPlaces(t, 1)
}

func TestAChangeWithAnOldKeyIsLockedAgain(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	other := c.addWithCode(t)
	sent, _ := c.newSend(t, other, lockedtest.ChangeEdit{})
	c.post(t, other, sent).wantPlaces(t, 1)
	before := other.Last
	late, changes := c.newSend(t, other, lockedtest.ChangeEdit{})
	step, code := c.NewKeys(c.first.Phone, nil, before)
	c.changeList(t, c.first.user, stepBodyOf(t, step), c.newKeysPermission(t, c.first, locked.ID{})).wantNumber(t, 3)
	c.Keep(t, step, code)
	c.post(t, other, sent, late).want(t, 409, "key_replaced")
	c.post(t, other, sent).wantPlaces(t, 1)
	other.Last = before
	again, _ := c.newSend(t, other, lockedtest.ChangeEdit{ID: changes[0].Header.Change})
	c.post(t, other, again).wantPlaces(t, 2)
}

func TestAGapAcceptsOnlyTheCorrectChange(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	var bodies []sendBody
	var changes []locked.Change
	var states []locked.Checkpoint
	for range 5 {
		states = append(states, c.first.Last)
		body, made := c.newSend(t, c.first, lockedtest.ChangeEdit{})
		bodies, changes = append(bodies, body), append(changes, made...)
	}
	c.post(t, c.first, bodies...).wantPlaces(t, 1, 2, 3, 4, 5)
	c.lose(t, c.first, 2)
	c.lose(t, c.first, 3)
	c.lose(t, c.first, 4)
	if own := c.page(t, c.first, "").Own; own.NextNumber != 6 || !slices.Equal(own.Missing, []gapBody{{First: 2, Last: 4}}) {
		t.Fatalf("got %+v", own)
	}
	newest := c.first.Last
	c.first.Last = states[3]
	wrong, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, wrong).want(t, 409, "fork")
	c.first.Last = states[1]
	different, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, bodies[2]).want(t, 409, "number_wrong")
	c.first.Last = newest
	c.post(t, c.first, bodies[3]).wantPlaces(t, 6)
	c.post(t, c.first, bodies[2]).wantPlaces(t, 7)
	c.post(t, c.first, different).want(t, 409, "fork")
	c.post(t, c.first, bodies...).wantPlaces(t, 1, 8, 7, 6, 5)
	if own := c.page(t, c.first, "").Own; own.NextNumber != 6 || len(own.Missing) != 0 {
		t.Fatalf("got %+v", own)
	}
	if got := c.count(t, "sends"); got != 5 {
		t.Fatalf("there are %d sends", got)
	}
}

func TestAGapBelowACheckpointWithAnOldKey(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	body, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	c.post(t, c.first, body).wantPlaces(t, 1, 2)
	c.remove(t, c.first)
	c.change(t, "DELETE FROM changes; UPDATE phones SET last_number = 0, last_hash = zeroblob(32)")
	if own := c.page(t, c.first, "").Own; own.NextNumber != 3 || !slices.Equal(own.Missing, []gapBody{{First: 1, Last: 2}}) {
		t.Fatalf("got %+v", own)
	}
	c.post(t, c.first, body).wantPlaces(t, 3, 4)
	next, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, next).wantPlaces(t, 5)
}

func TestAGapIsClosedWithANote(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	reader := c.addWithCode(t)
	first, changes := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	second, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	c.post(t, c.first, first, second).wantPlaces(t, 1, 2)
	c.lose(t, c.first, 1)
	withoutBox := first
	withoutBox.Changes = []changeBody{bodyOf(changes[0])}
	withoutBox.Changes[0].Box = nil
	present, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{})
	note, _ := c.newSend(t, c.first, lockedtest.ChangeEdit{Box: randomBytes(284)})
	c.post(t, c.first, withoutBox, present, note).wantPlaces(t, 3, 4, 5)
	page := c.page(t, reader, "?after=2")
	if len(page.Changes) != 3 || len(page.Changes[0].Box) != 0 || page.Changes[0].Box == nil || page.Changes[0].BoxHash != wireHash(changes[0].BoxHash) {
		t.Fatalf("got %+v", page.Changes)
	}
	if own := c.page(t, c.first, "").Own; own.NextNumber != 5 || len(own.Missing) != 0 || len(own.Repairs) != 0 {
		t.Fatalf("got %+v", own)
	}
}

func TestRepair(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	reader := c.addWithCode(t)
	body, changes := c.newSend(t, c.first, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	c.post(t, c.first, body).wantPlaces(t, 1, 2)
	c.change(t, "UPDATE changes SET box = x'01' WHERE place = 1")
	c.as(t, reader.user, "POST", "/v1/copy/repairs", placesBody{Places: []int64{1, 99}}).wantEmpty(t)
	c.as(t, reader.user, "POST", "/v1/copy/repairs", placesBody{}).want(t, 400, "body_not_correct")
	c.as(t, reader.user, "POST", "/v1/copy/repairs", placesBody{Places: make([]int64, 101)}).want(t, 400, "body_not_correct")
	if own := c.page(t, reader, "").Own; len(own.Repairs) != 0 {
		t.Fatalf("got %+v", own)
	}
	if own := c.page(t, c.first, "").Own; !slices.Equal(own.Repairs, []int64{1}) {
		t.Fatalf("got %+v", own)
	}
	part := body
	part.Changes = body.Changes[:1]
	c.post(t, c.first, part).wantPlaces(t, 3)
	c.post(t, c.first, part).wantPlaces(t, 3)
	page := c.page(t, reader, "?after=2")
	if len(page.Changes) != 1 || !bytes.Equal(page.Changes[0].Box, changes[0].Box) {
		t.Fatalf("got %+v", page.Changes)
	}
	if own := c.page(t, c.first, "").Own; len(own.Repairs) != 0 {
		t.Fatalf("got %+v", own)
	}
}

func TestAPermanentRemovalDeletesTheContent(t *testing.T) {
	c := startAPI(t).startCopy(t, sari, sariPassword)
	reader := c.addWithCode(t)
	body, changes := c.newSend(t, c.first, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{}, lockedtest.ChangeEdit{})
	c.post(t, c.first, body).wantPlaces(t, 1, 2, 3)
	c.as(t, reader.user, "POST", "/v1/copy/repairs", placesBody{Places: []int64{1}}).wantEmpty(t)
	removes := []locked.ID{changes[0].Header.Change, changes[1].Header.Change}
	for len(removes) < locked.MaxRemoves {
		removes = append(removes, locked.ID(randomBytes(16)))
	}
	removal, _ := c.newSend(t, reader, lockedtest.ChangeEdit{Removes: removes})
	c.post(t, reader, removal).wantPlaces(t, 4)
	c.as(t, reader.user, "POST", "/v1/copy/repairs", placesBody{Places: []int64{1, 2}}).wantEmpty(t)

	page := c.page(t, reader, "")
	if len(page.Changes) != 4 || len(page.Changes[0].Box) != 0 || len(page.Changes[1].Box) != 0 || !bytes.Equal(page.Changes[2].Box, changes[2].Box) {
		t.Fatal("the wrong boxes are empty")
	}
	if !bytes.Equal(page.Changes[0].Header, changes[0].Header.Raw) || page.Changes[0].BoxHash != wireHash(changes[0].BoxHash) || len(page.Sends) != 2 {
		t.Fatal("the header or the send is not there")
	}
	if own := c.page(t, c.first, "").Own; len(own.Repairs) != 0 {
		t.Fatalf("got %+v", own)
	}
	c.post(t, c.first, body).wantPlaces(t, 1, 2, 3)
	c.lose(t, c.first, 1)
	c.post(t, c.first, body).wantPlaces(t, 5, 2, 3)
	if page := c.page(t, reader, "?after=4"); len(page.Changes) != 1 || len(page.Changes[0].Box) != 0 {
		t.Fatal("the removed content came back")
	}

	header := bodyOf(changes[2]).Header
	long := append(slices.Clone(header[:178]), 0x10, 0x01)
	long = append(long, make([]byte, 16*(locked.MaxRemoves+1))...)
	c.post(t, c.first, sendBody{First: 4, Hashes: randomBytes(32), Signature: randomBytes(64), Changes: []changeBody{{Header: long}}}).want(t, 422, "header_bad")
}

func readChange(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	body, _ := ofSari.newSend(t, ofSari.first, lockedtest.ChangeEdit{})
	ofSari.post(t, ofSari.first, body).wantPlaces(t, 1)
	got := read[pageBody](t, w.asBudiForSari(t, "GET", "/v1/copy/changes"))
	if len(got.Changes) != 0 || got.LastPlace != 0 || ofBudi.page(t, ofBudi.first, "").LastPlace != 0 {
		t.Fatalf("got %+v", got)
	}
}

func changeChange(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	body, changes := ofSari.newSend(t, ofSari.first, lockedtest.ChangeEdit{})
	ofSari.post(t, ofSari.first, body).wantPlaces(t, 1)
	ofBudi.post(t, ofBudi.first, body).want(t, 422, "wrong_copy")
	same, _ := ofBudi.newSend(t, ofBudi.first, lockedtest.ChangeEdit{ID: changes[0].Header.Change})
	ofBudi.post(t, ofBudi.first, same).wantPlaces(t, 1)
	w.as(t, w.budi, "POST", "/v1/copy/repairs", placesBody{Places: []int64{1}}).wantEmpty(t)
	page := ofSari.page(t, ofSari.first, "")
	if len(page.Changes) != 1 || !bytes.Equal(page.Changes[0].Box, changes[0].Box) || len(page.Own.Repairs) != 0 {
		t.Fatalf("got %+v", page)
	}
}

func deleteChange(t *testing.T, w *twoAccounts) {
	ofSari, ofBudi := w.startCopies(t)
	body, changes := ofSari.newSend(t, ofSari.first, lockedtest.ChangeEdit{})
	ofSari.post(t, ofSari.first, body).wantPlaces(t, 1)
	removal, _ := ofBudi.newSend(t, ofBudi.first, lockedtest.ChangeEdit{Removes: []locked.ID{changes[0].Header.Change}})
	ofBudi.post(t, ofBudi.first, removal).wantPlaces(t, 1)
	w.testAPI.deleteAccount(t, w.budi, w.permission(t, w.budi, account.DeleteAccount, budiPassword)).wantEmpty(t)
	if page := ofSari.page(t, ofSari.first, ""); len(page.Changes) != 1 || !bytes.Equal(page.Changes[0].Box, changes[0].Box) {
		t.Fatalf("got %+v", page)
	}
}
