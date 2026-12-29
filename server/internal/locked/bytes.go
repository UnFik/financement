package locked

import (
	"crypto/sha256"
	"encoding/binary"
)

const (
	KeyBoxSize    = 92
	OldKeyBoxSize = 60
	ApprovalSize  = 32
	SignatureSize = 64
)

const (
	labelSend    = "send"
	labelList    = "list"
	labelCode    = "code"
	labelSession = "session"
)

type ID [16]byte

type Hash [32]byte

func label(name string) []byte {
	return []byte("financement/v1/" + name + "\x00")
}

func hashOf(parts ...[]byte) Hash {
	digest := sha256.New()
	for _, part := range parts {
		digest.Write(part)
	}
	return Hash(digest.Sum(nil))
}

type reader struct {
	rest []byte
}

func (r *reader) take(size int) []byte {
	part := r.rest[:size]
	r.rest = r.rest[size:]
	return part
}

func (r *reader) id() ID {
	return ID(r.take(len(ID{})))
}

func (r *reader) hash() Hash {
	return Hash(r.take(len(Hash{})))
}

func (r *reader) byte() byte {
	return r.take(1)[0]
}

func (r *reader) uint16() uint16 {
	return binary.BigEndian.Uint16(r.take(2))
}

func (r *reader) uint32() uint32 {
	return binary.BigEndian.Uint32(r.take(4))
}
