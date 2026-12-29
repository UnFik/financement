# API of the server

This is the contract between the app and the server. The first part is for the account. The second part, "The locked copy", is for the synced data. `design.md` of the change `add-account-and-sync` gives the exact bytes of the locked data.

## Rules

- Each path starts with `/v1`. A body is JSON with `Content-Type: application/json`. The largest body is 64 KiB. For `POST /v1/copy/changes` and `POST /v1/copy/keys` it is 2 MiB.
- Tokens and ids are base64url text without padding. Use them as they are. An id has 16 bytes, so its text has 22 characters.
- Locked bytes, keys, hashes and signatures are normal base64 text with padding.
- A request with a session has these headers:

  | Header | Value |
  |---|---|
  | `Authorization` | `Bearer <session>` |
  | `Account-Id` | The `account_id` of the account. The server uses it only to tell that the account is deleted |

- An answer with status 202 or 204 has no body.
- An error has a fixed code: `{"code":"too_many_passwords","retry_after_seconds":840}`. The field `retry_after_seconds` is there only when the user must wait. The header `Retry-After` has the same value.
- The app selects its text by the code, not by the status.

## Requests

| Request | Session | Body | Correct answer |
|---|---|---|---|
| `POST /v1/accounts` | no | `email`, `password` | 201, session and account |
| `POST /v1/sessions` | no | `email`, `password` | 201, session and account |
| `GET /v1/account` | yes | | 200, account |
| `DELETE /v1/account` | yes | | 204. Needs the header `Password-Permission` |
| `DELETE /v1/sessions/current` | yes | | 204. Signs out this phone |
| `DELETE /v1/sessions` | yes | | 204. Signs out all phones, also this one |
| `POST /v1/password-checks` | yes | `password`, `purpose`, `phone_id` | 201, permission |
| `POST /v1/email-proofs/links` | yes | | 204. Sends a new proof link |
| `POST /v1/email-proofs` | no | `token` | 204. The email is proved |
| `POST /v1/password-resets` | no | `email` | 202 for each email, with or without an account |
| `POST /v1/password-resets/check` | no | `token` | 204. The link is valid |
| `POST /v1/password-resets/complete` | no | `token`, `password` | 204. The new password is stored |

### Session and account

```json
{
  "session": "43 characters",
  "account": {
    "account_id": "22 characters",
    "email": "sari@example.com",
    "email_proved": false,
    "copy_id": null,
    "list_number": 0,
    "generation": "22 characters"
  }
}
```

- `GET /v1/account` gives only the object `account`.
- `copy_id` is `null` and `list_number` is 0 when the server has no copy.
- `generation` changes only after a restore of the server.
- Keep the session in the secure storage of the phone. The server cannot show it again.

### Permission

```json
{ "permission": "43 characters", "expires_at": 1798531800000 }
```

- `purpose` is `delete_account`, `delete_copy`, `add_phone` or `new_keys`. The last two need a session that is connected to a phone in the list. Other sessions get `phone_not_listed`.
- `phone_id` is only for `new_keys`. It is the phone that the user removes. Omit it for a new recovery code without a removal. During the permission, the server refuses new changes of this phone with `phone_held`.
- Wrong passwords of a connected session have their own count for this session. All other sessions use the count of the email.
- `expires_at` is the time in milliseconds since 1970, UTC. The permission is valid for 10 minutes, one time, for this session and this purpose.
- Send it in the header `Password-Permission`.

## Codes

| Code | Status | Meaning |
|---|---|---|
| `email_not_correct` | 422 | The email is not complete |
| `password_too_short` | 422 | Fewer than 15 characters |
| `password_too_long` | 422 | More than 128 characters |
| `password_too_easy` | 422 | Easy to guess |
| `email_has_account` | 409 | A new account is not possible with this email |
| `too_many_accounts` | 429 | 10 new accounts in one hour from this address |
| `sign_in_refused` | 403 | The email or the password is wrong |
| `too_many_passwords` | 429 | 5 wrong passwords. Also for `POST /v1/password-checks` |
| `password_wrong` | 403 | The password is wrong for `POST /v1/password-checks`. The session continues |
| `purpose_not_known` | 400 | The purpose does not exist |
| `phone_not_listed` | 403 | This phone cannot do this step |
| `permission_refused` | 403 | The permission is missing, old, used or for a different step |
| `link_not_valid` | 404 | The link is wrong, old or used |
| `email_proved` | 409 | The email is already proved. A new link is not necessary |
| `too_many_links` | 429 | 3 proof links in one hour, with the one for the new account |
| `session_required` | 401 | The request has no session |
| `session_ended` | 401 | The session is unknown, signed out here, or not used for 180 days |
| `password_changed` | 401 | A reset ended the session |
| `signed_out_everywhere` | 401 | The user signed out all phones |
| `account_deleted` | 401 | The account does not exist. The app must send `Account-Id` to get this code |
| `phone_removed` | 401 | Another phone removed this phone |
| `not_found` | 404 | The path does not exist |
| `body_not_json`, `body_not_correct` | 415, 400 | The body has a wrong type or format |
| `body_too_large`, `body_too_slow` | 413, 408 | The body is over a limit |
| `server_busy` | 503 | Try again later |
| `server_error` | 500 | An error in the server |

A password check gives `sign_in_refused` or `password_wrong` and never 401. Thus only status 401 ends a session on the phone.

The second part has the codes for the locked copy.

## Repeated requests

- **Deletion of the account.** After a lost answer, send the same request again with the same headers. The server gives 204 again.
- **Sign-out.** A repeated request gives a code with status 401. The phone is then signed out.
- **Proof of the email.** The same link gives 204 again during its 24 hours.
- **New password.** A repeated request gives `link_not_valid`, because the first one used the link. The user can try to sign in with the new password.

## Links in the emails

| Email | Link | Valid |
|---|---|---|
| Proof of the email | `<base_url>/email-proof#<token>` | 24 hours |
| New password | `<base_url>/password-reset#<token>` | 1 hour, one time |

- The page for the proof sends the token itself. The app reads `email_proved` again when the user comes back.
- The page for the new password opens the app with `financement://password-reset#<token>`. The app takes the text after `#` as the token, and sends it to `check` and then to `complete`.
- A refused password does not use the link. A new link makes the old one invalid.
- A new password ends all sessions, all links and the wait for wrong passwords. It does not sign the user in.
- Each email gets at most 3 links for a new password in one hour. The answer stays 202.

# The locked copy

One account has at most one copy. The server cannot open the locked bytes. It checks the header, the hashes and the signatures.

| Request | Phone | Body | Correct answer |
|---|---|---|---|
| `POST /v1/copy` | no | list step with entry 1 | 201, `list_number` |
| `DELETE /v1/copy` | no | | 204. Needs the header `Password-Permission` |
| `GET /v1/copy/keys` | no | | 200, list and keys |
| `POST /v1/copy/keys` | see below | list step | 201, `list_number` |
| `PUT /v1/sessions/current/phone` | no | `phone_id`, `signature` | 204. The session is connected |
| `POST /v1/copy/joins` | no | `join_id`, `phone_id`, `sign_key`, `box_key` | 201, `expires_at` |
| `GET /v1/copy/joins/{join_id}` | no | | 200, state of the new phone |
| `POST /v1/copy/changes` | yes | `sends` | 200, `places` |
| `GET /v1/copy/changes?after=&limit=` | yes | | 200, page of changes |
| `POST /v1/copy/repairs` | yes | `places` | 204 |

All these requests need a session. "Phone: yes" means that the session is connected to a phone in the newest list. A session of another phone gets `phone_not_listed`. When there is no copy, the answer is `copy_missing`.

## Start the sync

1. The email must be proved. If it is not, the answer is `email_not_proved`.
2. `POST /v1/copy` with entry 1, the key box of this phone and the key box of the recovery code.
3. `PUT /v1/sessions/current/phone`.
4. `POST /v1/copy/changes`.

The app makes the random `copy` id and puts it in entry 1. The id of a deleted copy gives `copy_deleted`. Use a new id for each start.

## List step

```json
{
  "entries": [{ "entry": "base64", "signature": "base64", "code_signature": "base64 or null" }],
  "key_boxes": [{ "phone_id": "22 characters", "box": "base64" }],
  "code_key_box": "base64 or null",
  "old_keys": [{ "old_number": 1, "new_number": 2, "box": "base64" }],
  "join_id": "22 characters",
  "approval": "base64",
  "phone_id": "22 characters",
  "phone_signature": "base64"
}
```

Omit the fields that a step does not need. An unnecessary key box gives `key_boxes_wrong`.

| Step | Session | Permission | `key_boxes` | `code_key_box` | `old_keys` | Other |
|---|---|---|---|---|---|---|
| Kind 1, `POST /v1/copy` | each | — | this phone | yes | — | |
| Kind 2 with a QR | connected, and it is the signer | `add_phone` | the new phone | — | — | `join_id`, `approval` |
| Kind 2 with the recovery code | each | — | the new phone | — | — | |
| Kind 3 | connected, and it is the signer | `new_keys` | each phone in the new entry | yes | one: the key before | |
| Kind 4 | connected, and it is the signer | — | — | — | — | |
| Newer list after a restore | each | — | each phone in the last entry | yes | all | `phone_id`, `phone_signature` |

- A normal step has exactly one entry. Only the step after a restore has more.
- The answer is `{"list_number": 3}`, the number of the last entry of the step.
- A repeat with an entry that the server already has gets the same answer. It needs no permission.
- An entry of kind 3 can remove only the phone that `phone_id` of the permission names. When the permission has no `phone_id`, the entry cannot remove a phone.
- When two phones change the list at the same time, the second gets `order_bad`. Get the list again and do the step again. The permission of the second phone is still valid.
- Kind 3 ends all sessions of the removed phone with `phone_removed`, and deletes all key boxes of the old key.
- Kind 4 ends all sessions of the phone that leaves. After a lost answer, the repeat gives `session_ended`. The phone is then not in the list.

## List and keys

`GET /v1/copy/keys` gives:

```json
{
  "copy_id": "22 characters",
  "list": [{ "entry": "base64", "signature": "base64", "code_signature": null }],
  "key_box": "base64 or null",
  "code_key_box": "base64 or null",
  "old_keys": [{ "old_number": 1, "new_number": 2, "box": "base64" }],
  "newer_list": null
}
```

- `list` starts with entry 1.
- A connected session gets `key_box`, the current data key for its phone. Other sessions get `code_key_box`, the current data key for the recovery code.
- `newer_list` is `{"number": 5, "hash": "base64"}` when the server is behind the phones. See "After a restore of the server". The two key boxes are then `null`.

## Connect the session

`signature` is Ed25519 with the key of the phone over `label(session) ‖ account ‖ copy ‖ phone ‖ SHA-256(session)`. The hash is over the 32 bytes of the session, thus after the base64url text is decoded.

- Do this after each sign-in and after each new entry that adds this phone.
- The server ends the earlier sessions of the same phone with `session_ended`.
- A repeat gives 204 again.

## New phone with a QR

1. The new phone sends `POST /v1/copy/joins`. `sign_key` is the Ed25519 public key and `box_key` is the X25519 public key. The join is valid for 5 minutes. A repeat with the same values gets the same `expires_at`. The same `join_id` with other values gives `join_exists`.
2. The phone in the list sends its entry with `join_id` and `approval`. The id and the keys in the entry must be those of the join.
3. The new phone reads `GET /v1/copy/joins/{join_id}`:

   ```json
   { "state": "waiting", "expires_at": 1798531800000, "list_number": 0, "approval": null }
   ```

   After step 2, `state` is `accepted`, `list_number` is the number of the new entry and `approval` has 32 bytes. This stays readable for one day.
4. The new phone connects its session and gets the list and the keys.

A join that is wrong, old, used or of a different account gives `join_not_valid`.

## Send changes

```json
{
  "sends": [{
    "first": 1,
    "hashes": "base64, 32 bytes for each number",
    "signature": "base64",
    "changes": [{ "header": "base64", "box": "base64", "box_hash": "base64" }]
  }]
}
```

- The answer is `{"places": [12, 13]}`, one place for each change in the order of the request.
- One request has 1 to 100 changes. A new send has all its changes. A repair can have a part.
- The server stores all changes of a request or nothing.
- After a lost answer, send the same bytes again. The server gives the same places and stores nothing two times.
- `key_replaced` means that the data key is new. Get the keys, and lock the same content again with the same change id and the same own number.
- The next own number is one above the higher of the last number and the checkpoint of this phone in the newest entry. A different number gives `number_wrong`, if it does not fill a gap.
- Fill a gap from its lowest number up. A change in a gap must connect to a change that the server knows, and it can have an old data key.
- The ids in `removes` make the boxes of these changes empty. The header, `box_hash` and the send stay.

## Get changes

`after` is the last `place` that the phone has, or 0. `limit` is 1 to 100, and 100 without this value.

```json
{
  "generation": "22 characters",
  "list_number": 3,
  "last_place": 240,
  "more": true,
  "sends": [{ "phone_id": "22 characters", "first": 1, "hashes": "base64", "signature": "base64" }],
  "changes": [{ "place": 12, "send": 0, "header": "base64", "box": "base64", "box_hash": "base64" }],
  "own": { "next_number": 41, "missing": [{ "first": 7, "last": 9 }], "repairs": [12] }
}
```

- `send` is the position in `sends` of this answer. A send can have more hashes than the page has changes.
- A page can have fewer changes than `limit`. Continue with the last `place` until `more` is `false`.
- A place never comes two times, but places can be missing. A repaired change gets a new place.
- An empty `box` is the text `""`.
- `own` is about the phone of this session. `missing` has the own numbers below `next_number` that the server does not have. `repairs` has the own numbers for which a phone asked for a repair. Each has at most 100 parts, the lowest first. The next answers have the others.
- When `last_place` is lower than the last place of the phone, or `generation` is different, the server is from a backup.

## Repair

- `POST /v1/copy/repairs` has `{"places": [12, 15]}`, at most 100. Use it for a change that is damaged or that has an empty box without a reason. The server ignores an unknown place and a change that a removal made empty.
- The source phone reads its numbers in `own`. It sends the stored bytes again with `POST /v1/copy/changes`, with the first `first`, `hashes` and `signature`.
- In a repair, the box can be empty when the phone no longer has it. The locked note that closes the change is a normal new change. The server cannot read it.

## Delete the copy

`DELETE /v1/copy` needs a permission for `delete_copy`. The account and all sessions stay. The connected sessions lose their phone. The user gets an email with the time and the action. When there is no copy, the answer is also 204.

## After a restore of the server

1. `GET /v1/account` has a new `generation`.
2. `GET /v1/copy/keys`. When `newer_list` is not `null`, a phone that has this entry sends all entries that the server does not have, in one list step. The last entry must be the entry in `newer_list`. The phone makes new key boxes and old key boxes, because it has the data keys. `old_keys` has one box for each old key, from key 1. The server replaces all earlier boxes. `phone_id` and `phone_signature` are the values of "Connect the session". They also connect this session.
3. When the server has no copy, but no phone deleted it, the phone sends the same step with all entries from number 1 to `POST /v1/copy/keys`. `copy_deleted` tells that the user deleted the copy. `copy_missing` tells that the server does not know this list. The phone can then start the copy again with `POST /v1/copy`. That request gives `newer_list_needed` when the server knows a longer list of this copy.
4. The phone reads `own` and sends its missing changes again, with the first sends and in the original order. When the content of a change was permanently removed, the phone omits `box`. After a restore, the server accepts this also for a number that it does not have.
5. The phone gets all changes with `after=0`.

Until step 2 is complete, the server gives no key box, accepts no other entry and connects no session. It gives `newer_list_needed`. A connected session can still get changes.

When the newer list removes a phone, the server deletes the changes of this phone that are above its last number in the list. Links in emails and password permissions from before the restore are not valid. The app asks for new ones.

## Codes for the locked copy

The first codes are the codes of the checks in `design.md`. They have the same meaning there.

| Code | Status | Meaning |
|---|---|---|
| `entry_bad`, `signer_unknown`, `rule_bad`, `code_signature_bad`, `checkpoint_bad` | 422 | The list entry is wrong |
| `order_bad` | 409 | Not the next entry. Get the list again |
| `checkpoint_old` | 409 | The entry does not have the last change of a phone. Get the changes and make a new entry |
| `header_bad`, `box_damaged`, `phone_unknown`, `key_wrong`, `not_signed` | 422 | The change is wrong |
| `signature_bad`, `wrong_copy` | 422 | The entry, the change or the session signature is wrong |
| `list_missing`, `list_fork` | 409 | The header names an entry that the server does not have, or a different one |
| `fork` | 409 | The server has a different change for this number or this change id |
| `key_replaced` | 409 | The data key is not the current one |
| `number_wrong` | 409 | Not the next own number |
| `phone_held` | 409 | Another phone removes this phone now. Try again after 10 minutes |
| `send_not_complete` | 422 | A new send does not have all its changes |
| `email_not_proved` | 403 | The email is not proved |
| `copy_missing` | 404 | The server has no copy |
| `copy_exists` | 409 | The server already has a copy with a different entry 1 |
| `copy_deleted` | 409 | The user deleted this copy |
| `key_boxes_wrong` | 422 | A key box is missing, not necessary, or has a wrong length |
| `join_exists` | 409 | The join id has other values |
| `join_not_valid` | 404 | The join is wrong, old, used or has other keys |
| `newer_list_needed` | 409 | The server is from a backup and waits for the newer list |
| `phone_to_remove_wrong` | 422 | `phone_id` in a password check is this phone or not in the list |
