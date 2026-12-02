require('dotenv').config()

const express = require('express')
const app = express()
const path = require('path')
const route = require('./Routes/route')
const initialize = require('./passportConfig/config')
const { pool, getUserByUsername } = require('./databaseConfig/dbConfig')
const bcrypt = require('bcrypt')

const passport = require('passport')
const flash = require('express-flash')
const session = require('express-session')

initialize(passport, getUserByUsername)

app.use(express.static(path.join(__dirname, 'Public')))
app.use(express.urlencoded({ extended: false }))
app.use(flash())
app.use(session({
    secret: process.env.SESSION_SECRET || '129012',
    resave: false,
    saveUninitialized: false
}))
app.use(passport.initialize())
app.use(passport.session())
app.set('views', path.join(__dirname, 'Views'))
app.set('view engine', 'ejs')

app.use('/', route)

async function siapkanAkunDefault() {
    try {
        const [rows] = await pool.query('SELECT COUNT(*) AS jumlah FROM users')
        if (rows[0].jumlah === 0) {
            const hashSiswa = await bcrypt.hash('siswa123', 10)
            const hashPetugas = await bcrypt.hash('admin123', 10)

            await pool.query(
                `INSERT INTO users (username, password_hash, nama_lengkap, role, kelas) VALUES
                (?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?),
                (?, ?, ?, ?, ?)`,
                [
                    'islakhulHakiim', hashSiswa, 'Muhammad Islakhul Hakiim', 'Siswa', 'XI RPL C',
                    'panjiPrabasworo', hashSiswa, 'Panji Prabasworo Putro Suryo', 'Siswa', 'XI RPL C',
                    'buFia', hashPetugas, 'Alfia Ramadania', 'Petugas', null
                ]
            )
            console.log('Akun default otomatis ditambahkan.')
        }
    } catch (err) {
        console.error('Gagal terhubung ke MySQL:', err.message)
    }
}

siapkanAkunDefault()

const PORT = Number(process.env.PORT) || 5000
app.listen(PORT, () => {
    console.log(`Server berjalan di port http://localhost:${PORT}`)
})