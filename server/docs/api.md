# API for the account

This is the contract between the app and the server for the account. The synced data is not in this version.

## Rules

- Each path starts with `/v1`. A body is JSON with `Content-Type: application/json`. The largest body is 64 KiB.
- Tokens and ids are base64url text without padding. Use them as they are.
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
| `POST /v1/password-checks` | yes | `password`, `purpose` | 201, permission |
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
- `copy_id` stays `null` and `list_number` stays 0 until the sync exists.
- `generation` changes only after a restore of the server.
- Keep the session in the secure storage of the phone. The server cannot show it again.

### Permission

```json
{ "permission": "43 characters", "expires_at": 1798531800000 }
```

- `purpose` is `delete_account`, `delete_copy`, `add_phone` or `new_keys`. In this version, the last two always give `phone_not_listed`.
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
| `not_found` | 404 | The path does not exist |
| `body_not_json`, `body_not_correct` | 415, 400 | The body has a wrong type or format |
| `body_too_large`, `body_too_slow` | 413, 408 | The body is over a limit |
| `server_busy` | 503 | Try again later |
| `server_error` | 500 | An error in the server |

A password check gives `sign_in_refused` or `password_wrong` and never 401. Thus only status 401 ends a session on the phone.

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
