const { pool } = require('../config/db');

async function listAlerts(req, res, next) {
  try {
    const { page=1, limit=20, severity, is_resolved, alert_type } = req.query;
    const offset = (parseInt(page)-1)*parseInt(limit);
    const conds=[], params=[];
    if (severity) { conds.push('fa.severity=?'); params.push(severity); }
    if (is_resolved!==undefined && is_resolved!=='') { conds.push('fa.is_resolved=?'); params.push(is_resolved==='true'?1:0); }
    if (alert_type) { conds.push('fa.alert_type=?'); params.push(alert_type); }
    const where = conds.length ? 'WHERE '+conds.join(' AND ') : '';
    const [[{total}]] = await pool.query(`SELECT COUNT(*) total FROM fraud_alerts fa ${where}`, params);
    const [rows] = await pool.query(`SELECT fa.*, t.amount, t.currency, t.merchant_name, t.status txn_status, u.full_name, u.email, a.name resolved_by_name FROM fraud_alerts fa JOIN transactions t ON fa.transaction_id=t.id JOIN users u ON fa.user_id=u.id LEFT JOIN admins a ON fa.resolved_by=a.id ${where} ORDER BY fa.created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);
    res.json({ success: true, data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
}

async function getAlert(req, res, next) {
  try {
    const [[alert]] = await pool.query(`SELECT fa.*, t.*, u.full_name, u.email, u.risk_score, a.name resolved_by_name FROM fraud_alerts fa JOIN transactions t ON fa.transaction_id=t.id JOIN users u ON fa.user_id=u.id LEFT JOIN admins a ON fa.resolved_by=a.id WHERE fa.id=?`, [req.params.id]);
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found', code: 'NOT_FOUND' });
    res.json({ success: true, data: alert });
  } catch (err) { next(err); }
}

async function resolveAlert(req, res, next) {
  try {
    const [[alert]] = await pool.query('SELECT * FROM fraud_alerts WHERE id=?', [req.params.id]);
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found', code: 'NOT_FOUND' });
    if (alert.is_resolved) return res.status(400).json({ success: false, message: 'Already resolved', code: 'ALREADY_RESOLVED' });
    await pool.query('UPDATE fraud_alerts SET is_resolved=true, resolved_by=? WHERE id=?', [req.admin.id, req.params.id]);
    await pool.query('INSERT INTO audit_logs (admin_id,action,target_type,target_id,details) VALUES (?,?,?,?,?)', [req.admin.id, 'ALERT_RESOLVED', 'alert', req.params.id, JSON.stringify({ alert_id: req.params.id })]);
    res.json({ success: true, message: 'Alert resolved' });
  } catch (err) { next(err); }
}

module.exports = { listAlerts, getAlert, resolveAlert };
