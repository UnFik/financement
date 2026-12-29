package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"financement/server/internal/backup"
	"financement/server/internal/config"
	"financement/server/internal/contenttest"
)

type search struct {
	Settings string   `json:"settings"`
	Logs     []string `json:"logs"`
	Identity string   `json:"identity"`
	Present  []string `json:"present"`
	Absent   []string `json:"absent"`
}

func (s search) run(t *testing.T) []string {
	t.Helper()
	settings, err := config.Read(s.Settings)
	if err != nil {
		t.Fatal(err)
	}
	keys, err := config.ReadKeys(settings.KeyFile)
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Present) == 0 || len(s.Absent) == 0 {
		t.Fatal("the search needs texts for present and for absent")
	}
	for _, text := range slices.Concat(s.Present, s.Absent) {
		if len(text) < 4 {
			t.Fatalf("%q is too short for a search", text)
		}
	}
	databases := func(folder string) []byte {
		return slices.Concat(
			contenttest.Values(t, contenttest.Open(t, filepath.Join(folder, "server.db"), keys.Database)),
			contenttest.Values(t, contenttest.Open(t, filepath.Join(folder, "removals.db"), keys.Removals)),
		)
	}
	open := map[string][]byte{"the database": databases(settings.DataFolder)}
	if s.Identity != "" {
		options, err := restoreOptions(settings, restoreFlags{identity: s.Identity}, keys)
		if err != nil {
			t.Fatal(err)
		}
		options.Target = filepath.Join(t.TempDir(), "restored")
		if _, err := backup.Restore(context.Background(), options); err != nil {
			t.Fatal(err)
		}
		open["the backup"] = databases(options.Target)
	}
	var problems []string
	for name, content := range open {
		for _, text := range s.Present {
			if !contenttest.Has(content, text) {
				problems = append(problems, fmt.Sprintf("%s does not have %q", name, text))
			}
		}
		for _, text := range s.Absent {
			if contenttest.Has(content, text) {
				problems = append(problems, fmt.Sprintf("%s has %q", name, text))
			}
		}
	}
	paths := slices.Clone(s.Logs)
	folders := []string{settings.DataFolder}
	if settings.Backup != nil {
		folders = append(folders, settings.Backup.Folder)
	}
	for _, folder := range folders {
		err := filepath.WalkDir(folder, func(path string, entry os.DirEntry, err error) error {
			if err == nil && entry.Type().IsRegular() {
				paths = append(paths, path)
			}
			return err
		})
		if err != nil {
			t.Fatal(err)
		}
	}
	for _, path := range paths {
		content, err := os.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
		for _, text := range slices.Concat(s.Present, s.Absent) {
			if contenttest.Has(content, text) {
				problems = append(problems, fmt.Sprintf("the file %s has %q", filepath.Base(path), text))
			}
		}
	}
	slices.Sort(problems)
	return problems
}

func TestSearchOfALocalServer(t *testing.T) {
	path := os.Getenv("FINANCEMENT_SEARCH")
	if path == "" {
		t.Skip("FINANCEMENT_SEARCH does not name a file")
	}
	content, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	var s search
	if err := json.Unmarshal(content, &s); err != nil {
		t.Fatal(err)
	}
	for _, problem := range s.run(t) {
		t.Error(problem)
	}
}

func TestTheSearchOfALocalServerFindsText(t *testing.T) {
	server, private := newBackupServer(t)
	server.addAccount(t, "sari@example.com")
	if _, err := server.command("backup"); err != nil {
		t.Fatal(err)
	}
	log := filepath.Join(server.folder, "server.log")
	if err := os.WriteFile(log, []byte(`{"msg":"started"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	s := search{Settings: server.config, Logs: []string{log}, Identity: private, Present: []string{"sari@example.com"}, Absent: []string{"gajah minum teh di atap", "Bakso"}}
	if problems := s.run(t); len(problems) != 0 {
		t.Fatalf("got %q", problems)
	}
	if err := os.WriteFile(log, []byte("Bakso sari@example.com"), 0o600); err != nil {
		t.Fatal(err)
	}
	s.Present, s.Absent = append(s.Present, "not there"), append(s.Absent, "sari@")
	want := []string{
		`the backup does not have "not there"`, `the backup has "sari@"`, `the database does not have "not there"`, `the database has "sari@"`,
		`the file server.log has "Bakso"`, `the file server.log has "sari@"`, `the file server.log has "sari@example.com"`,
	}
	if problems := s.run(t); !slices.Equal(problems, want) {
		t.Fatalf("got %s", strings.Join(problems, "\n"))
	}
}
