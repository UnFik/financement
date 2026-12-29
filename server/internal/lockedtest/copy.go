package lockedtest

import (
	"crypto/ed25519"
	"crypto/rand"
	"crypto/sha256"
	"encoding/binary"
	"slices"
	"testing"

	"financement/server/internal/locked"
)

type Phone struct {
	locked.Phone
	secret ed25519.PrivateKey
	Last   locked.Checkpoint
}

type Code struct {
	SignKey locked.Hash
	BoxKey  locked.Hash
	secret  ed25519.PrivateKey
}

type Copy struct {
	*locked.History
	Steps []locked.Step
	code  Code
}

func randomID() locked.ID {
	var id locked.ID
	rand.Read(id[:])
	return id
}

func randomHash() locked.Hash {
	var hash locked.Hash
	rand.Read(hash[:])
	return hash
}

func newSignKey() (locked.Hash, ed25519.PrivateKey) {
	public, secret, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		panic(err)
	}
	return locked.Hash(public), secret
}

func NewPhone() *Phone {
	public, secret := newSignKey()
	id := randomID()
	return &Phone{
		Phone: locked.Phone{ID: id, SignKey: public, BoxKey: randomHash()}, secret: secret, Last: locked.Checkpoint{Phone: id},
	}
}

func newCode() Code {
	public, secret := newSignKey()
	return Code{SignKey: public, BoxKey: randomHash(), secret: secret}
}

func StartCopy(t testing.TB, account locked.ID, phone *Phone) *Copy {
	t.Helper()
	c := &Copy{History: locked.NewHistory(account, randomID())}
	step, code := c.sign(locked.Entry{Kind: locked.Start, Key: 1, KeyCheck: randomHash(), Phones: []locked.Phone{phone.Phone}}, phone, newCode())
	c.Keep(t, step, code)
	return c
}

func (c *Copy) Keep(t testing.TB, step locked.Step, code Code) {
	t.Helper()
	if _, err := c.Add(step); err != nil {
		t.Fatal(err)
	}
	c.Steps, c.code = append(c.Steps, step), code
}

func (c *Copy) AddPhone(signer *Phone, added *Phone, last ...locked.Checkpoint) (locked.Step, Code) {
	next := c.next(locked.Add, last)
	next.Phones = append(slices.Clone(next.Phones), added.Phone)
	return c.sign(next, signer, c.code)
}

func (c *Copy) NewKeys(signer *Phone, removed []locked.ID, last ...locked.Checkpoint) (locked.Step, Code) {
	next := c.next(locked.NewKeys, last)
	next.Phones = without(next.Phones, removed...)
	next.Key++
	next.KeyCheck = randomHash()
	return c.sign(next, signer, newCode())
}

func (c *Copy) Leave(signer *Phone, last ...locked.Checkpoint) (locked.Step, Code) {
	next := c.next(locked.Leave, last)
	next.Phones = without(next.Phones, signer.ID)
	return c.sign(next, signer, c.code)
}

func without(phones []locked.Phone, removed ...locked.ID) []locked.Phone {
	return slices.DeleteFunc(slices.Clone(phones), func(phone locked.Phone) bool { return slices.Contains(removed, phone.ID) })
}

func (c *Copy) next(kind locked.Kind, last []locked.Checkpoint) locked.Entry {
	before := c.Newest()
	next := locked.Entry{Kind: kind, Key: before.Key, KeyCheck: before.KeyCheck, Phones: before.Phones}
	for _, phone := range before.Phones {
		checkpoint := c.Highest(phone.ID)
		for _, item := range last {
			if item.Phone == phone.ID {
				checkpoint = item
			}
		}
		next.Checkpoints = append(next.Checkpoints, checkpoint)
	}
	return next
}

func (c *Copy) sign(entry locked.Entry, signer *Phone, code Code) (locked.Step, Code) {
	before, secret := c.Newest(), c.code.secret
	if signer != nil {
		entry.Signer, secret = signer.ID, signer.secret
	}
	entry.Account, entry.Copy, entry.Number, entry.Previous = c.Account(), c.ID(), before.Number+1, before.Hash
	entry.CodeSignKey, entry.CodeBoxKey = code.SignKey, code.BoxKey
	raw := encodeEntry(entry)
	step := locked.Step{Entry: raw, Signature: sign(secret, "list", raw)}
	if entry.Kind == locked.Start || entry.Kind == locked.NewKeys {
		step.CodeSignature = sign(code.secret, "code", raw)
	}
	return step, code
}

func sign(secret ed25519.PrivateKey, label string, parts ...[]byte) []byte {
	message := []byte("financement/v1/" + label + "\x00")
	for _, part := range parts {
		message = append(message, part...)
	}
	return ed25519.Sign(secret, message)
}

func encodeEntry(entry locked.Entry) []byte {
	raw := binary.BigEndian.AppendUint16([]byte("FNCL"), 1)
	raw = append(raw, byte(entry.Kind))
	raw = append(raw, entry.Account[:]...)
	raw = append(raw, entry.Copy[:]...)
	raw = binary.BigEndian.AppendUint32(raw, entry.Number)
	raw = append(raw, entry.Previous[:]...)
	raw = append(raw, entry.Signer[:]...)
	raw = binary.BigEndian.AppendUint32(raw, entry.Key)
	raw = append(raw, entry.KeyCheck[:]...)
	raw = append(raw, entry.CodeSignKey[:]...)
	raw = append(raw, entry.CodeBoxKey[:]...)
	raw = append(raw, byte(len(entry.Phones)))
	for _, phone := range entry.Phones {
		raw = append(raw, phone.ID[:]...)
		raw = append(raw, phone.SignKey[:]...)
		raw = append(raw, phone.BoxKey[:]...)
	}
	raw = append(raw, byte(len(entry.Checkpoints)))
	for _, checkpoint := range entry.Checkpoints {
		raw = append(raw, checkpoint.Phone[:]...)
		raw = binary.BigEndian.AppendUint32(raw, checkpoint.Number)
		raw = append(raw, checkpoint.Hash[:]...)
	}
	return raw
}

func (p *Phone) SignSession(c *Copy, token []byte) []byte {
	account, id, hash := c.Account(), c.ID(), sha256.Sum256(token)
	return sign(p.secret, "session", account[:], id[:], p.ID[:], hash[:])
}

type ChangeEdit struct {
	ID      locked.ID
	Box     []byte
	Removes []locked.ID
	List    uint32
}

func (p *Phone) Change(t testing.TB, c *Copy, edit ChangeEdit) locked.Change {
	t.Helper()
	if edit.ID == (locked.ID{}) {
		edit.ID = randomID()
	}
	if edit.Box == nil {
		edit.Box = make([]byte, 2076)
		rand.Read(edit.Box)
	}
	entry := c.Newest()
	if edit.List > 0 {
		entry, _ = c.Entry(edit.List)
	}
	account, id, item := c.Account(), c.ID(), randomHash()
	raw := binary.BigEndian.AppendUint16([]byte("FNCH"), 1)
	raw = append(raw, account[:]...)
	raw = append(raw, id[:]...)
	raw = append(raw, edit.ID[:]...)
	raw = append(raw, item[:]...)
	raw = append(raw, p.ID[:]...)
	raw = binary.BigEndian.AppendUint32(raw, p.Last.Number+1)
	raw = append(raw, p.Last.Hash[:]...)
	raw = binary.BigEndian.AppendUint32(raw, entry.Key)
	raw = binary.BigEndian.AppendUint32(raw, entry.Number)
	raw = append(raw, entry.Hash[:]...)
	raw = binary.BigEndian.AppendUint16(raw, uint16(len(edit.Removes)))
	for _, removed := range edit.Removes {
		raw = append(raw, removed[:]...)
	}
	change, err := locked.ParseChange(raw, edit.Box, sha256.Sum256(edit.Box))
	if err != nil {
		t.Fatal(err)
	}
	p.Last.Number, p.Last.Hash = change.Header.Number, change.Hash
	return change
}

func (p *Phone) Send(c *Copy, changes ...locked.Change) locked.Send {
	send := locked.Send{Phone: p.ID, First: changes[0].Header.Number}
	account, id := c.Account(), c.ID()
	counts := binary.BigEndian.AppendUint32(nil, send.First)
	counts = binary.BigEndian.AppendUint16(counts, uint16(len(changes)))
	parts := [][]byte{account[:], id[:], p.ID[:], counts}
	for _, change := range changes {
		send.Hashes = append(send.Hashes, change.Hash)
		parts = append(parts, change.Hash[:])
	}
	send.Signature = sign(p.secret, "send", parts...)
	return send
}
