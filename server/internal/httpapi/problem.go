package httpapi

import (
	"context"
	"errors"
	"math"
	"net/http"
	"slices"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/copies"
	"financement/server/internal/locked"
	"financement/server/internal/password"
)

type problem struct {
	status int
	code   string
	wait   time.Duration
}

type problemBody struct {
	Code              string `json:"code"`
	RetryAfterSeconds int64  `json:"retry_after_seconds,omitempty"`
}

var (
	errNotFound        = problem{status: http.StatusNotFound, code: "not_found"}
	errServer          = problem{status: http.StatusInternalServerError, code: "server_error"}
	errSessionRequired = problem{status: http.StatusUnauthorized, code: "session_required"}
	errBodyTooLarge    = problem{status: http.StatusRequestEntityTooLarge, code: "body_too_large"}
	errBodyTooSlow     = problem{status: http.StatusRequestTimeout, code: "body_too_slow"}
	errBodyNotJSON     = problem{status: http.StatusUnsupportedMediaType, code: "body_not_json"}
	errBodyNotCorrect  = problem{status: http.StatusBadRequest, code: "body_not_correct"}
)

var problems = []struct {
	err     error
	problem problem
}{
	{account.ErrEmailNotCorrect, problem{status: http.StatusUnprocessableEntity, code: "email_not_correct"}},
	{account.ErrEmailHasAccount, problem{status: http.StatusConflict, code: "email_has_account"}},
	{account.ErrSignInRefused, problem{status: http.StatusForbidden, code: "sign_in_refused"}},
	{account.ErrLinkNotValid, problem{status: http.StatusNotFound, code: "link_not_valid"}},
	{account.ErrEmailProved, problem{status: http.StatusConflict, code: "email_proved"}},
	{account.ErrPurposeNotKnown, problem{status: http.StatusBadRequest, code: "purpose_not_known"}},
	{account.ErrPhoneNotListed, problem{status: http.StatusForbidden, code: "phone_not_listed"}},
	{account.ErrPasswordWrong, problem{status: http.StatusForbidden, code: "password_wrong"}},
	{account.ErrPermissionRefused, problem{status: http.StatusForbidden, code: "permission_refused"}},
	{account.ErrPhoneToRemove, problem{status: http.StatusUnprocessableEntity, code: "phone_to_remove_wrong"}},
	{copies.ErrEmailNotProved, problem{status: http.StatusForbidden, code: "email_not_proved"}},
	{copies.ErrMissing, problem{status: http.StatusNotFound, code: "copy_missing"}},
	{copies.ErrExists, problem{status: http.StatusConflict, code: "copy_exists"}},
	{copies.ErrDeleted, problem{status: http.StatusConflict, code: "copy_deleted"}},
	{copies.ErrKeyBoxes, problem{status: http.StatusUnprocessableEntity, code: "key_boxes_wrong"}},
	{copies.ErrJoinExists, problem{status: http.StatusConflict, code: "join_exists"}},
	{copies.ErrJoinNotValid, problem{status: http.StatusNotFound, code: "join_not_valid"}},
	{copies.ErrCheckpointOld, problem{status: http.StatusConflict, code: "checkpoint_old"}},
	{copies.ErrKeyReplaced, problem{status: http.StatusConflict, code: "key_replaced"}},
	{copies.ErrNumberWrong, problem{status: http.StatusConflict, code: "number_wrong"}},
	{copies.ErrPhoneHeld, problem{status: http.StatusConflict, code: "phone_held"}},
	{copies.ErrSendPart, problem{status: http.StatusUnprocessableEntity, code: "send_not_complete"}},
	{copies.ErrNewerNeeded, problem{status: http.StatusConflict, code: "newer_list_needed"}},
	{copies.ErrCount, errBodyNotCorrect},
	{copies.ErrStepWrong, errBodyNotCorrect},
	{account.ErrBusy, problem{status: http.StatusServiceUnavailable, code: "server_busy"}},
	{password.ErrTooShort, problem{status: http.StatusUnprocessableEntity, code: "password_too_short"}},
	{password.ErrTooLong, problem{status: http.StatusUnprocessableEntity, code: "password_too_long"}},
	{password.ErrTooEasy, problem{status: http.StatusUnprocessableEntity, code: "password_too_easy"}},
	{context.DeadlineExceeded, problem{status: http.StatusServiceUnavailable, code: "server_busy"}},
	{context.Canceled, problem{status: http.StatusServiceUnavailable, code: "server_busy"}},
}

var conflicts = []locked.Refusal{locked.OrderBad, locked.ListMissing, locked.ListFork, locked.Fork}

func (p problem) Error() string {
	return p.code
}

func (p problem) body() problemBody {
	return problemBody{Code: p.code, RetryAfterSeconds: int64(math.Ceil(p.wait.Seconds()))}
}

func problemOf(err error) (problem, bool) {
	var known problem
	if errors.As(err, &known) {
		return known, true
	}
	var wait account.WaitError
	if errors.As(err, &wait) {
		return problem{status: http.StatusTooManyRequests, code: wait.Code, wait: wait.Wait}, true
	}
	var ended account.SessionEndedError
	if errors.As(err, &ended) {
		return problem{status: http.StatusUnauthorized, code: ended.Reason}, true
	}
	var refusal locked.Refusal
	if errors.As(err, &refusal) {
		status := http.StatusUnprocessableEntity
		if slices.Contains(conflicts, refusal) {
			status = http.StatusConflict
		}
		return problem{status: status, code: string(refusal)}, true
	}
	for _, item := range problems {
		if errors.Is(err, item.err) {
			return item.problem, true
		}
	}
	return errServer, false
}
