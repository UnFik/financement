package httpapi

import (
	"net/http"

	"financement/server/internal/account"
)

const permissionHeader = "Password-Permission"

type passwordCheckBody struct {
	Password string          `json:"password"`
	Purpose  account.Purpose `json:"purpose"`
	PhoneID  *wireID         `json:"phone_id"`
}

type permissionBody struct {
	Permission string `json:"permission"`
	ExpiresAt  int64  `json:"expires_at"`
}

type permissionRoutes struct {
	service *account.Service
}

func (p permissionRoutes) table() []route {
	return []route{
		{pattern: "POST /v1/password-checks", data: dataPermission, session: true, handle: p.check},
		{pattern: "DELETE /v1/account", data: dataAccount, session: true, repeatOf: account.EndedAccountDeleted, handle: p.deleteAccount},
	}
}

func (p permissionRoutes) check(c *call) (answer, error) {
	input, err := decode[passwordCheckBody](c)
	if err != nil {
		return answer{}, err
	}
	var phone []byte
	if input.PhoneID != nil {
		phone = input.PhoneID[:]
	}
	permission, err := p.service.CheckPassword(c.request.Context(), c.session, input.Purpose, phone, input.Password)
	return answer{status: http.StatusCreated, body: permissionBody{Permission: permission.Token, ExpiresAt: permission.Expires.UnixMilli()}}, err
}

func (p permissionRoutes) deleteAccount(c *call) (answer, error) {
	return answer{status: http.StatusNoContent}, p.service.Delete(c.request.Context(), c.session, c.request.Header.Get(permissionHeader))
}
