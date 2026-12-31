# Spec Delta

## Purpose

Reminds the user of a due date on the phone, without an amount on the locked screen and without a promise of an exact time.

## ADDED Requirements

### Requirement: Each bill has one reminder with five choices
Each bill SHALL have one of these choices: "Tanpa pengingat", "Di hari jatuh tempo", "Sekitar 1 hari sebelumnya", "Sekitar 3 hari sebelumnya" and "Sekitar 7 hari sebelumnya" (TAG-21). The default SHALL be 3 days. The texts SHALL use "sekitar" and SHALL NOT promise a time.

#### Scenario: The default
- **WHEN** the user opens "Tambah tagihan"
- **THEN** "Pengingat" shows "Sekitar 3 hari sebelumnya"

#### Scenario: The examples in the panel
- **GIVEN** the bill is due on 31 December 2026
- **WHEN** the user opens the panel
- **THEN** the examples are "31 Des", "30 Des", "28 Des" and "24 Des", and the panel shows "Nominal tidak tampil di layar terkunci."

#### Scenario: Different choices for two bills
- **GIVEN** "Internet" has 3 days and "Listrik" has 1 day
- **WHEN** the user changes "Listrik" to "Tanpa pengingat"
- **THEN** "Listrik" gives no reminder, and "Internet" still has 3 days

### Requirement: A one-time bill has no reminder in the past
For a one-time bill, the app SHALL NOT let the user select a choice whose time has passed, and SHALL show the reason. The default SHALL be the choice nearest to 3 days that can still be sent (TAG-21). When no time is left, the default SHALL be "Tanpa pengingat".

#### Scenario: Due in two days
- **GIVEN** today is 21 December 2026
- **WHEN** the user adds "Servis motor" with "Sekali" on 23 December
- **THEN** the default is "Sekitar 1 hari sebelumnya"
- **AND** 3 days shows "Sudah lewat, 20 Des", 7 days shows "Sudah lewat, 16 Des", and the user cannot select them

#### Scenario: Due today, after 09.00
- **GIVEN** the time is 10.00 on 21 December 2026
- **WHEN** the user adds a one-time bill for 21 December
- **THEN** only "Tanpa pengingat" can be selected

#### Scenario: A monthly bill with a passed reminder
- **GIVEN** today is 21 December 2026
- **WHEN** the user adds a monthly bill on day 23 with 3 days
- **THEN** the date of 23 December gives no reminder, and 23 January 2027 has its reminder on 20 January

### Requirement: The reminder comes at about 09.00 local time
The reminder SHALL come at about 09.00 of the local time of the phone on the selected day (TGL-3), also when the app is closed. The phone can delay it. It SHALL come also after a restart of the phone. After a change of the time zone, the later reminders SHALL use 09.00 of the new zone. A real Android phone SHALL prove this.

#### Scenario: The app is closed
- **GIVEN** "Cicilan motor" is due on 31 December 2026 with 3 days, and the permission is given
- **WHEN** the user closes the app on 27 December and does not use the phone until 28 December
- **THEN** one reminder comes on 28 December, not before 09.00

#### Scenario: After a restart
- **GIVEN** the same bill
- **WHEN** the phone restarts on 27 December, and the user does not open the app
- **THEN** the reminder comes on 28 December

#### Scenario: A different time zone
- **GIVEN** the phone goes from WIB to WIT on 27 December
- **WHEN** it is 09.00 WIT on 28 December
- **THEN** the reminder can come from this time, and it comes one time only

#### Scenario: The phone was off
- **GIVEN** the phone is off from 27 December to 29 December at 12.00
- **WHEN** the phone starts
- **THEN** the late reminder comes one time, because the bill of 31 December is not paid

### Requirement: The locked screen shows no amount
A reminder SHALL show "Pengingat tagihan" and "Ada tagihan yang akan jatuh tempo." and SHALL NOT show an amount on the locked screen (TAG-9). It SHALL also not show the amount or the name of the bill in a log or an error report (PRIV-1). A tap SHALL open "Tagihan".

#### Scenario: A locked phone
- **GIVEN** "Internet" Rp 350.000 has a reminder, and the phone is locked and shows notifications
- **WHEN** the reminder comes
- **THEN** the screen shows "Pengingat tagihan" and "Ada tagihan yang akan jatuh tempo.", without "350.000"

#### Scenario: Tap the reminder
- **WHEN** the user taps the reminder and opens the phone
- **THEN** "Tagihan" opens, and no bill is paid

#### Scenario: Android stopped the app in the background
- **GIVEN** the user opened the app and went to the home screen, and Android stopped the app to save memory
- **WHEN** the user taps the reminder
- **THEN** "Tagihan" opens and not Beranda, and no bill is paid

#### Scenario: The app is open on a different page
- **GIVEN** the app is open on "Anggaran"
- **WHEN** the user taps the reminder
- **THEN** "Tagihan" opens one time, and a later start of the app from its icon does not open "Tagihan" because of this tap

### Requirement: A closed due date gives no reminder
When a due date is paid in full, skipped, changed or stopped, its old reminder SHALL NOT come. A payment or a skip that the user takes back SHALL give the reminder again if its time did not pass. A partly paid bill SHALL keep its reminder.

#### Scenario: Paid before the reminder
- **GIVEN** "Cicilan motor" of 31 December 2026 has its reminder on 28 December
- **WHEN** the user pays it on 21 December
- **THEN** no reminder comes on 28 December, and the next one is on 28 January 2027

#### Scenario: A skip is taken back before the reminder
- **GIVEN** "Internet" of 25 December 2026 has its reminder on 22 December, and the user skipped this date
- **WHEN** the user takes the skip back on 20 December
- **THEN** the reminder comes on 22 December
- **AND** when the user takes it back on 23 December, no reminder comes for 25 December

#### Scenario: A different day
- **GIVEN** "Internet" of 25 December has its reminder on 22 December
- **WHEN** the user moves the date to 28 December
- **THEN** the reminder comes on 25 December only

#### Scenario: Take the payment back
- **GIVEN** the user paid the bill of 31 December on 21 December
- **WHEN** the user takes the payment back on 22 December
- **THEN** the reminder of 28 December comes

### Requirement: The app works without the permission for notifications
When the permission is refused, the list of due dates SHALL stay complete, and "Tagihan" SHALL show "Notifikasi mati" and "Pengingat tidak akan muncul. Aktifkan lewat pengaturan HP." (TAG-5). The app SHALL NOT ask for the permission before the user needs a reminder. The app SHALL read the state again each time that it opens.

#### Scenario: Refuse the permission
- **GIVEN** the three bills of 19, 25 and 31 December 2026
- **WHEN** the user refuses the permission
- **THEN** "Tagihan" shows the text, and the same rows as with the permission: "Listrik" with "! Terlambat 2 hari · 19 Des", "Internet" with "25 Des · Langganan bulanan" and "Cicilan motor" with "31 Des · Cicilan 4 dari 12"

#### Scenario: The first question
- **GIVEN** a new app on Android 13 or higher
- **WHEN** the user records money and has no bill, and then saves the first bill with a reminder
- **THEN** the phone asks for the permission only after the save, and the bill stays saved with each answer

#### Scenario: Give the permission later
- **GIVEN** the permission was refused
- **WHEN** the user gives it in the settings of the phone and opens the app
- **THEN** "Notifikasi mati" goes away, and the reminders that did not pass come

#### Scenario: The user turns it off later
- **GIVEN** the permission was given
- **WHEN** the user turns the notifications off in the settings of the phone and opens "Tagihan"
- **THEN** the page shows "Notifikasi mati"

### Requirement: A phone that did not ask can ask from "Notifikasi"
On Android 13 or higher, before the first question of this phone, "Pengaturan" SHALL show "Belum diizinkan" and not "Tidak diizinkan". "Tagihan" SHALL show "Notifikasi mati" only when an open bill has a reminder, for example after a sync. "Notifikasi" SHALL then have the button "Izinkan notifikasi", which opens the question of Android. After a refusal, the button SHALL be "Buka pengaturan HP" (TAG-5).

#### Scenario: A new phone without bills
- **GIVEN** a new app on Android 13 or higher that did not ask, and no bill with a reminder
- **WHEN** the user opens "Pengaturan" and "Tagihan"
- **THEN** "Pengaturan" shows "Belum diizinkan", and "Tagihan" does not show "Notifikasi mati"

#### Scenario: Bills come from a different phone
- **GIVEN** HP B did not ask, and a sync gives it "Cicilan motor" with a reminder
- **WHEN** the user opens "Tagihan", then "Notifikasi", taps "Izinkan notifikasi" and gives the permission
- **THEN** "Notifikasi mati" was on "Tagihan" and goes away, and the reminder of "Cicilan motor" comes on HP B

#### Scenario: Refuse from "Notifikasi"
- **GIVEN** the same phone
- **WHEN** the user taps "Izinkan notifikasi" and refuses
- **THEN** the page shows "Notifikasi mati" and the button "Buka pengaturan HP", and the app does not ask again after the next bill

### Requirement: "Notifikasi" shows the state of the reminders
The page "Notifikasi" SHALL let the user turn the reminders of all bills on and off with the row "Tagihan", and SHALL show the example of the locked screen with "Nominal tidak ditampilkan di layar terkunci." It SHALL NOT show a row of a later stage, such as the shared wallet (UMUM-3).

#### Scenario: Turn off "Tagihan"
- **GIVEN** two bills have a reminder
- **WHEN** the user turns "Tagihan" off and taps "Simpan"
- **THEN** no reminder comes, and the bills keep their choices

#### Scenario: Turn it on again
- **WHEN** the user turns "Tagihan" on and taps "Simpan"
- **THEN** each bill uses its choice from before

#### Scenario: No shared wallet
- **WHEN** the user opens "Notifikasi" in stage 4
- **THEN** the page does not show "Belanja Rumah"
