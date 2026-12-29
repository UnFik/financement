package account

import (
	"slices"
	"sync"
	"time"
)

type window struct {
	mutex  sync.Mutex
	size   int
	period time.Duration
	times  map[string][]time.Time
}

func newWindow(size int, period time.Duration) *window {
	return &window{size: size, period: period, times: map[string][]time.Time{}}
}

func (w *window) take(name string, now time.Time) (time.Time, time.Duration) {
	w.mutex.Lock()
	defer w.mutex.Unlock()
	w.removeOld(now)
	times := w.times[name]
	if len(times) >= w.size {
		return time.Time{}, times[0].Add(w.period).Sub(now)
	}
	w.times[name] = append(times, now)
	return now, 0
}

func (w *window) giveBack(name string, place time.Time) {
	w.mutex.Lock()
	defer w.mutex.Unlock()
	times := w.times[name]
	if index := slices.Index(times, place); index >= 0 {
		w.times[name] = slices.Delete(times, index, index+1)
	}
}

func (w *window) removeOld(now time.Time) {
	for name, times := range w.times {
		times = slices.DeleteFunc(times, func(at time.Time) bool { return !at.Add(w.period).After(now) })
		if len(times) == 0 {
			delete(w.times, name)
			continue
		}
		w.times[name] = times
	}
}
