package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"strings"
	"sync"
	"testing"
	"time"
)

type safeBuffer struct {
	mutex sync.Mutex
	text  bytes.Buffer
}

func (b *safeBuffer) Write(content []byte) (int, error) {
	b.mutex.Lock()
	defer b.mutex.Unlock()
	return b.text.Write(content)
}

func (b *safeBuffer) String() string {
	b.mutex.Lock()
	defer b.mutex.Unlock()
	return b.text.String()
}

type running struct {
	address string
	log     *safeBuffer
	stop    func() error
}

func startRoutes(t *testing.T, routes []route, limits limits) running {
	t.Helper()
	log := &safeBuffer{}
	return startServer(t, newServer(nil, routes, limits, slog.New(slog.NewJSONHandler(log, nil))), log)
}

func startServer(t *testing.T, server *Server, log *safeBuffer) running {
	t.Helper()
	listener, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() { done <- server.Serve(ctx, listener) }()
	stop := sync.OnceValue(func() error {
		cancel()
		return <-done
	})
	t.Cleanup(func() {
		if err := stop(); err != nil {
			t.Error(err)
		}
	})
	return running{address: listener.Addr().String(), log: log, stop: stop}
}

func echoRoute(received chan<- string) route {
	return route{pattern: "POST /v1/echo/{id}", handle: func(c *call) (answer, error) {
		value, err := decode[map[string]string](c)
		if err != nil {
			return answer{}, err
		}
		if received != nil {
			received <- value["text"]
		}
		return answer{status: http.StatusOK, body: value}, nil
	}}
}

func post(t *testing.T, url, kind, body string) (int, string) {
	t.Helper()
	response, err := http.Post(url, kind, strings.NewReader(body))
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	content, err := io.ReadAll(response.Body)
	if err != nil {
		t.Fatal(err)
	}
	return response.StatusCode, string(content)
}

func TestBodyIsRefused(t *testing.T) {
	server := startRoutes(t, []route{echoRoute(nil)}, defaultLimits)
	url := "http://" + server.address + "/v1/echo/1"
	cases := []struct {
		name, kind, body, want string
		status                 int
	}{
		{"largest body", "application/json", `{"text":"` + strings.Repeat("a", 64<<10-11) + `"}`, "aaa", 200},
		{"one byte more", "application/json", `{"text":"` + strings.Repeat("a", 64<<10-10) + `"}`, `{"code":"body_too_large"}`, 413},
		{"text", "text/plain", `{}`, `{"code":"body_not_json"}`, 415},
		{"broken", "application/json", `{"text":`, `{"code":"body_not_correct"}`, 400},
		{"two values", "application/json", `{}{}`, `{"code":"body_not_correct"}`, 400},
		{"empty", "application/json", ``, `{"code":"body_not_correct"}`, 400},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			status, body := post(t, url, test.kind, test.body)
			if status != test.status || !strings.Contains(body, test.want) {
				t.Fatalf("got %d and %.80s", status, body)
			}
		})
	}
}

func TestSlowRequestIsRefused(t *testing.T) {
	short := defaultLimits
	short.headers, short.body = 300*time.Millisecond, 300*time.Millisecond
	server := startRoutes(t, []route{echoRoute(nil)}, short)
	cases := []struct{ name, start, want string }{
		{"slow body", "POST /v1/echo/1 HTTP/1.1\r\nHost: test\r\nContent-Type: application/json\r\nContent-Length: 50\r\n\r\n{", "body_too_slow"},
		{"slow headers", "POST /v1/echo/1 HTTP/1.1\r\nHost: te", ""},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			connection, err := net.Dial("tcp4", server.address)
			if err != nil {
				t.Fatal(err)
			}
			defer connection.Close()
			if err := connection.SetDeadline(time.Now().Add(5 * time.Second)); err != nil {
				t.Fatal(err)
			}
			if _, err := io.WriteString(connection, test.start); err != nil {
				t.Fatal(err)
			}
			content, err := io.ReadAll(connection)
			if err != nil {
				t.Fatal(err)
			}
			if !strings.Contains(string(content), test.want) || strings.Contains(string(content), "200 OK") {
				t.Fatalf("got %s", content)
			}
		})
	}
}

func TestDefaultLimits(t *testing.T) {
	server := New(nil, nil, slog.New(slog.DiscardHandler))
	if server.http.ReadHeaderTimeout != 5*time.Second || defaultLimits.body != 15*time.Second || defaultLimits.answer != 30*time.Second || defaultLimits.bodySize != 65536 {
		t.Fatal("the limits are different from the design")
	}
}

func TestUnknownRoute(t *testing.T) {
	server := startRoutes(t, []route{echoRoute(nil)}, defaultLimits)
	for _, path := range []string{"/", "/v1/other", "/v1/echo"} {
		status, body := post(t, "http://"+server.address+path, "application/json", `{}`)
		if status != 404 || body != `{"code":"not_found"}` {
			t.Errorf("%s gives %d and %s", path, status, body)
		}
	}
	response, err := http.Get("http://" + server.address + "/v1/echo/1")
	if err != nil {
		t.Fatal(err)
	}
	response.Body.Close()
	if response.StatusCode != 404 {
		t.Errorf("a different method gives %d", response.StatusCode)
	}
}

func TestLogHasNoContent(t *testing.T) {
	routes := []route{
		echoRoute(nil),
		{pattern: "POST /v1/error/{id}", handle: func(c *call) (answer, error) {
			return answer{}, fmt.Errorf("store %s: %w", c.body, errors.New(string(c.body)))
		}},
		{pattern: "POST /v1/panic/{id}", handle: func(c *call) (answer, error) { panic(string(c.body)) }},
	}
	server := startRoutes(t, routes, defaultLimits)
	for _, path := range []string{"echo", "error", "panic", "unknown"} {
		request, err := http.NewRequest("POST", "http://"+server.address+"/v1/"+path+"/secret-id?text=secret-query", strings.NewReader(`{"text":"sari@example.com secret-body"}`))
		if err != nil {
			t.Fatal(err)
		}
		request.Header.Set("Content-Type", "application/json")
		request.Header.Set("Authorization", "Bearer secret-header")
		request.Header.Set("User-Agent", "secret-agent")
		response, err := http.DefaultClient.Do(request)
		if err != nil {
			t.Fatal(err)
		}
		body, err := io.ReadAll(response.Body)
		response.Body.Close()
		if err != nil {
			t.Fatal(err)
		}
		if (path == "error" || path == "panic") && (response.StatusCode != 500 || string(body) != `{"code":"server_error"}`) {
			t.Errorf("%s gives %d and %s", path, response.StatusCode, body)
		}
	}
	if err := server.stop(); err != nil {
		t.Fatal(err)
	}
	log := server.log.String()
	for _, secret := range []string{"secret", "sari", "example.com", "127.0.0.1"} {
		if strings.Contains(log, secret) {
			t.Errorf("the log has %s: %s", secret, log)
		}
	}
	permitted := map[string]bool{"time": true, "level": true, "msg": true, "request": true, "route": true, "status": true, "duration_ms": true, "size": true, "kind": true, "code": true}
	lines := strings.Split(strings.TrimSpace(log), "\n")
	if len(lines) != 6 {
		t.Fatalf("the log has %d lines: %s", len(lines), log)
	}
	for _, line := range lines {
		var fields map[string]any
		if err := json.Unmarshal([]byte(line), &fields); err != nil {
			t.Fatal(err)
		}
		for name := range fields {
			if !permitted[name] {
				t.Errorf("the log has the field %s", name)
			}
		}
	}
}

func TestStopCompletesAnOpenRequest(t *testing.T) {
	started, finish := make(chan struct{}), make(chan struct{})
	slow := route{pattern: "POST /v1/slow", handle: func(c *call) (answer, error) {
		close(started)
		<-finish
		if err := c.request.Context().Err(); err != nil {
			return answer{}, err
		}
		return answer{status: http.StatusOK, body: map[string]string{}}, nil
	}}
	server := startRoutes(t, []route{slow}, defaultLimits)
	result := make(chan string, 1)
	go func() {
		response, err := http.Post("http://"+server.address+"/v1/slow", "application/json", strings.NewReader(`{}`))
		if err != nil {
			result <- err.Error()
			return
		}
		response.Body.Close()
		result <- response.Status
	}()
	<-started
	stopped := make(chan error, 1)
	go func() { stopped <- server.stop() }()
	select {
	case <-stopped:
		t.Fatal("the server did not wait for the open request")
	case <-time.After(100 * time.Millisecond):
	}
	close(finish)
	if got := <-result; got != "200 OK" {
		t.Fatalf("got %s", got)
	}
	if err := <-stopped; err != nil {
		t.Fatal(err)
	}
}
