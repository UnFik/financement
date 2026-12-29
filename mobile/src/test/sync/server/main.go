package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	"filippo.io/age"

	"financement/server/internal/config"
	"financement/server/internal/store"
)

func main() {
	if err := run(context.Background(), os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, "sync-test-tool:", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, arguments []string) error {
	if len(arguments) == 3 && arguments[0] == "keys" {
		return makeKeys(arguments[1], arguments[2])
	}
	if len(arguments) == 3 && (arguments[0] == "change" || arguments[0] == "read") {
		return useStore(ctx, arguments[0], arguments[1], arguments[2])
	}
	return errors.New("use: keys <private file> <public file>, or change|read <settings file> <SQL>")
}

func makeKeys(private, public string) error {
	identity, err := age.GenerateHybridIdentity()
	if err != nil {
		return err
	}
	if err := os.WriteFile(private, []byte(identity.String()+"\n"), 0o600); err != nil {
		return err
	}
	return os.WriteFile(public, []byte(identity.Recipient().String()+"\n"), 0o600)
}

func useStore(ctx context.Context, command, path, statement string) (err error) {
	settings, err := config.Read(path)
	if err != nil {
		return err
	}
	keys, err := config.ReadKeys(settings.KeyFile)
	if err != nil {
		return err
	}
	data, err := store.Open(ctx, filepath.Join(settings.DataFolder, "server.db"), keys.Database)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, data.Close()) }()
	if command == "read" {
		rows, err := data.ReadRows(ctx, statement)
		if err != nil {
			return err
		}
		return json.NewEncoder(os.Stdout).Encode(rows)
	}
	total, err := data.Change(ctx, statement)
	if err != nil {
		return err
	}
	fmt.Println(total)
	return nil
}
