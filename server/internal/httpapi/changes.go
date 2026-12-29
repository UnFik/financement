package httpapi

import (
	"net/http"
	"strconv"

	"financement/server/internal/copies"
	"financement/server/internal/locked"
)

type changeBody struct {
	Header  []byte   `json:"header"`
	Box     []byte   `json:"box"`
	BoxHash wireHash `json:"box_hash"`
}

type sendBody struct {
	First     uint32       `json:"first"`
	Hashes    []byte       `json:"hashes"`
	Signature []byte       `json:"signature"`
	Changes   []changeBody `json:"changes"`
}

type sendsBody struct {
	Sends []sendBody `json:"sends"`
}

type placesBody struct {
	Places []int64 `json:"places"`
}

type pageSendBody struct {
	PhoneID   wireID `json:"phone_id"`
	First     int64  `json:"first"`
	Hashes    []byte `json:"hashes"`
	Signature []byte `json:"signature"`
}

type pageChangeBody struct {
	Place int64 `json:"place"`
	Send  int   `json:"send"`
	changeBody
}

type gapBody struct {
	First int64 `json:"first"`
	Last  int64 `json:"last"`
}

type ownBody struct {
	NextNumber int64     `json:"next_number"`
	Missing    []gapBody `json:"missing"`
	Repairs    []int64   `json:"repairs"`
}

type pageBody struct {
	Generation wireID           `json:"generation"`
	ListNumber int64            `json:"list_number"`
	LastPlace  int64            `json:"last_place"`
	More       bool             `json:"more"`
	Sends      []pageSendBody   `json:"sends"`
	Changes    []pageChangeBody `json:"changes"`
	Own        ownBody          `json:"own"`
}

func (r copyRoutes) sendChanges(c *call) (answer, error) {
	input, err := decode[sendsBody](c)
	if err != nil {
		return answer{}, err
	}
	sends := make([]copies.Send, len(input.Sends))
	for index, send := range input.Sends {
		sends[index] = copies.Send{First: send.First, Hashes: send.Hashes, Signature: send.Signature}
		for _, change := range send.Changes {
			sends[index].Changes = append(sends[index].Changes, copies.SentChange{Header: change.Header, Box: change.Box, BoxHash: locked.Hash(change.BoxHash)})
		}
	}
	places, err := r.service.Send(c.request.Context(), c.session, sends)
	return answer{status: http.StatusOK, body: placesBody{Places: places}}, err
}

func (r copyRoutes) changes(c *call) (answer, error) {
	after, err := numberOf(c, "after", 0)
	if err != nil {
		return answer{}, err
	}
	limit, err := numberOf(c, "limit", copies.MaxChanges)
	if err != nil {
		return answer{}, err
	}
	page, err := r.service.Changes(c.request.Context(), c.session, after, limit)
	if err != nil {
		return answer{}, err
	}
	body := pageBody{
		Generation: wireID(page.Generation), ListNumber: page.ListNumber, LastPlace: page.LastPlace, More: page.More,
		Sends: make([]pageSendBody, len(page.Sends)), Changes: make([]pageChangeBody, len(page.Changes)),
		Own: ownBody{NextNumber: page.Own.NextNumber, Missing: make([]gapBody, len(page.Own.Missing)), Repairs: append([]int64{}, page.Own.Repairs...)},
	}
	for index, send := range page.Sends {
		body.Sends[index] = pageSendBody{PhoneID: wireID(send.PhoneID), First: send.FirstNumber, Hashes: send.Hashes, Signature: send.Signature}
	}
	for index, change := range page.Changes {
		body.Changes[index] = pageChangeBody{
			Place: change.Place, Send: change.Send,
			changeBody: changeBody{Header: change.Header, Box: append([]byte{}, change.Box...), BoxHash: wireHash(change.BoxHash)},
		}
	}
	for index, gap := range page.Own.Missing {
		body.Own.Missing[index] = gapBody(gap)
	}
	return answer{status: http.StatusOK, body: body}, nil
}

func numberOf(c *call, name string, missing int64) (int64, error) {
	text := c.request.URL.Query().Get(name)
	if text == "" {
		return missing, nil
	}
	number, err := strconv.ParseInt(text, 10, 64)
	if err != nil {
		return 0, errBodyNotCorrect
	}
	return number, nil
}

func (r copyRoutes) askRepairs(c *call) (answer, error) {
	input, err := decode[placesBody](c)
	if err != nil {
		return answer{}, err
	}
	return answer{status: http.StatusNoContent}, r.service.AskRepairs(c.request.Context(), c.session, input.Places)
}
