package account

import (
	"fmt"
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

var months = [...]string{"Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"}

func momentOf(at time.Time) string {
	local := at.In(time.FixedZone("WIB", 7*60*60))
	return fmt.Sprintf("%d %s %d pukul %s WIB", local.Day(), months[local.Month()-1], local.Year(), local.Format("15.04"))
}

func deletedMessage(email string, at time.Time) mail.Message {
	return mail.Message{To: email, At: at, Subject: "Akun Financement sudah dihapus", Text: `Akun Financement untuk email ini sudah dihapus pada ` + momentOf(at) + `.

Akun tidak bisa dibuka lagi. Catatan di HP lain tetap ada di HP itu.

Kalau bukan kamu yang menghapusnya, orang lain mungkin tahu kata sandimu. Ganti kata sandi yang sama di layanan lain.`}
}

func copyDeletedMessage(email string, at time.Time) mail.Message {
	return mail.Message{To: email, At: at, Subject: "Salinan di server Financement sudah dihapus", Text: `Salinan catatanmu di server Financement sudah dihapus pada ` + momentOf(at) + `.

Akunmu tetap ada. Catatan di HP lain tetap ada di HP itu.

Kalau bukan kamu yang menghapusnya, orang lain mungkin tahu kata sandimu. Buat kata sandi baru di aplikasi.`}
}
