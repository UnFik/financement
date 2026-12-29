package account

import (
	"time"

	"financement/server/internal/mail"
)

func proofMessage(email, link string, at time.Time) mail.Message {
	return mail.Message{To: email, At: at, Subject: "Buktikan emailmu untuk Financement", Text: `Buka tautan ini untuk membuktikan bahwa email ini milikmu:

` + link + `

Tautan berlaku 24 jam. Kalau sudah lewat, minta tautan baru di aplikasi.

Kalau kamu tidak membuat akun Financement, abaikan email ini.`}
}

func resetMessage(email, link string, at time.Time) mail.Message {
	return mail.Message{To: email, At: at, Subject: "Buat kata sandi baru untuk Financement", Text: `Buka tautan ini di HP yang memasang Financement untuk membuat kata sandi baru:

` + link + `

Tautan berlaku 1 jam dan hanya bisa dipakai sekali.

Kalau kamu tidak memintanya, abaikan email ini. Kata sandimu tidak berubah.`}
}
