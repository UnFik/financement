package httpapi

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"financement/server/internal/account"
)

type dataType string

type route struct {
	pattern  string
	data     dataType
	session  bool
	check    func(context.Context, account.Session) error
	size     int64
	repeatOf string
	handle   func(*call) (answer, error)
}

type call struct {
	request *http.Request
	body    []byte
	session account.Session
}

type answer struct {
	status int
	body   any
}

type handler struct {
	service *account.Service
	limits  limits
	log     requestLog
}

func newHandler(service *account.Service, routes []route, limits limits, log requestLog) http.Handler {
	mux := http.NewServeMux()
	h := handler{service: service, limits: limits, log: log}
	for _, item := range routes {
		mux.Handle(item.pattern, h.serve(item))
	}
	mux.Handle("/", h.serve(route{
		pattern: "unknown",
		handle:  func(*call) (answer, error) { return answer{}, errNotFound },
	}))
	return mux
}

func (h handler) serve(item route) http.Handler {
	return http.HandlerFunc(func(response http.ResponseWriter, request *http.Request) {
		entry := h.log.start(item.pattern)
		recorder := &recorder{ResponseWriter: response}
		defer func() {
			if value := recover(); value != nil {
				entry.failed(value)
				if recorder.status == 0 {
					write(recorder, answer{status: errServer.status, body: errServer.body()})
				}
			}
			entry.end(recorder.status, recorder.size)
		}()
		result, err := h.answer(item, recorder, request)
		var ended account.SessionEndedError
		if errors.As(err, &ended) && ended.Reason == item.repeatOf {
			result, err = answer{status: http.StatusNoContent}, nil
		}
		if err != nil {
			known, expected := problemOf(err)
			if !expected {
				entry.failed(err)
			}
			if known.wait > 0 {
				recorder.Header().Set("Retry-After", strconv.FormatInt(known.body().RetryAfterSeconds, 10))
			}
			if known.status == http.StatusUnauthorized {
				recorder.Header().Set("WWW-Authenticate", "Bearer")
			}
			if known == errBodyTooSlow || known == errBodyTooLarge {
				recorder.Header().Set("Connection", "close")
			}
			result = answer{status: known.status, body: known.body()}
		}
		write(recorder, result)
	})
}

func (h handler) answer(item route, response http.ResponseWriter, request *http.Request) (answer, error) {
	control := http.NewResponseController(response)
	if err := control.SetReadDeadline(time.Now().Add(h.limits.body)); err != nil {
		return answer{}, err
	}
	var session account.Session
	if item.session {
		found, err := h.findSession(request)
		if err != nil {
			return answer{}, err
		}
		session = found
		if item.check != nil {
			if err := h.checkSession(request, item, session); err != nil {
				return answer{}, err
			}
		}
	}
	body, err := h.readBody(response, request, max(item.size, h.limits.bodySize))
	if err != nil {
		return answer{}, err
	}
	if err := control.SetReadDeadline(time.Time{}); err != nil {
		return answer{}, err
	}
	if err := control.SetWriteDeadline(time.Now().Add(h.limits.answer)); err != nil {
		return answer{}, err
	}
	ctx, cancel := context.WithTimeout(request.Context(), h.limits.answer)
	defer cancel()
	return item.handle(&call{request: request.WithContext(ctx), body: body, session: session})
}

func (h handler) findSession(request *http.Request) (account.Session, error) {
	scheme, token, _ := strings.Cut(request.Header.Get("Authorization"), " ")
	if !strings.EqualFold(scheme, "Bearer") || token == "" {
		return account.Session{}, errSessionRequired
	}
	accountID, _ := base64.RawURLEncoding.DecodeString(request.Header.Get("Account-Id"))
	ctx, cancel := context.WithTimeout(request.Context(), h.limits.answer)
	defer cancel()
	return h.service.FindSession(ctx, token, accountID)
}

func (h handler) checkSession(request *http.Request, item route, session account.Session) error {
	ctx, cancel := context.WithTimeout(request.Context(), h.limits.answer)
	defer cancel()
	return item.check(ctx, session)
}

func (h handler) readBody(response http.ResponseWriter, request *http.Request, size int64) ([]byte, error) {
	body, err := io.ReadAll(http.MaxBytesReader(response, request.Body, size))
	var tooLarge *http.MaxBytesError
	switch {
	case errors.As(err, &tooLarge):
		return nil, errBodyTooLarge
	case errors.Is(err, os.ErrDeadlineExceeded):
		return nil, errBodyTooSlow
	case err != nil:
		return nil, errBodyNotCorrect
	}
	return body, nil
}

func decode[T any](c *call) (T, error) {
	var value T
	kind, _, err := mime.ParseMediaType(c.request.Header.Get("Content-Type"))
	if err != nil || kind != "application/json" {
		return value, errBodyNotJSON
	}
	if err := json.Unmarshal(c.body, &value); err != nil {
		return value, errBodyNotCorrect
	}
	return value, nil
}

func write(response http.ResponseWriter, result answer) {
	header := response.Header()
	header.Set("Cache-Control", "no-store")
	header.Set("X-Content-Type-Options", "nosniff")
	if result.body == nil {
		response.WriteHeader(result.status)
		return
	}
	if page, isFile := result.body.(file); isFile {
		header.Set("Content-Type", page.kind)
		header.Set("Content-Security-Policy", pagePolicy)
		header.Set("Referrer-Policy", "no-referrer")
		response.WriteHeader(result.status)
		_, _ = response.Write(page.content)
		return
	}
	content, err := json.Marshal(result.body)
	if err != nil {
		panic(err)
	}
	header.Set("Content-Type", "application/json")
	response.WriteHeader(result.status)
	_, _ = response.Write(content)
}
