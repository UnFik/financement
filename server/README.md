# Financement server

This program keeps the accounts of Financement and the locked copy of the data. It cannot read the locked data. The server listens only on `127.0.0.1`, writes each email to a local folder and uses no external service. Use it with sample data only.

The requests and answers for the app are in [docs/api.md](docs/api.md).

## Start

You need Linux or macOS, Git and Go 1.27.5 or a later 1.27 version. The settings, the keys, the data, the emails and the backups must be outside a Git repository. These steps use `~/financement-server`. Do steps 1 to 5 in one terminal, from the folder `server` of the repository.

1. Make the folder and the key of the server:

   ```sh
   umask 077
   mkdir -p ~/financement-server/keys
   od -An -tx1 -N32 /dev/urandom | tr -d ' \n' > ~/financement-server/keys/server.key
   ```

2. Make the two keys of the backups. The public key locks a backup. Only the private key opens it.

   ```sh
   go run filippo.io/age/cmd/age-keygen@v1.4.0 -o ~/financement-server/keys/backup-private.key
   go run filippo.io/age/cmd/age-keygen@v1.4.0 -y -o ~/financement-server/keys/backup-public.key ~/financement-server/keys/backup-private.key
   ```

   The first command shows the public key. It is long, and it is not a secret.

3. Make the settings:

   ```sh
   sed "s|/absolute/path|$HOME|" config.example.json > ~/financement-server/config.json
   ```

4. Make the program. Do this again after each change of the code.

   ```sh
   go build -o ~/financement-server/financement-server ./cmd/financement-server
   ```

5. Start the server:

   ```sh
   ~/financement-server/financement-server serve -config ~/financement-server/config.json
   ```

   The line with `"msg":"started"` shows that the server is ready. Let this terminal stay open. Use a second terminal in the same folder for the next sections.

To stop the server later, press Ctrl+C in the first terminal. The server completes the open requests first.

Do not lose `server.key`. Without it, nobody can open the data. The server does not start with a different key.

## Try the server

Make a sample account:

```sh
curl -i http://127.0.0.1:8787/v1/accounts -H 'Content-Type: application/json' \
  -d '{"email":"sari@example.com","password":"gajah minum teh di atap"}'
```

The answer starts with `HTTP/1.1 201 Created`. It also has a session. With this session, a person can use the account.

## Read the emails

The server sends no real email. Each email is one file in `~/financement-server/mail`. The newest file is the last one. Show it with:

```sh
cat "$(ls ~/financement-server/mail/*.eml | tail -n 1)"
```

Open the link of the email in the browser of the computer. On a phone, open it after the steps of the next section. A link that proves the email works for 24 hours. A link for a new password works one time, for 1 hour. Delete the files of old emails yourself.

## Connect a phone or an emulator

1. Install `adb`. It is a part of the Android SDK Platform Tools.
2. On a phone, turn on "USB debugging" in the developer options. Connect the phone with a cable and accept the computer on the phone. An emulator needs no cable.
3. Make sure that `adb devices` shows the phone with the word `device`.
4. Connect the port of the phone with the port of the computer:

   ```sh
   adb reverse tcp:8787 tcp:8787
   ```

   With more than one phone, do this for each phone with `adb -s <name of the phone> reverse tcp:8787 tcp:8787`.
5. Open `http://127.0.0.1:8787/v1/account` in the browser of the phone. The text `session_required` shows that the phone reaches the server.

Do step 4 again after you disconnect the cable or start the phone again. The app then uses `http://127.0.0.1:8787`. The links in the emails also work on this phone.

All phones that use `adb reverse` have the same network address. Together, they can make 10 new accounts in one hour. A new start of the server sets this count to zero.

## Back up

While the server runs, it makes one backup each hour. It also makes one at the start, when the newest backup is older than one hour. It keeps the backups of the last 48 hours and one for each day of the last 30 days. It deletes the older ones.

Make a backup now. The server can run at the same time:

```sh
~/financement-server/financement-server backup -config ~/financement-server/config.json
```

Examine the newest backup. This changes nothing:

```sh
~/financement-server/financement-server restore-check -config ~/financement-server/config.json \
  -identity ~/financement-server/keys/backup-private.key
```

- Copy `backup-private.key` to a different, safe place, for example a USB drive in a drawer. With only the backups and this key, you can get the server back. Without this key, nobody can open a backup.
- On a server with real data, do not keep the private key on the same computer.
- The folder of the backups has one folder for each `server.key`. The backups are files with the time in UTC in the name. `removals.db.age` has the newest list of the deletions. `server.key.age` is the locked key of the server.
- A copy on the same disk does not help when the disk breaks. Copy the folder `backup` to a different disk.

## Restore

A restore makes a new data folder. It does not change the old one.

1. Stop the server with Ctrl+C.
2. Restore the newest backup into a new folder. The folder must not exist. For the next restore, use a different name.

   ```sh
   ~/financement-server/financement-server restore -config ~/financement-server/config.json \
     -identity ~/financement-server/keys/backup-private.key \
     -to ~/financement-server/data-restored
   ```

   For a different backup, add `-backup` and the path of a file with a time in its name.
3. Read the numbers of accounts, copies and changes. Compare them with the numbers of `restore-check`. The restore does not count accounts and copies that a user deleted after the backup.
4. Set `data_folder` in `~/financement-server/config.json` to the new folder. Use the full path that the command shows, for example `"data_folder": "/home/sari/financement-server/data-restored"`.
5. Start the server.
6. When all is correct, delete the old data folder yourself.

After the restore:

- Accounts from after the backup are gone. These people make a new account.
- When a person changed the password after the backup, the old password does not work. The person asks for a new password.
- Deleted accounts and copies do not come back. The server uses the deletions of the old data folder and of the newest backup.
- The phones send their missing changes again.
- When a phone made a new recovery code or removed a phone after the backup, the server gives no data key until a phone sends the newer list.
- Links in emails from before the restore do not work.

### Restore on a new computer

You need the folder `backup` and the file `backup-private.key`. Do not make a new `server.key` and do not make new backup keys.

1. In the folder `server` of the repository, make the folder of the keys:

   ```sh
   umask 077
   mkdir -p ~/financement-server/keys
   ```

2. Copy `backup-private.key` to `~/financement-server/keys` and the folder `backup` to `~/financement-server`.
3. Make the public key again:

   ```sh
   go run filippo.io/age/cmd/age-keygen@v1.4.0 -y -o ~/financement-server/keys/backup-public.key ~/financement-server/keys/backup-private.key
   ```

4. Do steps 3 and 4 of "Start".
5. Do steps 2 to 5 of "Restore". The restore writes `server.key` from the backup.

The changes and the deletions after the last backup are then lost. An account that a person deleted after the last backup comes back.

## Settings

| Name | Value |
|---|---|
| `listen` | `127.0.0.1` and a port |
| `base_url` | The start of each link in an email |
| `data_folder` | The folder for `server.db` and `removals.db`. Both files are encrypted |
| `key_file` | A file with 64 hexadecimal characters and permission `0600`, outside `data_folder` and `backup.folder` |
| `mail.kind` | `folder`. The server does not start with a different value |
| `mail.folder` | The folder for the emails. Each email is one `.eml` file |
| `backup.folder` | The folder for the backups, outside `data_folder`. Without `backup`, the server makes no backup and writes a warning |
| `backup.public_key_file` | The public key of the backups, in the post-quantum form of `age` |

## Check

```sh
./check.sh
```

The script runs the format check, `go vet`, `sqlc diff`, `govulncheck` and `go test -race`. The race test needs a C compiler. `govulncheck` gets the list of known problems from the internet.

### Search for readable text

This search opens the database and the newest backup, and reads each value. It fails when it finds a text that must be locked, or when it does not find a control text. Use it after the app sent sample data.

1. Stop the server with Ctrl+C. Start it again with a log file, and use the app:

   ```sh
   ~/financement-server/financement-server serve -config ~/financement-server/config.json 2>&1 | tee -i ~/financement-server/server.log
   ```

2. Write the file `~/financement-server/search.json`. Replace `/absolute/path` with the path of your home folder:

   ```json
   {
     "settings": "/absolute/path/financement-server/config.json",
     "identity": "/absolute/path/financement-server/keys/backup-private.key",
     "logs": ["/absolute/path/financement-server/server.log"],
     "present": ["sari@example.com"],
     "absent": ["Bakso", "gajah minum teh di atap"]
   }
   ```

   `present` has texts that the database must have, such as the email of the account. `absent` has the names, notes, amounts, password, recovery code and session that you used. Each text has 4 bytes or more. `logs` and `identity` are optional. This file has secrets. Give it permission `0600` with `chmod 600`, and delete it after the search.
3. Make a backup.
4. Run the search from the folder `server`:

   ```sh
   FINANCEMENT_SEARCH=~/financement-server/search.json go test -count=1 -v -run TestSearchOfALocalServer ./cmd/financement-server
   ```

   `--- PASS` shows that the search found no text of `absent`. `--- SKIP` shows that the search did not run.

## Change the database

1. Add one file to `internal/store/migrations`. Do not change a file that is in use.
2. Change the queries in `internal/store/queries`.
3. Run `go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.32.0 generate`.

`internal/removals` has its own migrations and queries.

## The list of easy passwords

`internal/password/easy.txt` is our own small list. It has words and sequences that people use frequently. It has no data from another list.
