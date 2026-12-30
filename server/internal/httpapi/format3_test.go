package httpapi

import (
	"bytes"
	"fmt"
	"net/http"
	"testing"

	"financement/server/internal/lockedtest"
)

func TestExamplesOfFormat3ThroughTheServer(t *testing.T) {
	examples := lockedtest.LoadFormat3(t)
	api := startAPI(t)
	user := api.exampleAccount(t, examples.Examples, 1)
	for _, item := range examples.Cases {
		t.Run(item.Name, func(t *testing.T) {
			api.change(t, "DELETE FROM changes; DELETE FROM sends; UPDATE copies SET last_place = 0; UPDATE phones SET last_number = 0, last_hash = zeroblob(32)")
			example := examples.Sends[item.Send]
			api.change(t, fmt.Sprintf("UPDATE sessions SET phone_id = x'%x'", []byte(example.Phone)))
			sent := sendBody{First: example.First, Signature: example.Signature}
			var places []int64
			for index, name := range example.Changes {
				one := examples.Changes[name]
				sent.Hashes = append(sent.Hashes, example.Hashes[index]...)
				sent.Changes = append(sent.Changes, changeBody{Header: one.Header, Box: examples.Box(example, name), BoxHash: wireHash(one.BoxHash)})
				places = append(places, int64(index+1))
			}
			api.as(t, user, "POST", "/v1/copy/changes", sendsBody{Sends: []sendBody{sent}}).wantPlaces(t, places...)
			api.as(t, user, "POST", "/v1/copy/changes", sendsBody{Sends: []sendBody{sent}}).wantPlaces(t, places...)

			got := api.as(t, user, "GET", "/v1/copy/changes", nil)
			if got.status != http.StatusOK {
				t.Fatalf("got %d and %s", got.status, got.text)
			}
			page := read[pageBody](t, got)
			if len(page.Changes) != len(sent.Changes) || len(page.Sends) != 1 {
				t.Fatalf("got %d changes in %d sends", len(page.Changes), len(page.Sends))
			}
			if !bytes.Equal(page.Sends[0].Hashes, sent.Hashes) || !bytes.Equal(page.Sends[0].Signature, sent.Signature) {
				t.Error("the send changed")
			}
			for index, change := range page.Changes {
				want := sent.Changes[index]
				if change.Place != places[index] || !bytes.Equal(change.Header, want.Header) || !bytes.Equal(change.Box, want.Box) || change.BoxHash != want.BoxHash {
					t.Errorf("change %d changed", index)
				}
			}
		})
	}
}
