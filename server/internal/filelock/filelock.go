package filelock

import (
	"errors"
	"fmt"
	"os"
	"syscall"
)

var ErrHeld = errors.New("another program holds the lock")

func Hold(path string) (func() error, error) {
	file, err := os.OpenFile(path, os.O_CREATE|os.O_RDWR, 0o600)
	if err != nil {
		return nil, fmt.Errorf("open the lock: %w", err)
	}
	if err := syscall.Flock(int(file.Fd()), syscall.LOCK_EX|syscall.LOCK_NB); err != nil {
		if errors.Is(err, syscall.EWOULDBLOCK) {
			err = ErrHeld
		}
		return nil, errors.Join(err, file.Close())
	}
	return file.Close, nil
}
