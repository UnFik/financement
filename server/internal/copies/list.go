package copies

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/removals"
	"financement/server/internal/store/db"
)

type OldKey struct {
	OldNumber uint32
	NewNumber uint32
	Box       []byte
}

type Step struct {
	Entries    []locked.Step
	KeyBoxes   map[locked.ID][]byte
	OldKeys    []OldKey
	Join       locked.ID
	Approval   []byte
	Permission string
	Phone      locked.ID
	Signature  []byte
}

type change struct {
	q       *db.Queries
	session account.Session
	history *locked.History
	step    Step
	before  locked.Entry
	entry   locked.Entry
}

func (s *Service) Start(ctx context.Context, session account.Session, step Step) (uint32, error) {
	if len(step.Entries) != 1 {
		return 0, ErrStepWrong
	}
	first, err := locked.ParseEntry(step.Entries[0].Entry)
	if err != nil {
		return 0, err
	}
	var newest locked.Entry
	err = s.store.Write(ctx, func(q *db.Queries) error {
		session, err := s.accounts.ConfirmSession(ctx, q, session)
		if err != nil {
			return err
		}
		history, _, err := s.load(ctx, q, session.AccountID())
		if err == nil {
			if known, _ := history.Entry(1); known.Hash == first.Hash {
				newest = history.Newest()
				return nil
			}
			return ErrExists
		}
		if !errors.Is(err, ErrMissing) {
			return err
		}
		if err := s.wantNew(ctx, q, session, first.Copy); err != nil {
			return err
		}
		newer, found, err := s.removals.FindPhoneList(ctx, copyHash(first.Copy[:]))
		if err != nil {
			return err
		}
		if found && newer.Number > 1 {
			return ErrNewerNeeded
		}
		history = locked.NewHistory(locked.ID(session.AccountID()), first.Copy)
		c := change{q: q, session: session, history: history, step: step}
		if c.entry, err = history.Add(step.Entries[0]); err != nil {
			return err
		}
		if err := s.addCopy(ctx, q, session, first.Copy); err != nil {
			return err
		}
		newest = c.entry
		return s.apply(ctx, c)
	})
	if err != nil {
		return 0, err
	}
	return first.Number, s.keepPlace(ctx, newest)
}

func (s *Service) wantNew(ctx context.Context, q *db.Queries, session account.Session, copyID locked.ID) error {
	row, err := q.GetAccount(ctx, session.AccountID())
	if err != nil {
		return fmt.Errorf("read the account: %w", err)
	}
	if row.EmailProvedAt == nil {
		return ErrEmailNotProved
	}
	_, deleted, err := s.removals.Find(ctx, removals.Copy, copyHash(copyID[:]))
	if err != nil {
		return err
	}
	if deleted {
		return ErrDeleted
	}
	return nil
}

func (s *Service) addCopy(ctx context.Context, q *db.Queries, session account.Session, copyID locked.ID) error {
	added, err := q.AddCopy(ctx, db.AddCopyParams{AccountID: session.AccountID(), CopyID: copyID[:], ListNumber: 1, CreatedAt: s.now().UnixMilli()})
	if err != nil {
		return fmt.Errorf("add the copy: %w", err)
	}
	if added == 0 {
		return ErrDeleted
	}
	return nil
}

func (s *Service) ChangeList(ctx context.Context, session account.Session, step Step) (uint32, error) {
	if len(step.Entries) == 0 {
		return 0, ErrStepWrong
	}
	last, err := locked.ParseEntry(step.Entries[len(step.Entries)-1].Entry)
	if err != nil {
		return 0, err
	}
	var newest locked.Entry
	err = s.store.Write(ctx, func(q *db.Queries) error {
		session, err := s.accounts.ConfirmSession(ctx, q, session)
		if err != nil {
			return err
		}
		history, _, err := s.load(ctx, q, session.AccountID())
		if errors.Is(err, ErrMissing) {
			newest = last
			return s.returnCopy(ctx, q, session, step, last)
		}
		if err != nil {
			return err
		}
		if known, found := history.Entry(last.Number); found && known.Hash == last.Hash {
			newest = history.Newest()
			return nil
		}
		newest = last
		behind, err := s.behind(ctx, q, session.AccountID())
		if err != nil {
			return err
		}
		if behind != nil {
			return s.catchUp(ctx, q, session, history, step, last, *behind)
		}
		if len(step.Entries) != 1 {
			return ErrStepWrong
		}
		c := change{q: q, session: session, history: history, step: step, before: history.Newest()}
		if c.entry, err = history.Add(step.Entries[0]); err != nil {
			return err
		}
		if err := s.permit(ctx, c); err != nil {
			return err
		}
		return s.apply(ctx, c)
	})
	if err != nil {
		return 0, err
	}
	return last.Number, s.keepPlace(ctx, newest)
}

func (s *Service) permit(ctx context.Context, c change) error {
	if c.entry.Signer == locked.RecoveryKey {
		return nil
	}
	if sessionPhone(c.session) != c.entry.Signer {
		return account.ErrPhoneNotListed
	}
	switch c.entry.Kind {
	case locked.Add:
		if err := s.useJoin(ctx, c); err != nil {
			return err
		}
		_, err := s.accounts.UsePermission(ctx, c.q, c.session, account.AddPhone, c.step.Permission)
		return err
	case locked.NewKeys:
		if err := s.checkLast(ctx, c); err != nil {
			return err
		}
		permitted, err := s.accounts.UsePermission(ctx, c.q, c.session, account.NewKeys, c.step.Permission)
		if err != nil {
			return err
		}
		removed := c.removed()
		if len(removed) == 0 && permitted == nil || len(removed) == 1 && string(removed[0][:]) == string(permitted) {
			return nil
		}
		return account.ErrPermissionRefused
	}
	return s.checkLast(ctx, c)
}

func (c change) removed() []locked.ID {
	var removed []locked.ID
	for _, phone := range c.before.Phones {
		if _, stays := c.entry.Phone(phone.ID); !stays {
			removed = append(removed, phone.ID)
		}
	}
	return removed
}

func (s *Service) checkLast(ctx context.Context, c change) error {
	phones, err := c.q.ListPhones(ctx, c.session.AccountID())
	if err != nil {
		return fmt.Errorf("read the phones: %w", err)
	}
	for _, phone := range phones {
		checkpoint, _ := c.entry.Checkpoint(locked.ID(phone.PhoneID))
		number := int64(checkpoint.Number)
		if number < phone.LastNumber || number == phone.LastNumber && checkpoint.Hash != locked.Hash(phone.LastHash) {
			return ErrCheckpointOld
		}
	}
	return nil
}

func (s *Service) apply(ctx context.Context, c change) error {
	if err := c.checkBoxes(); err != nil {
		return err
	}
	if err := s.addEntry(ctx, c.q, c.before, c.entry, c.step.Entries[0]); err != nil {
		return err
	}
	return s.addKeys(ctx, c.q, c.entry, c.step)
}

func (c change) checkBoxes() error {
	receivers, firstOld, oldKeys := []locked.ID{}, c.before.Key, 0
	switch c.entry.Kind {
	case locked.Add:
		receivers = append(receivers, c.entry.Phones[len(c.entry.Phones)-1].ID)
	case locked.Start, locked.NewKeys:
		receivers = allReceivers(c.entry)
		oldKeys = int(c.entry.Key - max(c.before.Key, 1))
	}
	return c.step.checkBoxes(receivers, firstOld, oldKeys)
}

func allReceivers(entry locked.Entry) []locked.ID {
	receivers := []locked.ID{locked.RecoveryKey}
	for _, phone := range entry.Phones {
		receivers = append(receivers, phone.ID)
	}
	return receivers
}

func (s Step) checkBoxes(receivers []locked.ID, firstOld uint32, oldKeys int) error {
	if len(s.KeyBoxes) != len(receivers) || len(s.OldKeys) != oldKeys {
		return ErrKeyBoxes
	}
	for _, receiver := range receivers {
		if len(s.KeyBoxes[receiver]) != locked.KeyBoxSize {
			return ErrKeyBoxes
		}
	}
	for index, old := range s.OldKeys {
		if old.OldNumber != firstOld+uint32(index) || old.NewNumber != old.OldNumber+1 || len(old.Box) != locked.OldKeyBoxSize {
			return ErrKeyBoxes
		}
	}
	return nil
}

func (s *Service) addEntry(ctx context.Context, q *db.Queries, before, entry locked.Entry, step locked.Step) error {
	accountID := entry.Account[:]
	err := q.AddListEntry(ctx, db.AddListEntryParams{
		AccountID: accountID, Number: int64(entry.Number), Entry: step.Entry, Signature: step.Signature, CodeSignature: step.CodeSignature,
		EntryHash: entry.Hash[:],
	})
	if err != nil {
		return fmt.Errorf("add the list entry: %w", err)
	}
	if err := q.SetListNumber(ctx, db.SetListNumberParams{ListNumber: int64(entry.Number), AccountID: accountID}); err != nil {
		return fmt.Errorf("write the list number: %w", err)
	}
	for _, phone := range entry.Phones {
		if _, known := before.Phone(phone.ID); known {
			continue
		}
		err := q.AddPhone(ctx, db.AddPhoneParams{AccountID: accountID, PhoneID: phone.ID[:], SignKey: phone.SignKey[:], BoxKey: phone.BoxKey[:]})
		if err != nil {
			return fmt.Errorf("add the phone: %w", err)
		}
	}
	for _, phone := range before.Phones {
		if _, stays := entry.Phone(phone.ID); stays {
			continue
		}
		if err := s.removePhone(ctx, q, accountID, phone.ID[:], entry.Kind); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) removePhone(ctx context.Context, q *db.Queries, accountID, phoneID []byte, kind locked.Kind) error {
	now := s.now().UnixMilli()
	if err := q.RemovePhone(ctx, db.RemovePhoneParams{RemovedAt: &now, AccountID: accountID, PhoneID: phoneID}); err != nil {
		return fmt.Errorf("remove the phone: %w", err)
	}
	if err := q.DeleteKeyBox(ctx, db.DeleteKeyBoxParams{AccountID: accountID, Receiver: phoneID}); err != nil {
		return fmt.Errorf("delete the key box of the phone: %w", err)
	}
	if kind == locked.Leave {
		return s.accounts.LeavePhone(ctx, q, accountID, phoneID)
	}
	return s.accounts.RemovePhone(ctx, q, accountID, phoneID)
}

func (s *Service) addKeys(ctx context.Context, q *db.Queries, entry locked.Entry, step Step) error {
	accountID, key := entry.Account[:], int64(entry.Key)
	if err := q.DeleteKeyBoxes(ctx, db.DeleteKeyBoxesParams{AccountID: accountID, KeyNumber: key}); err != nil {
		return fmt.Errorf("delete the key boxes of the old key: %w", err)
	}
	for receiver, box := range step.KeyBoxes {
		err := q.AddKeyBox(ctx, db.AddKeyBoxParams{AccountID: accountID, KeyNumber: key, Receiver: receiver[:], Box: box})
		if err != nil {
			return fmt.Errorf("add a key box: %w", err)
		}
	}
	for _, old := range step.OldKeys {
		err := q.AddOldKey(ctx, db.AddOldKeyParams{
			AccountID: accountID, OldNumber: int64(old.OldNumber), NewNumber: int64(old.NewNumber), Box: old.Box,
		})
		if err != nil {
			return fmt.Errorf("add an old key: %w", err)
		}
	}
	return nil
}

type Keys struct {
	Copy    locked.ID
	List    []locked.Step
	Phone   bool
	KeyBox  []byte
	OldKeys []OldKey
	Newer   *Place
}

func (s *Service) Keys(ctx context.Context, session account.Session) (Keys, error) {
	var keys Keys
	err := s.store.Read(ctx, func(q *db.Queries) error {
		history, rows, err := s.load(ctx, q, session.AccountID())
		if err != nil {
			return err
		}
		keys.Copy = history.ID()
		for _, row := range rows {
			keys.List = append(keys.List, locked.Step{Entry: row.Entry, Signature: row.Signature, CodeSignature: row.CodeSignature})
		}
		receiver := locked.RecoveryKey
		if phone := sessionPhone(session); phone != locked.RecoveryKey {
			if _, listed := history.Newest().Phone(phone); !listed {
				return account.ErrPhoneNotListed
			}
			receiver, keys.Phone = phone, true
		}
		keys.Newer, err = s.behind(ctx, q, session.AccountID())
		if err != nil {
			return err
		}
		if keys.Newer == nil {
			box, err := q.GetKeyBox(ctx, db.GetKeyBoxParams{AccountID: session.AccountID(), KeyNumber: int64(history.Newest().Key), Receiver: receiver[:]})
			if err != nil && !errors.Is(err, sql.ErrNoRows) {
				return fmt.Errorf("read the key box: %w", err)
			}
			keys.KeyBox = box
		}
		old, err := q.ListOldKeys(ctx, session.AccountID())
		if err != nil {
			return fmt.Errorf("read the old keys: %w", err)
		}
		for _, row := range old {
			keys.OldKeys = append(keys.OldKeys, OldKey{OldNumber: uint32(row.OldNumber), NewNumber: uint32(row.NewNumber), Box: row.Box})
		}
		return nil
	})
	return keys, err
}

func (s *Service) Connect(ctx context.Context, session account.Session, phoneID locked.ID, signature []byte) error {
	return s.store.Write(ctx, func(q *db.Queries) error {
		session, err := s.accounts.ConfirmSession(ctx, q, session)
		if err != nil {
			return err
		}
		history, _, err := s.load(ctx, q, session.AccountID())
		if err != nil {
			return err
		}
		behind, err := s.behind(ctx, q, session.AccountID())
		if err != nil {
			return err
		}
		if behind != nil {
			return ErrNewerNeeded
		}
		return s.connect(ctx, q, session, history, phoneID, signature)
	})
}

func (s *Service) connect(ctx context.Context, q *db.Queries, session account.Session, history *locked.History, phoneID locked.ID, signature []byte) error {
	newest := history.Newest()
	phone, listed := newest.Phone(phoneID)
	if !listed {
		return account.ErrPhoneNotListed
	}
	if !locked.SessionSigned(newest.Account, newest.Copy, phone, session.SignedHash(), signature) {
		return locked.SignatureBad
	}
	return s.accounts.ConnectSession(ctx, q, session, phoneID[:])
}
