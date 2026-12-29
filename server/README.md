# Financement server

This program keeps the accounts of Financement. The synced data comes later. The server listens only on `127.0.0.1`, writes each email to a local folder and uses no external service. Use it with sample data only.

The requests and answers for the app are in [docs/api.md](docs/api.md).

## Start

You need Go 1.27.5 or a later 1.27 version. The settings, the key, the data and the emails must be outside a Git repository.

1. Make the folders and the key:

   ```sh
   umask 077
   mkdir -p ~/financement-server/keys
   od -An -tx1 -N32 /dev/urandom | tr -d ' \n' > ~/financement-server/keys/server.key
   ```

2. Copy `config.example.json` to `~/financement-server/config.json`. Replace `/absolute/path` with the path of your home folder.

3. Start the server from the folder `server`:

   ```sh
   go run ./cmd/financement-server serve -config ~/financement-server/config.json
   ```

4. Stop it with Ctrl+C. The server completes the open requests first.

Do not lose the key. Without it, nobody can open the data. The server does not start with a different key.

## Connect a phone or an emulator

```sh
adb reverse tcp:8787 tcp:8787
```

The app then uses `http://127.0.0.1:8787`. The links in the emails also work on this phone.

All phones that use `adb reverse` have the same network address. Together, they can make 10 new accounts in one hour. A new start of the server sets this count to zero.

## Settings

| Name | Value |
|---|---|
| `listen` | `127.0.0.1` and a port |
| `base_url` | The start of each link in an email |
| `data_folder` | The folder for `server.db` and `removals.db`. Both files are encrypted |
| `key_file` | A file with 64 hexadecimal characters and permission `0600`, outside `data_folder` |
| `mail.kind` | `folder`. The server does not start with a different value |
| `mail.folder` | The folder for the emails. Each email is one `.eml` file |

## Check

```sh
./check.sh
```

The script runs the format check, `go vet`, `sqlc diff`, `govulncheck` and `go test -race`. The race test needs a C compiler. `govulncheck` gets the list of known problems from the internet.

## Change the database

1. Add one file to `internal/store/migrations`. Do not change a file that is in use.
2. Change the queries in `internal/store/queries`.
3. Run `go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.32.0 generate`.

`internal/removals` has its own migrations and queries.

## The list of easy passwords

`internal/password/easy.txt` is our own small list. It has words and sequences that people use frequently. It has no data from another list.
