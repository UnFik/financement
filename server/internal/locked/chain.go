package locked

import (
	"maps"
	"slices"
)

type Chain struct {
	highest uint32
	hashes  map[uint32]Hash
	before  map[uint32]Hash
	changes map[ID]Hash
}

func (h *History) Chain(phone ID) *Chain {
	return &Chain{
		highest: h.Highest(phone).Number, hashes: h.CheckpointHashes(phone), before: map[uint32]Hash{}, changes: map[ID]Hash{},
	}
}

func (c *Chain) Know(number uint32, change ID, hash, previous Hash) {
	c.hashes[number], c.before[number], c.changes[change] = hash, previous, hash
}

func (c *Chain) Check(change Change) error {
	header := change.Header
	if known, found := c.changes[header.Change]; found && known != change.Hash {
		return Fork
	}
	if known, found := c.hashes[header.Number]; found && known != change.Hash {
		return Fork
	}
	if next, found := c.before[header.Number+1]; found && next != change.Hash {
		return Fork
	}
	if header.Number == 1 && header.Previous != (Hash{}) {
		return Fork
	}
	if known, found := c.hashes[header.Number-1]; found && known != header.Previous {
		return Fork
	}
	if two, found := c.before[header.Number]; found && two != header.Previous {
		return Fork
	}
	return nil
}

func (c *Chain) Order(changes map[int]Change) []int {
	return slices.SortedFunc(maps.Keys(changes), func(left, right int) int {
		a, b := changes[left].Header.Number, changes[right].Header.Number
		if a <= c.highest && b <= c.highest {
			return compare(b, a, left, right)
		}
		return compare(a, b, left, right)
	})
}

func compare(a, b uint32, left, right int) int {
	switch {
	case a < b:
		return -1
	case a > b:
		return 1
	}
	return left - right
}

func (c *Chain) Touches(header Header) bool {
	_, same := c.hashes[header.Number]
	_, lower := c.hashes[header.Number-1]
	_, higher := c.before[header.Number+1]
	return same || lower || higher || header.Number == 1
}
