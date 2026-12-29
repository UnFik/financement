package copies

import (
	"context"
	"fmt"
	"slices"

	"financement/server/internal/account"
	"financement/server/internal/locked"
	"financement/server/internal/store/db"
)

const maxPageSize = 2 << 20

type Page struct {
	Generation []byte
	ListNumber int64
	LastPlace  int64
	More       bool
	Sends      []db.ListSendsRow
	Changes    []PageChange
	Own        Own
}

type PageChange struct {
	db.ListChangesRow
	Send int
}

type Own struct {
	NextNumber int64
	Missing    []Gap
	Repairs    []int64
}

type Gap struct {
	First int64
	Last  int64
}

func (s *Service) Changes(ctx context.Context, session account.Session, after, limit int64) (Page, error) {
	var page Page
	if after < 0 || limit < 1 || limit > MaxChanges {
		return page, ErrCount
	}
	err := s.store.Read(ctx, func(q *db.Queries) error {
		history, phone, err := s.loadFor(ctx, q, session)
		if err != nil {
			return err
		}
		copy, err := q.GetCopy(ctx, session.AccountID())
		if err != nil {
			return fmt.Errorf("read the copy: %w", err)
		}
		page.Generation, err = q.GetGeneration(ctx)
		if err != nil {
			return fmt.Errorf("read the generation: %w", err)
		}
		page.ListNumber, page.LastPlace = copy.ListNumber, copy.LastPlace
		if err := page.fill(ctx, q, session.AccountID(), after, limit); err != nil {
			return err
		}
		page.Own, err = ownOf(ctx, q, phone, max(int64(history.Highest(locked.ID(phone.PhoneID)).Number), phone.LastNumber))
		return err
	})
	return page, err
}

func (p *Page) fill(ctx context.Context, q *db.Queries, accountID []byte, after, limit int64) error {
	sizes, err := q.ListChangeSizes(ctx, db.ListChangeSizesParams{AccountID: accountID, After: after, Count: limit})
	if err != nil {
		return fmt.Errorf("read the sizes of the changes: %w", err)
	}
	count, total := 0, int64(0)
	for _, size := range sizes {
		if total += size; count > 0 && total > maxPageSize {
			break
		}
		count++
	}
	rows, err := q.ListChanges(ctx, db.ListChangesParams{AccountID: accountID, After: after, Count: int64(count)})
	if err != nil {
		return fmt.Errorf("read the changes: %w", err)
	}
	var ids []int64
	for _, row := range rows {
		if !slices.Contains(ids, row.SendID) {
			ids = append(ids, row.SendID)
		}
	}
	p.Sends, err = q.ListSends(ctx, db.ListSendsParams{AccountID: accountID, Ids: ids})
	if err != nil {
		return fmt.Errorf("read the sends: %w", err)
	}
	for _, row := range rows {
		send := slices.IndexFunc(p.Sends, func(send db.ListSendsRow) bool { return send.ID == row.SendID })
		p.Changes = append(p.Changes, PageChange{ListChangesRow: row, Send: send})
	}
	p.More = len(rows) > 0 && rows[len(rows)-1].Place < p.LastPlace
	return nil
}

func ownOf(ctx context.Context, q *db.Queries, phone db.Phone, highest int64) (Own, error) {
	own := Own{NextNumber: highest + 1}
	count, err := q.CountNumbers(ctx, db.CountNumbersParams{AccountID: phone.AccountID, PhoneID: phone.PhoneID})
	if err != nil {
		return own, fmt.Errorf("count the own numbers: %w", err)
	}
	if count < highest {
		numbers, err := q.ListNumbers(ctx, db.ListNumbersParams{AccountID: phone.AccountID, PhoneID: phone.PhoneID})
		if err != nil {
			return own, fmt.Errorf("read the own numbers: %w", err)
		}
		own.Missing = gaps(numbers, own.NextNumber)
	}
	own.Repairs, err = q.ListResendNumbers(ctx, db.ListResendNumbersParams{AccountID: phone.AccountID, PhoneID: phone.PhoneID, Limit: MaxChanges})
	if err != nil {
		return own, fmt.Errorf("read the asked repairs: %w", err)
	}
	return own, nil
}

func gaps(numbers []int64, next int64) []Gap {
	var found []Gap
	expected := int64(1)
	for _, number := range append(numbers, next) {
		if number > expected && len(found) < MaxChanges {
			found = append(found, Gap{First: expected, Last: number - 1})
		}
		expected = number + 1
	}
	return found
}

func (s *Service) AskRepairs(ctx context.Context, session account.Session, places []int64) error {
	if len(places) == 0 || len(places) > MaxChanges {
		return ErrCount
	}
	return s.store.Write(ctx, func(q *db.Queries) error {
		session, err := s.accounts.ConfirmSession(ctx, q, session)
		if err != nil {
			return err
		}
		if _, _, err := s.loadFor(ctx, q, session); err != nil {
			return err
		}
		if err := q.AskResend(ctx, db.AskResendParams{AccountID: session.AccountID(), Places: places}); err != nil {
			return fmt.Errorf("ask for a repair: %w", err)
		}
		return nil
	})
}
