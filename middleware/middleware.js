const cekSudahLogin = (req, res, next) => {
    if (req.isAuthenticated() && req.user) {
        return next()
    }
    req.flash('error', 'login dulu sebelum masuk ke halaman ini')
    return res.redirect('/')
}

const cekBelumLogin = (req, res, next) => {
    if (req.isAuthenticated() && req.user) {
        const role = (req.user.role || '').toLowerCase()
        if (role === 'petugas') {
            return res.redirect('/Dashboard-Petugas')
        }
        return res.redirect('/Dashboard-Siswa')
    }
    return next()
}

const cekRole = (...rolesDiizinkan) => {
    const allowed = rolesDiizinkan.map((r) => String(r).toLowerCase())

    return (req, res, next) => {
        if (!req.isAuthenticated() || !req.user) {
            req.flash('error', 'sesi login tidak valid, silakan login ulang')
            return res.redirect('/')
        }

        const roleUser = String(req.user.role || '').toLowerCase()

        if (allowed.includes(roleUser)) {
            return next()
        }

        if (roleUser === 'petugas') {
            return res.redirect('/Dashboard-Petugas')
        }
        return res.redirect('/Dashboard-Siswa')
    }
}

module.exports = { cekSudahLogin, cekBelumLogin, cekRole }