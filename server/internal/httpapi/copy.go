package httpapi

import (
	"encoding/base64"
	"net/http"

	"financement/server/internal/copies"
	"financement/server/internal/locked"
)

const (
	dataCopy   dataType = "copy and keys"
	dataPhone  dataType = "phone of a session"
	dataJoin   dataType = "join"
	dataChange dataType = "changes"
)

const largeBody = 2 << 20

type wireID locked.ID

func (w *wireID) UnmarshalText(text []byte) error {
	return decodeExact(base64.RawURLEncoding, w[:], text)
}

func (w wireID) MarshalText() ([]byte, error) {
	return base64.RawURLEncoding.AppendEncode(nil, w[:]), nil
}

type wireHash locked.Hash

func (w *wireHash) UnmarshalText(text []byte) error {
	return decodeExact(base64.StdEncoding, w[:], text)
}

func (w wireHash) MarshalText() ([]byte, error) {
	return base64.StdEncoding.AppendEncode(nil, w[:]), nil
}

func decodeExact(encoding *base64.Encoding, target, text []byte) error {
	decoded, err := encoding.AppendDecode(nil, text)
	if err != nil {
		return err
	}
	if len(decoded) != len(target) {
		return errBodyNotCorrect
	}
	copy(target, decoded)
	return nil
}

type entryBody struct {
	Entry         []byte `json:"entry"`
	Signature     []byte `json:"signature"`
	CodeSignature []byte `json:"code_signature"`
}

type keyBoxBody struct {
	PhoneID wireID `json:"phone_id"`
	Box     []byte `json:"box"`
}

type oldKeyBody struct {
	OldNumber uint32 `json:"old_number"`
	NewNumber uint32 `json:"new_number"`
	Box       []byte `json:"box"`
}

type stepBody struct {
	Entries    []entryBody  `json:"entries"`
	KeyBoxes   []keyBoxBody `json:"key_boxes"`
	CodeKeyBox []byte       `json:"code_key_box"`
	OldKeys    []oldKeyBody `json:"old_keys"`
	JoinID     wireID       `json:"join_id"`
	Approval   []byte       `json:"approval"`
	PhoneID    wireID       `json:"phone_id"`
	Signature  []byte       `json:"phone_signature"`
}

type listPlaceBody struct {
	Number int64    `json:"number"`
	Hash   wireHash `json:"hash"`
}

type listNumberBody struct {
	ListNumber uint32 `json:"list_number"`
}

type keysBody struct {
	CopyID     wireID         `json:"copy_id"`
	List       []entryBody    `json:"list"`
	KeyBox     []byte         `json:"key_box"`
	CodeKeyBox []byte         `json:"code_key_box"`
	OldKeys    []oldKeyBody   `json:"old_keys"`
	NewerList  *listPlaceBody `json:"newer_list"`
}

type connectBody struct {
	PhoneID   wireID `json:"phone_id"`
	Signature []byte `json:"signature"`
}

type joinBody struct {
	JoinID  wireID   `json:"join_id"`
	PhoneID wireID   `json:"phone_id"`
	SignKey wireHash `json:"sign_key"`
	BoxKey  wireHash `json:"box_key"`
}

type joinTimeBody struct {
	ExpiresAt int64 `json:"expires_at"`
}

type joinStateBody struct {
	State      string `json:"state"`
	ExpiresAt  int64  `json:"expires_at"`
	ListNumber int64  `json:"list_number"`
	Approval   []byte `json:"approval"`
}

type copyRoutes struct {
	service *copies.Service
}

func (r copyRoutes) table() []route {
	return []route{
		{pattern: "POST /v1/copy", data: dataCopy, session: true, handle: r.start},
		{pattern: "DELETE /v1/copy", data: dataCopy, session: true, handle: r.delete},
		{pattern: "GET /v1/copy/keys", data: dataCopy, session: true, handle: r.keys},
		{pattern: "POST /v1/copy/keys", data: dataCopy, session: true, size: largeBody, handle: r.changeList},
		{pattern: "PUT /v1/sessions/current/phone", data: dataPhone, session: true, handle: r.connect},
		{pattern: "POST /v1/copy/joins", data: dataJoin, session: true, handle: r.addJoin},
		{pattern: "GET /v1/copy/joins/{join_id}", data: dataJoin, session: true, handle: r.join},
		{pattern: "POST /v1/copy/changes", data: dataChange, session: true, check: r.service.CheckPhone, size: largeBody, handle: r.sendChanges},
		{pattern: "GET /v1/copy/changes", data: dataChange, session: true, check: r.service.CheckPhone, handle: r.changes},
		{pattern: "POST /v1/copy/repairs", data: dataChange, session: true, check: r.service.CheckPhone, handle: r.askRepairs},
	}
}

func (r copyRoutes) start(c *call) (answer, error) {
	step, err := stepOf(c)
	if err != nil {
		return answer{}, err
	}
	number, err := r.service.Start(c.request.Context(), c.session, step)
	return answer{status: http.StatusCreated, body: listNumberBody{ListNumber: number}}, err
}

func (r copyRoutes) delete(c *call) (answer, error) {
	return answer{status: http.StatusNoContent}, r.service.Delete(c.request.Context(), c.session, c.request.Header.Get(permissionHeader))
}

func (r copyRoutes) changeList(c *call) (answer, error) {
	step, err := stepOf(c)
	if err != nil {
		return answer{}, err
	}
	number, err := r.service.ChangeList(c.request.Context(), c.session, step)
	return answer{status: http.StatusCreated, body: listNumberBody{ListNumber: number}}, err
}

func stepOf(c *call) (copies.Step, error) {
	input, err := decode[stepBody](c)
	if err != nil {
		return copies.Step{}, err
	}
	step := copies.Step{
		KeyBoxes: map[locked.ID][]byte{}, Join: locked.ID(input.JoinID), Approval: input.Approval, Permission: c.request.Header.Get(permissionHeader),
		Phone: locked.ID(input.PhoneID), Signature: input.Signature,
	}
	for _, entry := range input.Entries {
		step.Entries = append(step.Entries, locked.Step{Entry: entry.Entry, Signature: entry.Signature, CodeSignature: entry.CodeSignature})
	}
	for _, box := range input.KeyBoxes {
		phone := locked.ID(box.PhoneID)
		if _, twice := step.KeyBoxes[phone]; twice || phone == locked.RecoveryKey {
			return copies.Step{}, copies.ErrKeyBoxes
		}
		step.KeyBoxes[phone] = box.Box
	}
	if input.CodeKeyBox != nil {
		step.KeyBoxes[locked.RecoveryKey] = input.CodeKeyBox
	}
	for _, old := range input.OldKeys {
		step.OldKeys = append(step.OldKeys, copies.OldKey(old))
	}
	return step, nil
}

func (r copyRoutes) keys(c *call) (answer, error) {
	keys, err := r.service.Keys(c.request.Context(), c.session)
	if err != nil {
		return answer{}, err
	}
	body := keysBody{CopyID: wireID(keys.Copy), List: make([]entryBody, len(keys.List)), OldKeys: make([]oldKeyBody, len(keys.OldKeys))}
	for index, step := range keys.List {
		body.List[index] = entryBody{Entry: step.Entry, Signature: step.Signature, CodeSignature: step.CodeSignature}
	}
	for index, old := range keys.OldKeys {
		body.OldKeys[index] = oldKeyBody(old)
	}
	if keys.Newer != nil {
		body.NewerList = &listPlaceBody{Number: keys.Newer.Number, Hash: wireHash(keys.Newer.Hash)}
	}
	if keys.Phone {
		body.KeyBox = keys.KeyBox
	} else {
		body.CodeKeyBox = keys.KeyBox
	}
	return answer{status: http.StatusOK, body: body}, nil
}

func (r copyRoutes) connect(c *call) (answer, error) {
	input, err := decode[connectBody](c)
	if err != nil {
		return answer{}, err
	}
	return answer{status: http.StatusNoContent}, r.service.Connect(c.request.Context(), c.session, locked.ID(input.PhoneID), input.Signature)
}

func (r copyRoutes) addJoin(c *call) (answer, error) {
	input, err := decode[joinBody](c)
	if err != nil {
		return answer{}, err
	}
	phone := locked.Phone{ID: locked.ID(input.PhoneID), SignKey: locked.Hash(input.SignKey), BoxKey: locked.Hash(input.BoxKey)}
	join, err := r.service.AddJoin(c.request.Context(), c.session, locked.ID(input.JoinID), phone)
	return answer{status: http.StatusCreated, body: joinTimeBody{ExpiresAt: join.Expires.UnixMilli()}}, err
}

func (r copyRoutes) join(c *call) (answer, error) {
	var id wireID
	if err := id.UnmarshalText([]byte(c.request.PathValue("join_id"))); err != nil {
		return answer{}, copies.ErrJoinNotValid
	}
	join, err := r.service.Join(c.request.Context(), c.session, locked.ID(id))
	if err != nil {
		return answer{}, err
	}
	body := joinStateBody{State: "waiting", ExpiresAt: join.Expires.UnixMilli()}
	if join.Accepted {
		body.State, body.ListNumber, body.Approval = "accepted", join.ListNumber, join.Approval
	}
	return answer{status: http.StatusOK, body: body}, nil
}
