#!/bin/sh
set -eu
cd "$(dirname "$0")"

unformatted=$("$(go env GOROOT)/bin/gofmt" -l cmd internal)
if [ -n "$unformatted" ]; then
  echo "These files need gofmt:"
  echo "$unformatted"
  exit 1
fi

go vet ./...
${SQLC:-go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.32.0} diff
${GOVULNCHECK:-go run golang.org/x/vuln/cmd/govulncheck@v1.11.0} ./...
go test -race ./...
