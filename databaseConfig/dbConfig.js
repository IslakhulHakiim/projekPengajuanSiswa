require('dotenv').config()

const mysql = require('mysql2/promise')

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pendataan_siswa',
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 15,
    waitForConnections: true,
    queueLimit: 0,
    charset: 'utf8mb4'
})

const getUserByUsername = async (username) => {
    const [rows] = await pool.execute(
        'SELECT * FROM users WHERE username = ? LIMIT 1',
        [username]
    )
    return rows[0] || null
}

const getUserById = async (id) => {
    const [rows] = await pool.execute(
        'SELECT * FROM users WHERE id = ? LIMIT 1',
        [id]
    )
    return rows[0] || null
}

module.exports = { pool, getUserByUsername, getUserById }