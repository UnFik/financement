package httpapi

import (
	"embed"
	"net/http"
)

const pagePolicy = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"

//go:embed web
var webFiles embed.FS

type file struct {
	kind    string
	content []byte
}

func pageRoutes() []route {
	const (
		html   = "text/html; charset=utf-8"
		script = "text/javascript; charset=utf-8"
		style  = "text/css; charset=utf-8"
	)
	return []route{
		pageRoute("GET /email-proof", "email-proof.html", html),
		pageRoute("GET /password-reset", "password-reset.html", html),
		pageRoute("GET /web/email-proof.js", "email-proof.js", script),
		pageRoute("GET /web/password-reset.js", "password-reset.js", script),
		pageRoute("GET /web/page.js", "page.js", script),
		pageRoute("GET /web/page.css", "page.css", style),
	}
}

func pageRoute(pattern, name, kind string) route {
	content, err := webFiles.ReadFile("web/" + name)
	if err != nil {
		panic(err)
	}
	return route{pattern: pattern, data: dataNone, handle: func(*call) (answer, error) {
		return answer{status: http.StatusOK, body: file{kind: kind, content: content}}, nil
	}}
}
