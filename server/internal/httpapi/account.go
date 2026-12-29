package httpapi

import (
	"encoding/base64"
	"net"
	"net/http"

	"financement/server/internal/account"
)

const dataAccount dataType = "account and email"

type credentials struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type accountBody struct {
	AccountID   string  `json:"account_id"`
	Email       string  `json:"email"`
	EmailProved bool    `json:"email_proved"`
	CopyID      *string `json:"copy_id"`
	ListNumber  int64   `json:"list_number"`
	Generation  string  `json:"generation"`
}

type signedInBody struct {
	Session string      `json:"session"`
	Account accountBody `json:"account"`
}

type accountRoutes struct {
	service *account.Service
}

func (a accountRoutes) table() []route {
	return []route{
		{pattern: "POST /v1/accounts", data: dataAccount, handle: a.create},
		{pattern: "POST /v1/sessions", data: dataAccount, handle: a.signIn},
	}
}

func (a accountRoutes) create(c *call) (answer, error) {
	input, err := decode[credentials](c)
	if err != nil {
		return answer{}, err
	}
	address, _, err := net.SplitHostPort(c.request.RemoteAddr)
	if err != nil {
		return answer{}, err
	}
	signedIn, err := a.service.Create(c.request.Context(), address, input.Email, input.Password)
	return signedInAnswer(signedIn), err
}

func (a accountRoutes) signIn(c *call) (answer, error) {
	input, err := decode[credentials](c)
	if err != nil {
		return answer{}, err
	}
	signedIn, err := a.service.SignIn(c.request.Context(), input.Email, input.Password)
	return signedInAnswer(signedIn), err
}

func signedInAnswer(signedIn account.SignedIn) answer {
	return answer{status: http.StatusCreated, body: signedInBody{Session: signedIn.Token, Account: accountBodyOf(signedIn.Account)}}
}

func accountBodyOf(value account.Account) accountBody {
	return accountBody{
		AccountID:   base64.RawURLEncoding.EncodeToString(value.ID),
		Email:       value.Email,
		EmailProved: value.EmailProved,
		Generation:  base64.RawURLEncoding.EncodeToString(value.Generation),
	}
}
