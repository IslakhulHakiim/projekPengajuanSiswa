const express = require('express')
const route = express.Router()
const passport = require('passport')
const bcrypt = require('bcrypt')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const db = require('../databaseConfig/dbConfig')
const pool = db.pool || db
const { cekSudahLogin, cekBelumLogin, cekRole } = require('../middleware/middleware')

// --- KONFIGURASI MULTER UPLOAD GAMBAR ---
const uploadDir = path.join(__dirname, '..', 'Public', 'uploads')
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir)
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase()
        const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg'
        const unik = `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`
        cb(null, unik)
    }
})

const uploadGambar = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // maksimal 5mb
    fileFilter: (req, file, cb) => {
        if (file.mimetype && file.mimetype.startsWith('image/')) {
            return cb(null, true)
        }
        return cb(new Error('file yang diunggah harus berupa gambar'))
    }
})

function handleUploadGambar(req, res, next) {
    uploadGambar.single('gambar_kondisi')(req, res, (err) => {
        if (err) {
            req.flash('error', err.code === 'LIMIT_FILE_SIZE' ? 'ukuran gambar maksimal 5mb' : err.message)
            return res.redirect('/Dashboard-Siswa#form-siswa')
        }
        return next()
    })
}

async function catatAudit(user, aksi, keterangan) {
    const namaPengguna = user?.nama_lengkap || user?.username || 'petugas'
    const userId = user?.id || null

    try {
        await pool.query(
            'INSERT INTO audit_logs (pengguna, aksi, keterangan, waktu) VALUES (?, ?, ?, NOW())',
            [namaPengguna, aksi, keterangan]
        )
    } catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR') {
            try {
                await pool.query(
                    'INSERT INTO audit_logs (user_id, aksi, keterangan, created_at) VALUES (?, ?, ?, NOW())',
                    [userId, aksi, keterangan]
                )
            } catch (err2) {
                console.error('gagal mencatat audit log:', err2.message)
            }
        } else {
            console.error('gagal mencatat audit log:', err.message)
        }
    }
}

async function ambilAuditLogs(aksiFilter = '', cariKet = '') {
    try {
        const [cols] = await pool.query('SHOW COLUMNS FROM audit_logs')
        const colNames = cols.map((c) => c.Field)

        const hasPengguna = colNames.includes('pengguna')
        const hasUserId = colNames.includes('user_id')
        const hasWaktu = colNames.includes('waktu')
        const hasCreatedAt = colNames.includes('created_at')

        let sql = ''
        const params = []

        if (hasPengguna) {
            sql = 'SELECT * FROM audit_logs WHERE 1=1'
            if (aksiFilter) {
                sql += ' AND aksi = ?'
                params.push(aksiFilter)
            }
            if (cariKet) {
                sql += ' AND (pengguna LIKE ? OR keterangan LIKE ?)'
                params.push(`%${cariKet}%`, `%${cariKet}%`)
            }
            sql += hasWaktu ? ' ORDER BY waktu DESC, id DESC LIMIT 50' : ' ORDER BY id DESC LIMIT 50'
        } else if (hasUserId) {
            sql = `
                SELECT al.*, COALESCE(u.nama_lengkap, u.username, 'petugas') AS pengguna
                FROM audit_logs al
                LEFT JOIN users u ON al.user_id = u.id
                WHERE 1=1
            `
            if (aksiFilter) {
                sql += ' AND al.aksi = ?'
                params.push(aksiFilter)
            }
            if (cariKet) {
                sql += ' AND (u.nama_lengkap LIKE ? OR u.username LIKE ? OR al.keterangan LIKE ?)'
                params.push(`%${cariKet}%`, `%${cariKet}%`, `%${cariKet}%`)
            }
            sql += hasCreatedAt ? ' ORDER BY al.created_at DESC, al.id DESC LIMIT 50' : ' ORDER BY al.id DESC LIMIT 50'
        } else {
            sql = 'SELECT * FROM audit_logs WHERE 1=1'
            if (aksiFilter) {
                sql += ' AND aksi = ?'
                params.push(aksiFilter)
            }
            if (cariKet) {
                sql += ' AND keterangan LIKE ?'
                params.push(`%${cariKet}%`)
            }
            sql += ' ORDER BY id DESC LIMIT 50'
        }

        const [rows] = await pool.query(sql, params)
        return rows.map((row) => ({
            ...row,
            pengguna: row.pengguna || 'petugas',
            waktu_tampil: row.waktu
                ? new Date(row.waktu).toLocaleString('id-ID')
                : row.created_at
                ? new Date(row.created_at).toLocaleString('id-ID')
                : '-'
        }))
    } catch (err) {
        console.error('gagal memuat audit_logs:', err.message)
        return []
    }
}

async function ambilSemuaPengajuan() {
    const [allRows] = await pool.query(
        `SELECT pk.*, u.nama_lengkap, u.kelas, u.username
         FROM pengajuan_kondisi pk
         LEFT JOIN users u ON pk.siswa_id = u.id
         ORDER BY pk.dikirim_at DESC, pk.id DESC`
    )

    return allRows.map((item) => ({
        ...item,
        nama: item.nama_lengkap || item.username || 'siswa',
        kelas: item.kelas || '-',
        status: item.status_pengajuan,
        tanggal: item.dikirim_at
            ? new Date(item.dikirim_at).toLocaleDateString('id-ID')
            : '-'
    }))
}

function hitungStatus(allPengajuan) {
    return {
        belum_ditinjau: allPengajuan.filter((i) => i.status_pengajuan === 'Belum Ditinjau').length,
        perlu_komunikasi: allPengajuan.filter((i) => i.status_pengajuan === 'Perlu Komunikasi').length,
        dirujuk_bk: allPengajuan.filter((i) => i.status_pengajuan === 'Dirujuk BK').length,
        dalam_pendampingan: allPengajuan.filter((i) => i.status_pengajuan === 'Dalam Pendampingan').length,
        selesai: allPengajuan.filter((i) => i.status_pengajuan === 'Selesai').length
    }
}

// --- LOGIN, REGISTER & LOGOUT ---
route.get('/', cekBelumLogin, (req, res) => {
    res.render('loginDashboard')
})

route.post('/', cekBelumLogin, (req, res, next) => {
    passport.authenticate('local', async (err, user, info) => {
        if (err) return next(err)
        if (!user) {
            req.flash('error', info?.message || 'username atau password salah')
            return res.redirect('/')
        }

        req.logIn(user, async (loginErr) => {
            if (loginErr) return next(loginErr)

            const role = String(user.role || '').toLowerCase()
            if (role === 'petugas') {
                await catatAudit(user, 'login', 'login berhasil')
                return res.redirect('/Dashboard-Petugas')
            } else if (role === 'siswa'){
                await catatAudit(user, 'login', 'login berhasil')
                return res.redirect('/Dashboard-Siswa')
            }
        })
    })(req, res, next)
})

route.post('/register', cekBelumLogin, async (req, res) => {
    const namaLengkap = (req.body.nama_lengkap || '').trim()
    const username = (req.body.username || '').trim()
    const kelas = (req.body.kelas || '').trim()
    const password = req.body.password || ''

    if (!namaLengkap || !username || !kelas || !password) {
        req.flash('error', 'semua kolom pendaftaran wajib diisi')
        return res.redirect('/')
    }

    if (password.length < 6) {
        req.flash('error', 'password minimal 6 karakter')
        return res.redirect('/')
    }

    try {
        const [existing] = await pool.query(
            'SELECT id FROM users WHERE username = ? LIMIT 1',
            [username]
        )

        if (existing && existing.length > 0) {
            req.flash('error', 'username sudah digunakan, pilih username lain')
            return res.redirect('/')
        }

        const passwordHash = await bcrypt.hash(password, 10)

        await pool.query(
            `INSERT INTO users (username, password_hash, nama_lengkap, role, kelas, is_active)
             VALUES (?, ?, ?, 'Siswa', ?, 1)`,
            [username, passwordHash, namaLengkap, kelas]
        )

        req.flash('success', 'akun siswa berhasil dibuat, silakan login')
        await catatAudit(user, 'register', 'register akun')
        return res.redirect('/')
    } catch (err) {
        console.error(err)
        req.flash('error', 'gagal mendaftarkan akun siswa')
        return res.redirect('/')
    }
})

route.post('/logout', cekSudahLogin, async (req, res, next) => {
    const roleUser = String(req.user?.role || '').toLowerCase()

    await catatAudit(req.user, 'logout', 'logout dari sistem')

    req.logout((err) => {
        if (err) return next(err)
        req.session.destroy((sessionErr) => {
            if (sessionErr) return next(sessionErr)
            res.clearCookie('connect.sid')
            return res.redirect('/')
        })
    })
})

// --- DASHBOARD & FORM SISWA ---
route.get('/Dashboard-Siswa', cekSudahLogin, cekRole('Siswa'), async (req, res) => {
    try {
        const [rows] = await pool.query(
            `SELECT pk.*, u.nama_lengkap, u.kelas
             FROM pengajuan_kondisi pk
             LEFT JOIN users u ON pk.siswa_id = u.id
             WHERE pk.siswa_id = ?
             ORDER BY pk.dikirim_at DESC, pk.id DESC`,
            [req.user.id]
        )

        const pengajuanList = rows.map((item) => ({
            ...item,
            status: item.status_pengajuan,
            tanggal: item.dikirim_at
                ? new Date(item.dikirim_at).toLocaleDateString('id-ID')
                : '-'
        }))

        return res.render('dashboardSiswa', {
            user: req.user,
            pengajuanList
        })
    } catch (err) {
        console.error(err)
        req.flash('error', 'gagal memuat data pengajuan siswa')
        return res.render('dashboardSiswa', {
            user: req.user,
            pengajuanList: []
        })
    }
})

route.post('/pengajuan/tambah', cekSudahLogin, cekRole('Siswa'), handleUploadGambar, async (req, res) => {
    const { alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala } = req.body
    const namaFileGambar = req.file ? req.file.filename : null

    try {
        await pool.query(
            `INSERT INTO pengajuan_kondisi
            (siswa_id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, gambar_kondisi, status_pengajuan)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Belum Ditinjau')`,
            [
                req.user.id,
                alamat || null,
                status_tinggal || 'Tidak Ingin Menjawab',
                kondisi_hunian || 'Tidak Ingin Menjawab',
                kondisi_keluarga || 'Tidak Ingin Menjawab',
                kendala || null,
                namaFileGambar
            ]
        )

        req.flash('success', 'pengajuan kondisi siswa berhasil disimpan')
        return res.redirect('/Dashboard-Siswa#status-siswa')
    } catch (err) {
        console.error(err)
        req.flash('error', 'gagal menyimpan pengajuan ke database')
        return res.redirect('/Dashboard-Siswa#form-siswa')
    }
})

// --- DASHBOARD, AUDIT LOG & TINDAK LANJUT PETUGAS ---
route.get('/Dashboard-Petugas', cekSudahLogin, cekRole('Petugas'), async (req, res) => {
    const q = (req.query.q || '').trim()
    const statusFilter = (req.query.status || '').trim()
    const aksiFilter = (req.query.aksi || '').trim()
    const cariKet = (req.query.q_log || '').trim()
    const detailId = Number(req.query.detailId)

    try {
        const allPengajuan = await ambilSemuaPengajuan()

        const pengajuanList = allPengajuan.filter((item) => {
            const cocokNama = !q || item.nama.toLowerCase().includes(q.toLowerCase())
            const cocokStatus =
                !statusFilter ||
                item.status_pengajuan.toLowerCase() === statusFilter.toLowerCase()
            return cocokNama && cocokStatus
        })

        const auditLogs = await ambilAuditLogs(aksiFilter, cariKet)

        const detail =
            allPengajuan.find((item) => item.id === detailId) ||
            pengajuanList[0] ||
            allPengajuan[0] ||
            null

        const counts = hitungStatus(allPengajuan)

        return res.render('dashboardPetugas', {
            user: req.user,
            counts,
            pengajuanList,
            detail,
            auditLogs,
            query: req.query
        })
    } catch (err) {
        console.error(err)
        req.flash('error', 'gagal memuat data dashboard petugas')
        return res.render('dashboardPetugas', {
            user: req.user,
            counts: {},
            pengajuanList: [],
            detail: null,
            auditLogs: [],
            query: req.query
        })
    }
})

route.get('/Audit-Log', cekSudahLogin, cekRole('Petugas'), async (req, res) => {
    const aksiFilter = (req.query.aksi || '').trim()
    const cariKet = (req.query.q_log || '').trim()

    try {
        const allPengajuan = await ambilSemuaPengajuan()
        const auditLogs = await ambilAuditLogs(aksiFilter, cariKet)
        const counts = hitungStatus(allPengajuan)

        return res.render('dashboardPetugas', {
            user: req.user,
            counts,
            pengajuanList: allPengajuan,
            detail: allPengajuan[0] || null,
            auditLogs,
            query: req.query
        })
    } catch (err) {
        console.error(err)
        req.flash('error', 'gagal memuat audit log')
        return res.redirect('/Dashboard-Petugas#audit-log')
    }
})

route.post('/pengajuan/:id/tindak-lanjut', cekSudahLogin, cekRole('Petugas'), async (req, res) => {
    const { id } = req.params
    const { status, pesan_siswa, catatan_internal } = req.body

    try {
        await pool.query(
            `UPDATE pengajuan_kondisi
             SET status_pengajuan = ?, pesan_siswa = ?, catatan_internal = ?, ditangani_oleh = ?
             WHERE id = ?`,
            [status, pesan_siswa || null, catatan_internal || null, req.user.id, id]
        )

        await catatAudit(
            req.user,
            'ubah',
            `mengubah status pengajuan #${id} menjadi "${status}"`
        )

        req.flash('success', 'tindak lanjut pengajuan berhasil disimpan')
        return res.redirect(`/Dashboard-Petugas?detailId=${id}#daftar-pengajuan`)
    } catch (err) {
        console.error(err)
        req.flash('error', 'gagal menyimpan tindak lanjut')
        return res.redirect(`/Dashboard-Petugas?detailId=${id}#detail-pengajuan`)
    }
})

module.exports = route