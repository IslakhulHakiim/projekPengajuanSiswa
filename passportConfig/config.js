const LocalStrategy = require('passport-local').Strategy
const bcrypt = require('bcrypt')
const db = require('../databaseConfig/dbConfig')
const pool = db.pool || db

module.exports = function (passport) {
    passport.use(
        new LocalStrategy(
            {
                usernameField: 'username',
                passwordField: 'password'
            },
            async (username, password, done) => {
                try {
                    const [rows] = await pool.query(
                        'SELECT * FROM users WHERE username = ? LIMIT 1',
                        [username]
                    )

                    if (!rows || rows.length === 0) {
                        return done(null, false, { message: 'username tidak ditemukan' })
                    }

                    const user = rows[0]

                    if (!user.is_active) {
                        return done(null, false, { message: 'akun sedang nonaktif' })
                    }

                    if (!password || !user.password_hash) {
                        return done(null, false, { message: 'password belum diatur di database' })
                    }

                    const cocok = await bcrypt.compare(password, user.password_hash)

                    if (!cocok) {
                        return done(null, false, { message: 'password salah' })
                    }

                    return done(null, user)
                } catch (err) {
                    return done(err)
                }
            }
        )
    )

    passport.serializeUser((user, done) => {
        done(null, user.id)
    })

    passport.deserializeUser(async (id, done) => {
        try {
            const [rows] = await pool.query(
                'SELECT id, username, nama_lengkap, role, kelas, is_active FROM users WHERE id = ? LIMIT 1',
                [id]
            )

            if (!rows || rows.length === 0) {
                return done(null, false)
            }

            return done(null, rows[0])
        } catch (err) {
            return done(err)
        }
    })
}