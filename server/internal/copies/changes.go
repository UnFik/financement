package copies

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/store/db"
)

const (
	MaxChanges = 100
	hashSize   = len(locked.Hash{})
)

type Send struct {
	First     uint32
	Hashes    []byte
	Signature []byte
	Changes   []SentChange
}

type SentChange struct {
	Header  []byte
	Box     []byte
	BoxHash locked.Hash
}

type sentChange struct {
	locked.Change
	send int
}

type storedChange struct {
	place  int64
	hash   locked.Hash
	repair bool
}

type sending struct {
	q        *db.Queries
	account  []byte
	phone    db.Phone
	history  *locked.History
	chain    *locked.Chain
	sends    []Send
	sendIDs  map[int]int64
	full     map[int]bool
	stored   map[locked.ID]storedChange
	removed  map[locked.ID]bool
	highest  uint32
	last     locked.Hash
	place    int64
	held     bool
	restored bool
}

func (s *Service) Send(ctx context.Context, session account.Session, sends []Send) ([]int64, error) {
	changes, err := parseSends(sends)
	if err != nil {
		return nil, err
	}
	var places []int64
	err = s.store.Write(ctx, func(q *db.Queries) error {
		session, err := s.accounts.ConfirmSession(ctx, q, session)
		if err != nil {
			return err
		}
		history, phone, err := s.loadFor(ctx, q, session)
		if err != nil {
			return err
		}
		row, err := q.GetAccount(ctx, session.AccountID())
		if err != nil {
			return fmt.Errorf("read the account: %w", err)
		}
		if row.EmailProvedAt == nil {
			return ErrEmailNotProved
		}
		work := sending{
			q: q, account: row.ID, phone: phone, history: history, sends: sends, sendIDs: map[int]int64{}, held: s.now().UnixMilli() < phone.HeldUntil,
		}
		restoredAt, err := q.GetRestoreTime(ctx)
		if err != nil {
			return fmt.Errorf("read the time of the restore: %w", err)
		}
		work.restored = restoredAt != nil
		if err := work.checkChanges(changes); err != nil {
			return err
		}
		if err := work.load(ctx, changes); err != nil {
			return err
		}
		places, err = work.storeAll(ctx, changes)
		return err
	})
	return places, err
}

func parseSends(sends []Send) ([]sentChange, error) {
	var changes []sentChange
	for index, send := range sends {
		count := len(send.Hashes) / hashSize
		if len(send.Hashes)%hashSize != 0 || count == 0 || count > MaxChanges || len(send.Changes) == 0 || len(changes)+len(send.Changes) > MaxChanges {
			return nil, ErrCount
		}
		for _, sent := range send.Changes {
			change, err := locked.ParseChange(sent.Header, sent.Box, sent.BoxHash)
			if err != nil {
				return nil, err
			}
			changes = append(changes, sentChange{Change: change, send: index})
		}
	}
	if len(changes) == 0 {
		return nil, ErrCount
	}
	return changes, nil
}

func (w *sending) checkChanges(changes []sentChange) error {
	sends := make([]locked.Send, len(w.sends))
	for index, send := range w.sends {
		sends[index] = locked.Send{Phone: locked.ID(w.phone.PhoneID), First: send.First, Signature: send.Signature}
		for start := 0; start < len(send.Hashes); start += hashSize {
			sends[index].Hashes = append(sends[index].Hashes, locked.Hash(send.Hashes[start:]))
		}
	}
	numbers := make([]map[uint32]bool, len(sends))
	for _, change := range changes {
		if err := w.history.CheckChange(sends[change.send], change.Change); err != nil {
			return err
		}
		if numbers[change.send] == nil {
			numbers[change.send] = map[uint32]bool{}
		}
		numbers[change.send][change.Header.Number] = true
	}
	w.full = map[int]bool{}
	for index, send := range sends {
		w.full[index] = len(numbers[index]) == len(send.Hashes)
	}
	return nil
}

func (w *sending) load(ctx context.Context, changes []sentChange) error {
	phoneID := locked.ID(w.phone.PhoneID)
	checkpoint := w.history.Highest(phoneID)
	w.highest = max(checkpoint.Number, uint32(w.phone.LastNumber))
	w.last = locked.Hash(w.phone.LastHash)
	var ids [][]byte
	var numbers []int64
	for _, change := range changes {
		number := int64(change.Header.Number)
		ids, numbers = append(ids, change.Header.Change[:]), append(numbers, number-1, number, number+1)
	}
	copy, err := w.q.GetCopy(ctx, w.account)
	if err != nil {
		return fmt.Errorf("read the copy: %w", err)
	}
	w.place = copy.LastPlace

	known, err := w.q.ListChangesByID(ctx, db.ListChangesByIDParams{AccountID: w.account, Ids: ids})
	if err != nil {
		return fmt.Errorf("read the changes with these ids: %w", err)
	}
	w.stored = map[locked.ID]storedChange{}
	for _, row := range known {
		change, err := storedAs(row.Header, row.BoxHash)
		if err != nil {
			return err
		}
		w.stored[change.Header.Change] = storedChange{place: row.Place, hash: change.Hash, repair: row.ResendAsked == 1}
	}
	near, err := w.q.ListChangesByNumber(ctx, db.ListChangesByNumberParams{AccountID: w.account, PhoneID: phoneID[:], Numbers: numbers})
	if err != nil {
		return fmt.Errorf("read the changes with these numbers: %w", err)
	}
	w.chain = w.history.Chain(phoneID)
	for _, row := range near {
		change, err := storedAs(row.Header, row.BoxHash)
		if err != nil {
			return err
		}
		w.chain.Know(change.Header.Number, change.Header.Change, change.Hash, change.Header.Previous)
	}
	removed, err := w.q.ListRemovedChanges(ctx, db.ListRemovedChangesParams{AccountID: w.account, Ids: ids})
	if err != nil {
		return fmt.Errorf("read the removed changes: %w", err)
	}
	w.removed = map[locked.ID]bool{}
	for _, id := range removed {
		w.removed[locked.ID(id)] = true
	}
	return nil
}

func storedAs(header, boxHash []byte) (locked.Change, error) {
	change, err := locked.ParseChange(header, nil, locked.Hash(boxHash))
	if err != nil {
		return locked.Change{}, fmt.Errorf("a stored change is damaged: %v", err)
	}
	return change, nil
}

func (w *sending) storeAll(ctx context.Context, changes []sentChange) ([]int64, error) {
	places := make([]int64, len(changes))
	before := w.place
	for index, change := range changes {
		place, err := w.storeOne(ctx, change)
		if err != nil {
			return nil, err
		}
		places[index] = place
	}
	if w.place == before {
		return places, nil
	}
	if err := w.q.SetLastPlace(ctx, db.SetLastPlaceParams{LastPlace: w.place, AccountID: w.account}); err != nil {
		return nil, fmt.Errorf("write the last place: %w", err)
	}
	err := w.q.SetLastNumber(ctx, db.SetLastNumberParams{
		LastNumber: int64(w.phone.LastNumber), LastHash: w.last[:], AccountID: w.account, PhoneID: w.phone.PhoneID,
	})
	if err != nil {
		return nil, fmt.Errorf("write the last number: %w", err)
	}
	return places, nil
}

func (w *sending) storeOne(ctx context.Context, change sentChange) (int64, error) {
	header := change.Header
	known, found := w.stored[header.Change]
	switch {
	case found && known.hash != change.Hash:
		return 0, locked.Fork
	case found && known.repair:
		return w.repair(ctx, change)
	case found:
		return known.place, nil
	}
	if w.history.CheckOpen(header) != nil {
		return 0, ErrKeyReplaced
	}
	if err := w.chain.Check(change.Change); err != nil {
		return 0, err
	}
	isNew := int64(header.Number) == int64(w.highest)+1
	if !isNew && (header.Number > w.highest || !w.chain.Touches(header)) {
		return 0, ErrNumberWrong
	}
	if w.held {
		return 0, ErrPhoneHeld
	}
	if isNew && len(change.Box) == 0 && !w.restored {
		return 0, locked.BoxDamaged
	}
	if isNew && !w.full[change.send] {
		return 0, ErrSendPart
	}
	return w.add(ctx, change)
}

func (w *sending) repair(ctx context.Context, change sentChange) (int64, error) {
	id := change.Header.Change
	w.place++
	err := w.q.RepairChange(ctx, db.RepairChangeParams{NewPlace: w.place, Box: w.boxOf(change), AccountID: w.account, ChangeID: id[:]})
	if err != nil {
		return 0, fmt.Errorf("repair a change: %w", err)
	}
	w.stored[id] = storedChange{place: w.place, hash: change.Hash}
	return w.place, nil
}

func (w *sending) boxOf(change sentChange) []byte {
	if len(change.Box) == 0 || w.removed[change.Header.Change] {
		return []byte{}
	}
	return change.Box
}

func (w *sending) add(ctx context.Context, change sentChange) (int64, error) {
	header := change.Header
	sendID, err := w.sendID(ctx, change.send)
	if err != nil {
		return 0, err
	}
	w.place++
	err = w.q.AddChange(ctx, db.AddChangeParams{
		AccountID: w.account, Place: w.place, SendID: sendID, ChangeID: header.Change[:], ItemID: header.Item[:], PhoneID: header.Phone[:],
		PhoneNumber: int64(header.Number), KeyNumber: int64(header.Key), Header: header.Raw, Box: w.boxOf(change), BoxHash: change.BoxHash[:],
	})
	if err != nil {
		return 0, fmt.Errorf("add a change: %w", err)
	}
	for _, id := range header.Removes {
		if err := w.q.AddRemovedChange(ctx, db.AddRemovedChangeParams{AccountID: w.account, ChangeID: id[:]}); err != nil {
			return 0, fmt.Errorf("add a removed change: %w", err)
		}
		if err := w.q.EmptyBox(ctx, db.EmptyBoxParams{AccountID: w.account, ChangeID: id[:]}); err != nil {
			return 0, fmt.Errorf("delete the content of a change: %w", err)
		}
		w.removed[id] = true
	}
	w.chain.Know(header.Number, header.Change, change.Hash, header.Previous)
	w.stored[header.Change] = storedChange{place: w.place, hash: change.Hash}
	w.highest = max(w.highest, header.Number)
	if int64(header.Number) > w.phone.LastNumber {
		w.phone.LastNumber, w.last = int64(header.Number), change.Hash
	}
	return w.place, nil
}

func (w *sending) sendID(ctx context.Context, index int) (int64, error) {
	if id, found := w.sendIDs[index]; found {
		return id, nil
	}
	send := w.sends[index]
	id, err := w.q.FindSend(ctx, db.FindSendParams{AccountID: w.account, PhoneID: w.phone.PhoneID, FirstNumber: int64(send.First), Hashes: send.Hashes})
	if errors.Is(err, sql.ErrNoRows) {
		id, err = w.q.AddSend(ctx, db.AddSendParams{
			AccountID: w.account, PhoneID: w.phone.PhoneID, FirstNumber: int64(send.First), Hashes: send.Hashes, Signature: send.Signature,
		})
	}
	if err != nil {
		return 0, fmt.Errorf("store the send: %w", err)
	}
	w.sendIDs[index] = id
	return id, nil
}
