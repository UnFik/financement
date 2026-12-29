package locked

import (
	"crypto/ed25519"
	"slices"
)

type Step struct {
	Entry         []byte
	Signature     []byte
	CodeSignature []byte
}

type History struct {
	account     ID
	copy        ID
	entries     []Entry
	checkpoints map[ID]Checkpoint
	usedIDs     map[ID]bool
	usedKeys    map[Hash]bool
}

func NewHistory(account, copy ID) *History {
	return &History{
		account: account, copy: copy, checkpoints: map[ID]Checkpoint{}, usedIDs: map[ID]bool{RecoveryKey: true}, usedKeys: map[Hash]bool{},
	}
}

func LoadHistory(account, copy ID, entries [][]byte) (*History, error) {
	history := NewHistory(account, copy)
	for _, raw := range entries {
		entry, err := ParseEntry(raw)
		if err != nil {
			return nil, err
		}
		history.keep(entry)
	}
	return history, nil
}

func (h *History) Account() ID {
	return h.account
}

func (h *History) ID() ID {
	return h.copy
}

func (h *History) Newest() Entry {
	if len(h.entries) == 0 {
		return Entry{}
	}
	return h.entries[len(h.entries)-1]
}

func (h *History) Entry(number uint32) (Entry, bool) {
	if number == 0 || int64(number) > int64(len(h.entries)) {
		return Entry{}, false
	}
	return h.entries[number-1], true
}

func (h *History) Highest(phone ID) Checkpoint {
	checkpoint, found := h.checkpoints[phone]
	if !found {
		return Checkpoint{Phone: phone}
	}
	return checkpoint
}

func (h *History) CheckpointHashes(phone ID) map[uint32]Hash {
	hashes := map[uint32]Hash{}
	for _, entry := range h.entries {
		if checkpoint, found := entry.Checkpoint(phone); found && checkpoint.Number > 0 {
			hashes[checkpoint.Number] = checkpoint.Hash
		}
	}
	return hashes
}

func (h *History) Add(step Step) (Entry, error) {
	entry, err := ParseEntry(step.Entry)
	if err != nil {
		return Entry{}, err
	}
	if entry.Account != h.account || entry.Copy != h.copy {
		return Entry{}, WrongCopy
	}
	before := h.Newest()
	if int64(entry.Number) != int64(len(h.entries))+1 || entry.Previous != before.Hash {
		return Entry{}, OrderBad
	}
	signKey, known := signerKey(before, entry)
	if !known {
		return Entry{}, SignerUnknown
	}
	if !verify(signKey, labelList, step.Signature, step.Entry) {
		return Entry{}, SignatureBad
	}
	if !h.permitted(before, entry) {
		return Entry{}, RuleBad
	}
	if !codeSigned(entry, step) {
		return Entry{}, CodeSignatureBad
	}
	if !h.checkpointsCorrect(before, entry) {
		return Entry{}, CheckpointBad
	}
	h.keep(entry)
	return entry, nil
}

func (h *History) keep(entry Entry) {
	h.entries = append(h.entries, entry)
	for _, checkpoint := range entry.Checkpoints {
		h.checkpoints[checkpoint.Phone] = checkpoint
	}
	for _, phone := range entry.Phones {
		h.usedIDs[phone.ID] = true
		h.usedKeys[phone.SignKey], h.usedKeys[phone.BoxKey] = true, true
	}
	h.usedKeys[entry.CodeSignKey], h.usedKeys[entry.CodeBoxKey] = true, true
	h.usedKeys[entry.KeyCheck] = true
}

func signerKey(before, entry Entry) (Hash, bool) {
	if entry.Signer == RecoveryKey {
		return before.CodeSignKey, entry.Number > 1 && entry.Kind == Add
	}
	if entry.Number == 1 {
		before = entry
	}
	phone, found := before.Phone(entry.Signer)
	return phone.SignKey, found
}

func (h *History) permitted(before, entry Entry) bool {
	ids := map[ID]bool{}
	for _, phone := range entry.Phones {
		if ids[phone.ID] {
			return false
		}
		ids[phone.ID] = true
	}
	sameKeys := entry.Key == before.Key && entry.KeyCheck == before.KeyCheck &&
		entry.CodeSignKey == before.CodeSignKey && entry.CodeBoxKey == before.CodeBoxKey
	switch entry.Kind {
	case Start:
		return entry.Number == 1 && len(entry.Phones) == 1 && entry.Key == 1
	case Add:
		if entry.Number == 1 || !sameKeys || len(entry.Phones) != len(before.Phones)+1 {
			return false
		}
		added := entry.Phones[len(before.Phones)]
		return slices.Equal(entry.Phones[:len(before.Phones)], before.Phones) &&
			!h.usedIDs[added.ID] && !h.usedKeys[added.SignKey] && !h.usedKeys[added.BoxKey] && added.SignKey != added.BoxKey
	case NewKeys:
		return entry.Number > 1 && ids[entry.Signer] && int64(entry.Key) == int64(before.Key)+1 && partOf(entry.Phones, before.Phones) &&
			!h.usedKeys[entry.KeyCheck] && !h.usedKeys[entry.CodeSignKey] && !h.usedKeys[entry.CodeBoxKey]
	case Leave:
		rest := slices.DeleteFunc(slices.Clone(before.Phones), func(phone Phone) bool { return phone.ID == entry.Signer })
		return entry.Number > 1 && sameKeys && slices.Equal(entry.Phones, rest)
	}
	return false
}

func partOf(phones, before []Phone) bool {
	for _, phone := range before {
		if len(phones) > 0 && phones[0] == phone {
			phones = phones[1:]
		}
	}
	return len(phones) == 0
}

func codeSigned(entry Entry, step Step) bool {
	if entry.Kind == Start || entry.Kind == NewKeys {
		return verify(entry.CodeSignKey, labelCode, step.CodeSignature, step.Entry)
	}
	return len(step.CodeSignature) == 0
}

func (h *History) checkpointsCorrect(before, entry Entry) bool {
	if len(entry.Checkpoints) != len(before.Phones) {
		return false
	}
	for index, checkpoint := range entry.Checkpoints {
		if checkpoint.Phone != before.Phones[index].ID || (checkpoint.Number == 0) != (checkpoint.Hash == Hash{}) {
			return false
		}
		earlier := h.Highest(checkpoint.Phone)
		if entry.Signer == RecoveryKey && checkpoint != earlier {
			return false
		}
		if checkpoint.Number < earlier.Number || (checkpoint.Number == earlier.Number && checkpoint.Hash != earlier.Hash) {
			return false
		}
	}
	return true
}

func SessionSigned(account, copy ID, phone Phone, tokenHash Hash, signature []byte) bool {
	return verify(phone.SignKey, labelSession, signature, account[:], copy[:], phone.ID[:], tokenHash[:])
}

func verify(key Hash, name string, signature []byte, parts ...[]byte) bool {
	message := label(name)
	for _, part := range parts {
		message = append(message, part...)
	}
	return len(signature) == ed25519.SignatureSize && ed25519.Verify(key[:], message, signature)
}

func TokenHash(token []byte) Hash {
	return hashOf(token)
}
