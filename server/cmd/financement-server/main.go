package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"net"
	"os"
	"os/signal"
	"path/filepath"
	"sync"
	"syscall"
	"time"

	"financement/server/internal/account"
	"financement/server/internal/config"
	"financement/server/internal/copies"
	"financement/server/internal/failure"
	"financement/server/internal/httpapi"
	"financement/server/internal/mail"
	"financement/server/internal/removals"
	"financement/server/internal/store"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx, os.Args[1:], os.Stderr); err != nil {
		fmt.Fprintln(os.Stderr, "financement-server:", err)
		os.Exit(1)
	}
}

func run(ctx context.Context, arguments []string, output io.Writer) error {
	if len(arguments) == 0 || arguments[0] != "serve" {
		return errors.New("use: financement-server serve -config <file>")
	}
	flags := flag.NewFlagSet("serve", flag.ContinueOnError)
	flags.SetOutput(output)
	path := flags.String("config", "", "the settings file")
	if err := flags.Parse(arguments[1:]); err != nil {
		return err
	}
	settings, err := config.Read(*path)
	if err != nil {
		return err
	}
	return serve(ctx, settings, slog.New(slog.NewJSONHandler(output, nil)))
}

func serve(ctx context.Context, settings config.Settings, log *slog.Logger) (err error) {
	keys, err := config.ReadKeys(settings.KeyFile)
	if err != nil {
		return err
	}
	data, err := store.Open(ctx, filepath.Join(settings.DataFolder, "server.db"), keys.Database)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, data.Close()) }()
	removed, err := removals.Open(ctx, filepath.Join(settings.DataFolder, "removals.db"), keys.Removals)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, removed.Close()) }()
	letters, err := mail.OpenFolder(settings.Mail.Folder)
	if err != nil {
		return err
	}
	accounts := account.New(account.Options{
		Store:    data,
		Removals: removed,
		LimitKey: keys.Limits,
		Mail:     letters,
		BaseURL:  settings.BaseURL,
		Now:      time.Now,
		Failed: func(err error) {
			kind, code := failure.Kind(err)
			log.Error("failure", "kind", kind, "code", code)
		},
	})
	if err := accounts.FinishRemovals(ctx); err != nil {
		return err
	}
	locked := copies.New(copies.Options{Store: data, Accounts: accounts, Removals: removed, Now: time.Now})
	if err := locked.FinishRemovals(ctx); err != nil {
		return err
	}
	if err := accounts.DeleteOld(ctx); err != nil {
		return err
	}
	listener, err := net.Listen("tcp4", settings.Listen)
	if err != nil {
		return fmt.Errorf("listen: %w", err)
	}
	workContext, stopWork := context.WithCancel(context.WithoutCancel(ctx))
	var work sync.WaitGroup
	work.Go(func() { accounts.Work(workContext) })
	defer work.Wait()
	defer stopWork()
	log.Info("started")
	if err := httpapi.New(accounts, locked, log).Serve(ctx, listener); err != nil {
		return err
	}
	log.Info("stopped")
	return nil
}
