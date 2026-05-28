const { pool } = require('../config/db');

async function listUsers(req, res, next) {
  try {
    const { page=1, limit=20 } = req.query;
    const offset = (parseInt(page)-1)*parseInt(limit);
    const [[{total}]] = await pool.query('SELECT COUNT(*) total FROM users');
    const [rows] = await pool.query(`SELECT u.id, u.full_name, u.email, u.phone, u.country, u.created_at, u.is_flagged, u.risk_score, COUNT(t.id) total_transactions, COALESCE(SUM(t.status IN ('flagged','blocked')),0) flagged_transactions, MAX(t.created_at) last_activity FROM users u LEFT JOIN transactions t ON t.user_id=u.id GROUP BY u.id, u.full_name, u.email, u.phone, u.country, u.created_at, u.is_flagged, u.risk_score ORDER BY u.created_at DESC LIMIT ? OFFSET ?`, [parseInt(limit), offset]);
    res.json({ success: true, data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
}

async function createUser(req, res, next) {
  try {
    const { full_name, email, phone='', country='', risk_score=0, is_flagged=false } = req.body;
    if (!full_name || !email) return res.status(400).json({ success: false, message: 'Full name and email are required', code: 'MISSING_FIELDS' });
    if (full_name.trim().length < 2) return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters', code: 'INVALID_NAME' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Invalid email address', code: 'INVALID_EMAIL' });

    const score = Math.max(0, Math.min(100, parseFloat(risk_score) || 0));
    const [result] = await pool.query(
      'INSERT INTO users (full_name,email,phone,country,risk_score,is_flagged) VALUES (?,?,?,?,?,?)',
      [full_name.trim(), email.toLowerCase().trim(), phone.trim(), country.trim(), score, is_flagged ? 1 : 0]
    );
    const [[user]] = await pool.query('SELECT * FROM users WHERE id=?', [result.insertId]);
    await pool.query('INSERT INTO audit_logs (admin_id,action,target_type,target_id,details) VALUES (?,?,?,?,?)', [req.admin.id, 'USER_CREATED', 'user', result.insertId, JSON.stringify({ email: user.email })]);
    res.status(201).json({ success: true, message: 'User created', data: user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'A user with this email already exists', code: 'DUPLICATE_EMAIL' });
    next(err);
  }
}

async function getUser(req, res, next) {
  try {
    const [[user]] = await pool.query('SELECT * FROM users WHERE id=?', [req.params.id]);
    if (!user) return res.status(404).json({ success: false, message: 'User not found', code: 'NOT_FOUND' });
    const [transactions] = await pool.query('SELECT t.*, ap.fraud_probability, ap.decision FROM transactions t LEFT JOIN ai_predictions ap ON ap.transaction_id=t.id WHERE t.user_id=? ORDER BY t.created_at DESC', [req.params.id]);
    const [devices] = await pool.query('SELECT * FROM device_fingerprints WHERE user_id=? ORDER BY last_seen DESC', [req.params.id]);
    const [alerts] = await pool.query('SELECT fa.*, t.amount, t.merchant_name FROM fraud_alerts fa JOIN transactions t ON fa.transaction_id=t.id WHERE fa.user_id=? ORDER BY fa.created_at DESC LIMIT 10', [req.params.id]);
    res.json({ success: true, data: { ...user, transactions, devices, alerts } });
  } catch (err) { next(err); }
}

async function toggleFlag(req, res, next) {
  try {
    const { is_flagged } = req.body;
    await pool.query('UPDATE users SET is_flagged=? WHERE id=?', [is_flagged?1:0, req.params.id]);
    await pool.query('INSERT INTO audit_logs (admin_id,action,target_type,target_id,details) VALUES (?,?,?,?,?)', [req.admin.id, is_flagged?'USER_FLAGGED':'USER_CLEARED', 'user', req.params.id, JSON.stringify({ is_flagged })]);
    res.json({ success: true, message: `User ${is_flagged?'flagged':'cleared'}` });
  } catch (err) { next(err); }
}

module.exports = { listUsers, createUser, getUser, toggleFlag };
