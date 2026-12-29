package copies

import (
	"bytes"
	"context"
	"fmt"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/removals"
	"financement/server/internal/store/db"
)

type Place struct {
	Number int64
	Hash   locked.Hash
}

func (s *Service) keepPlace(ctx context.Context, newest locked.Entry) error {
	return s.removals.KeepPhoneLists(ctx, removals.PhoneList{
		Copy: copyHash(newest.Copy[:]), Number: int64(newest.Number), Entry: newest.Hash[:], At: s.now(),
	})
}

func (s *Service) comparePlace(ctx context.Context, q *db.Queries, row db.ListCopiesRow) (bool, error) {
	kept, found, err := s.removals.FindPhoneList(ctx, copyHash(row.CopyID))
	if err != nil {
		return false, err
	}
	var newer db.SetNewerListParams
	if found && (kept.Number > row.ListNumber || kept.Number == row.ListNumber && !bytes.Equal(kept.Entry, row.EntryHash)) {
		newer.NewerNumber, newer.NewerHash = &kept.Number, kept.Entry
	}
	newer.AccountID = row.AccountID
	if err := q.SetNewerList(ctx, newer); err != nil {
		return false, fmt.Errorf("write the place of the newer phone list: %w", err)
	}
	return !found || kept.Number < row.ListNumber, nil
}

func (s *Service) behind(ctx context.Context, q *db.Queries, accountID []byte) (*Place, error) {
	copy, err := q.GetCopy(ctx, accountID)
	if err != nil {
		return nil, fmt.Errorf("read the copy: %w", err)
	}
	if copy.NewerNumber == nil {
		return nil, nil
	}
	return &Place{Number: *copy.NewerNumber, Hash: locked.Hash(copy.NewerHash)}, nil
}

func (s *Service) returnCopy(ctx context.Context, q *db.Queries, session account.Session, step Step, last locked.Entry) error {
	kept, found, err := s.removals.FindPhoneList(ctx, copyHash(last.Copy[:]))
	if err != nil {
		return err
	}
	if !found {
		return ErrMissing
	}
	if err := s.wantNew(ctx, q, session, last.Copy); err != nil {
		return err
	}
	if err := s.addCopy(ctx, q, session, last.Copy); err != nil {
		return err
	}
	history := locked.NewHistory(locked.ID(session.AccountID()), last.Copy)
	return s.catchUp(ctx, q, session, history, step, last, Place{Number: kept.Number, Hash: locked.Hash(kept.Entry)})
}

func (s *Service) catchUp(ctx context.Context, q *db.Queries, session account.Session, history *locked.History, step Step, last locked.Entry, newer Place) error {
	if int64(last.Number) != newer.Number || last.Hash != newer.Hash {
		return ErrNewerNeeded
	}
	accountID := session.AccountID()
	if err := step.checkBoxes(allReceivers(last), 1, int(last.Key)-1); err != nil {
		return err
	}
	for _, one := range step.Entries {
		before := history.Newest()
		entry, err := history.Add(one)
		if err != nil {
			return err
		}
		if err := s.addEntry(ctx, q, before, entry, one); err != nil {
			return err
		}
		if err := dropLate(ctx, q, entry); err != nil {
			return err
		}
	}
	if err := q.DeleteAllKeyBoxes(ctx, accountID); err != nil {
		return fmt.Errorf("delete the key boxes: %w", err)
	}
	if err := q.DeleteOldKeys(ctx, accountID); err != nil {
		return fmt.Errorf("delete the old keys: %w", err)
	}
	if err := s.addKeys(ctx, q, last, step); err != nil {
		return err
	}
	if err := q.SetNewerList(ctx, db.SetNewerListParams{AccountID: accountID}); err != nil {
		return fmt.Errorf("end the wait for the newer phone list: %w", err)
	}
	return s.connect(ctx, q, session, history, step.Phone, step.Signature)
}

func dropLate(ctx context.Context, q *db.Queries, entry locked.Entry) error {
	for _, checkpoint := range entry.Checkpoints {
		late := entry.Kind == locked.NewKeys || entry.Kind == locked.Leave && checkpoint.Phone == entry.Signer
		if !late {
			continue
		}
		err := q.DeleteChangesAbove(ctx, db.DeleteChangesAboveParams{
			AccountID: entry.Account[:], PhoneID: checkpoint.Phone[:], PhoneNumber: int64(checkpoint.Number),
		})
		if err != nil {
			return fmt.Errorf("delete the changes above a checkpoint: %w", err)
		}
		err = q.LowerLastNumber(ctx, db.LowerLastNumberParams{
			Number: int64(checkpoint.Number), Hash: checkpoint.Hash[:], AccountID: entry.Account[:], PhoneID: checkpoint.Phone[:],
		})
		if err != nil {
			return fmt.Errorf("write the last number: %w", err)
		}
	}
	return nil
}
