const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { getJwtSecret } = require('../config/auth');

function signToken(admin) {
  return jwt.sign(
    { id: admin.id, email: admin.email, role: admin.role, name: admin.name },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

function setCookie(res, token) {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email and password are required', code: 'MISSING_FIELDS' });
    if (name.trim().length < 2) return res.status(400).json({ success: false, message: 'Name must be at least 2 characters', code: 'INVALID_NAME' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Invalid email address', code: 'INVALID_EMAIL' });
    if (password.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters', code: 'WEAK_PASSWORD' });

    const [existing] = await pool.query('SELECT id FROM admins WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing.length) return res.status(409).json({ success: false, message: 'An account with this email already exists', code: 'DUPLICATE_EMAIL' });

    const allowedRoles = ['analyst', 'supervisor', 'superadmin'];
    const assignedRole = allowedRoles.includes(role) ? role : 'analyst';
    const password_hash = await bcrypt.hash(password, 12);

    const [result] = await pool.query(
      'INSERT INTO admins (name, email, password_hash, role, last_login) VALUES (?, ?, ?, ?, NOW())',
      [name.trim(), email.toLowerCase().trim(), password_hash, assignedRole]
    );

    const adminObj = { id: result.insertId, name: name.trim(), email: email.toLowerCase().trim(), role: assignedRole };
    const token = signToken(adminObj);
    setCookie(res, token);

    res.status(201).json({ success: true, message: 'Account created successfully', data: { token, admin: adminObj } });
  } catch (err) { next(err); }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required', code: 'MISSING_FIELDS' });

    const [rows] = await pool.query('SELECT * FROM admins WHERE email = ?', [email.toLowerCase().trim()]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials', code: 'INVALID_CREDENTIALS' });
    }

    const admin = rows[0];
    await pool.query('UPDATE admins SET last_login = NOW() WHERE id = ?', [admin.id]);

    const adminObj = { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
    const token = signToken(adminObj);
    setCookie(res, token);

    res.json({ success: true, data: { token, admin: adminObj } });
  } catch (err) { next(err); }
}

async function logout(req, res) {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out' });
}

async function me(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT id, name, email, role, last_login FROM admins WHERE id = ?', [req.admin.id]);
    res.json({ success: true, data: rows[0] || null });
  } catch (err) { next(err); }
}

module.exports = { register, login, logout, me };
