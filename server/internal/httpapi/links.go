package httpapi

import (
	"net/http"

	"financement/server/internal/account"
)

type tokenBody struct {
	Token string `json:"token"`
}

type newPasswordBody struct {
	Token    string `json:"token"`
	Password string `json:"password"`
}

type emailBody struct {
	Email string `json:"email"`
}

type linkRoutes struct {
	service *account.Service
}

func (l linkRoutes) table() []route {
	return []route{
		{pattern: "POST /v1/email-proofs", data: dataLink, handle: l.prove},
		{pattern: "POST /v1/email-proofs/links", data: dataLink, session: true, handle: l.sendProof},
		{pattern: "POST /v1/password-resets", data: dataLink, handle: l.askForReset},
		{pattern: "POST /v1/password-resets/check", data: dataLink, handle: l.checkReset},
		{pattern: "POST /v1/password-resets/complete", data: dataLink, handle: l.reset},
	}
}

func (l linkRoutes) prove(c *call) (answer, error) {
	input, err := decode[tokenBody](c)
	if err != nil {
		return answer{}, err
	}
	return answer{status: http.StatusNoContent}, l.service.ProveEmail(c.request.Context(), input.Token)
}

func (l linkRoutes) sendProof(c *call) (answer, error) {
	return answer{status: http.StatusNoContent}, l.service.SendProofLink(c.request.Context(), c.session)
}

func (l linkRoutes) askForReset(c *call) (answer, error) {
	input, err := decode[emailBody](c)
	if err != nil {
		return answer{}, err
	}
	return answer{status: http.StatusAccepted}, l.service.AskForReset(input.Email)
}

func (l linkRoutes) checkReset(c *call) (answer, error) {
	input, err := decode[tokenBody](c)
	if err != nil {
		return answer{}, err
	}
	return answer{status: http.StatusNoContent}, l.service.CheckResetLink(c.request.Context(), input.Token)
}

func (l linkRoutes) reset(c *call) (answer, error) {
	input, err := decode[newPasswordBody](c)
	if err != nil {
		return answer{}, err
	}
	return answer{status: http.StatusNoContent}, l.service.ResetPassword(c.request.Context(), input.Token, input.Password)
}
