package locked

import (
	"bytes"
	"encoding/binary"
	"math"
)

const (
	headerFixed = 180
	idSize      = len(ID{})
	MaxRemoves  = 4096
)

var headerMagic = []byte("FNCH")

type Header struct {
	Raw        []byte
	Format     uint16
	Account    ID
	Copy       ID
	Change     ID
	Item       Hash
	Phone      ID
	Number     uint32
	Previous   Hash
	Key        uint32
	ListNumber uint32
	ListHash   Hash
	Removes    []ID
}

type Change struct {
	Header  Header
	Box     []byte
	BoxHash Hash
	Hash    Hash
}

type Send struct {
	Phone     ID
	First     uint32
	Hashes    []Hash
	Signature []byte
}

func ParseHeader(raw []byte) (Header, error) {
	if len(raw) < headerFixed || !bytes.HasPrefix(raw, headerMagic) {
		return Header{}, HeaderBad
	}
	r := reader{rest: raw[len(headerMagic):]}
	header := Header{
		Raw: raw, Format: r.uint16(), Account: r.id(), Copy: r.id(), Change: r.id(), Item: r.hash(), Phone: r.id(), Number: r.uint32(),
		Previous: r.hash(), Key: r.uint32(), ListNumber: r.uint32(), ListHash: r.hash(),
	}
	removes := int(r.uint16())
	if removes > MaxRemoves || len(r.rest) < removes*idSize {
		return Header{}, HeaderBad
	}
	if header.Format == 0 || header.Number == 0 || header.Key == 0 || header.ListNumber == 0 {
		return Header{}, HeaderBad
	}
	if header.Format == 1 && len(r.rest) != removes*idSize {
		return Header{}, HeaderBad
	}
	for range removes {
		header.Removes = append(header.Removes, r.id())
	}
	return header, nil
}

func ParseChange(header, box []byte, boxHash Hash) (Change, error) {
	parsed, err := ParseHeader(header)
	if err != nil {
		return Change{}, err
	}
	return Change{Header: parsed, Box: box, BoxHash: boxHash, Hash: hashOf(header, boxHash[:])}, nil
}

func (h *History) CheckChange(send Send, change Change) error {
	header := change.Header
	if header.Account != h.account || header.Copy != h.copy {
		return WrongCopy
	}
	if len(change.Box) > 0 && hashOf(change.Box) != change.BoxHash {
		return BoxDamaged
	}
	entry, found := h.Entry(header.ListNumber)
	if !found {
		return ListMissing
	}
	if entry.Hash != header.ListHash {
		return ListFork
	}
	phone, found := entry.Phone(header.Phone)
	if !found {
		return PhoneUnknown
	}
	if header.Key != entry.Key {
		return KeyWrong
	}
	if send.Phone != header.Phone || !send.has(header.Number, change.Hash) {
		return NotSigned
	}
	if !h.signed(phone.SignKey, send) {
		return SignatureBad
	}
	return nil
}

func (h *History) CheckOpen(header Header) error {
	for _, entry := range h.entries[header.ListNumber:] {
		_, listed := entry.Phone(header.Phone)
		if listed && entry.Key == header.Key {
			continue
		}
		if checkpoint, _ := entry.Checkpoint(header.Phone); header.Number > checkpoint.Number {
			return AfterClose
		}
		return nil
	}
	return nil
}

func (s Send) has(number uint32, hash Hash) bool {
	position := int64(number) - int64(s.First)
	return position >= 0 && position < int64(len(s.Hashes)) && s.Hashes[position] == hash
}

func (h *History) signed(key Hash, send Send) bool {
	if len(send.Hashes) > math.MaxUint16 {
		return false
	}
	counts := binary.BigEndian.AppendUint32(nil, send.First)
	counts = binary.BigEndian.AppendUint16(counts, uint16(len(send.Hashes)))
	return verify(key, labelSend, send.Signature, h.account[:], h.copy[:], send.Phone[:], counts, joined(send.Hashes))
}

func joined(hashes []Hash) []byte {
	all := make([]byte, 0, len(hashes)*len(Hash{}))
	for _, hash := range hashes {
		all = append(all, hash[:]...)
	}
	return all
}
