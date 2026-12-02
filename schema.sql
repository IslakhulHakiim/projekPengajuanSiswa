CREATE DATABASE IF NOT EXISTS pendataan_siswa;
USE pendataan_siswa;

CREATE TABLE users (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    role ENUM('Siswa','Petugas') NOT NULL,
    kelas VARCHAR(30) NULL DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pengajuan_kondisi (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    siswa_id INT UNSIGNED NOT NULL,
    alamat TEXT NULL DEFAULT NULL,
    status_tinggal ENUM('Bersama Orang Tua','Wali Keluarga','Kos','Lainnya','Tidak Ingin Menjawab') NOT NULL DEFAULT 'Tidak Ingin Menjawab',
    kondisi_hunian ENUM('Layak','Cukup','Perlu Perbaikan','Tidak Ingin Menjawab') NOT NULL DEFAULT 'Tidak Ingin Menjawab',
    kondisi_keluarga ENUM('Tinggal Dengan Orang Tua','Salah Satu Orang Tua','Wali Keluarga','Lainnya','Tidak Ingin Menjawab') NOT NULL DEFAULT 'Tidak Ingin Menjawab',
    kendala TEXT NULL DEFAULT NULL,
    gambar_kondisi VARCHAR(255) NULL DEFAULT NULL,
    status_pengajuan ENUM('Belum Ditinjau','Perlu Komunikasi','Dirujuk BK','Dalam Pendampingan','Selesai') NOT NULL DEFAULT 'Belum Ditinjau',
    pesan_siswa TEXT NULL DEFAULT NULL,
    catatan_internal TEXT NULL DEFAULT NULL,
    ditangani_oleh INT UNSIGNED NULL DEFAULT NULL,
    dikirim_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    diperbarui_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_pengajuan_siswa_id (siswa_id),
    KEY idx_pengajuan_ditangani_oleh (ditangani_oleh),
    CONSTRAINT fk_pengajuan_siswa FOREIGN KEY (siswa_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_pengajuan_petugas FOREIGN KEY (ditangani_oleh) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    pengguna VARCHAR(100) NOT NULL,
    aksi VARCHAR(50) NOT NULL,
    keterangan TEXT NOT NULL,
    waktu TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
