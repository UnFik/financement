package failure

import (
	"errors"
	"fmt"

	"github.com/ncruces/go-sqlite3"
)

func Kind(value any) (string, int) {
	err, isError := value.(error)
	if !isError {
		return fmt.Sprintf("%T", value), 0
	}
	var database sqlite3.ExtendedErrorCode
	if errors.As(err, &database) {
		return "database", int(database)
	}
	for {
		next := errors.Unwrap(err)
		if next == nil {
			return fmt.Sprintf("%T", err), 0
		}
		err = next
	}
}
