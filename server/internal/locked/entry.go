package locked

import "bytes"

type Kind byte

const (
	Start   Kind = 1
	Add     Kind = 2
	NewKeys Kind = 3
	Leave   Kind = 4
)

const (
	MaxPhones      = 20
	entryFixed     = 192
	phoneSize      = 80
	checkpointSize = 52
)

var (
	entryMagic  = []byte("FNCL")
	RecoveryKey = ID{}
)

type Phone struct {
	ID      ID
	SignKey Hash
	BoxKey  Hash
}

type Checkpoint struct {
	Phone  ID
	Number uint32
	Hash   Hash
}

type Entry struct {
	Raw         []byte
	Hash        Hash
	Kind        Kind
	Account     ID
	Copy        ID
	Number      uint32
	Previous    Hash
	Signer      ID
	Key         uint32
	KeyCheck    Hash
	CodeSignKey Hash
	CodeBoxKey  Hash
	Phones      []Phone
	Checkpoints []Checkpoint
}

func ParseEntry(raw []byte) (Entry, error) {
	if len(raw) < entryFixed+1 || !bytes.HasPrefix(raw, entryMagic) {
		return Entry{}, EntryBad
	}
	r := reader{rest: raw[len(entryMagic):]}
	if r.uint16() != 1 {
		return Entry{}, EntryBad
	}
	entry := Entry{
		Raw: raw, Hash: hashOf(raw), Kind: Kind(r.byte()), Account: r.id(), Copy: r.id(), Number: r.uint32(), Previous: r.hash(),
		Signer: r.id(), Key: r.uint32(), KeyCheck: r.hash(), CodeSignKey: r.hash(), CodeBoxKey: r.hash(),
	}
	phones := int(r.byte())
	if phones > MaxPhones || len(r.rest) < phones*phoneSize+1 {
		return Entry{}, EntryBad
	}
	for range phones {
		entry.Phones = append(entry.Phones, Phone{ID: r.id(), SignKey: r.hash(), BoxKey: r.hash()})
	}
	checkpoints := int(r.byte())
	if len(r.rest) != checkpoints*checkpointSize {
		return Entry{}, EntryBad
	}
	for range checkpoints {
		entry.Checkpoints = append(entry.Checkpoints, Checkpoint{Phone: r.id(), Number: r.uint32(), Hash: r.hash()})
	}
	return entry, nil
}

func (e Entry) Phone(id ID) (Phone, bool) {
	for _, phone := range e.Phones {
		if phone.ID == id {
			return phone, true
		}
	}
	return Phone{}, false
}

func (e Entry) Checkpoint(phone ID) (Checkpoint, bool) {
	for _, checkpoint := range e.Checkpoints {
		if checkpoint.Phone == phone {
			return checkpoint, true
		}
	}
	return Checkpoint{}, false
}
