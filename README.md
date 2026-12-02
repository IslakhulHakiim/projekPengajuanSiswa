# pendataan kondisi siswa

aplikasi web pendataan dan pendampingan kondisi siswa berbasis **node.js**, **express.js**, **passport.js**, **mysql/mariadb**, **multer**, **ejs**, dan **tailwind css**. sistem ini memisahkan hak akses dan alur kerja antara **siswa** dan **petugas**, dilengkapi registrasi mandiri siswa, unggah foto kondisi dengan preview, pagination tabel, ekspor laporan, serta pencatatan aktivitas otomatis (`audit_logs`).

---

## daftar isi
- [fitur utama](#fitur-utama)
- [teknologi yang digunakan](#teknologi-yang-digunakan)
- [struktur folder](#struktur-folder)
- [skema database (sql)](#skema-database-sql)
- [daftar route / endpoint](#daftar-route--endpoint)
- [cara instalasi & menjalankan](#cara-instalasi--menjalankan)
- [panduan akun uji coba](#panduan-akun-uji-coba)

---

## fitur utama

* **autentikasi, registrasi & otorisasi berbasis role**:
  * login menggunakan `passport-local` dan verifikasi password hash `bcrypt` (`password_hash`), serta pengecekan status aktif akun (`is_active = 1`).
  * registrasi akun siswa baru (`POST /register`) dengan hash password `bcrypt` dan otomatis login (`req.logIn`) langsung ke `/Dashboard-Siswa`.
  * middleware proteksi route (`cekSudahLogin`, `cekBelumLogin`, `cekRole`) untuk membatasi akses sesuai role (`Siswa` dan `Petugas`).
* **dashboard siswa**:
  * mengisi form kondisi siswa (alamat, status tinggal, kondisi hunian, kondisi keluarga, kendala, serta lampiran foto kondisi).
  * pratinjau (preview) gambar secara langsung sebelum form dikirim, dengan penyimpanan file menggunakan `multer` ke `Public/uploads/`.
  * memantau status pengajuan terbaru, riwayat pengajuan dengan pagination client-side, serta pesan tanggapan dari petugas.
* **dashboard petugas**:
  * ringkasan jumlah pengajuan berdasarkan 5 status (`Belum Ditinjau`, `Perlu Komunikasi`, `Dirujuk BK`, `Dalam Pendampingan`, `Selesai`) serta fitur ekspor laporan ke **excel** dan **pdf**.
  * pencarian nama siswa, filter status, dan pagination pada tabel daftar pengajuan.
  * tampilan detail pengajuan termasuk foto kondisi yang diunggah siswa, pembaruan status, pesan untuk siswa, dan catatan internal.
  * riwayat aktivitas pada `audit_logs` (login, logout, perubahan status pengajuan) dengan pagination.

---

## teknologi yang digunakan

* **backend**: node.js, express.js
* **autentikasi & session**: passport.js (`passport-local`), express-session, express-flash, bcrypt
* **upload file**: multer
* **database**: mysql / mariadb (`mysql2/promise`)
* **frontend & ekspor**: ejs, tailwind css, font awesome, sheetjs (`xlsx`), jspdf & jspdf-autotable

---

## struktur folder

```text
asesmenExpress/
├── app.js
├── package.json
├── README.md
├── databaseConfig/
│   └── dbConfig.js
├── middleware/
│   └── middleware.js
├── passportConfig/
│   └── config.js
├── Public/
│   ├── script.js
│   └── uploads/
├── Routes/
│   └── route.js
└── Views/
    ├── loginDashboard.ejs
    ├── dashboardSiswa.ejs
    └── dashboardPetugas.ejs
