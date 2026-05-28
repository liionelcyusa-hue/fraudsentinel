const { pool } = require('../config/db');

async function getStats(req, res, next) {
  try {
    const todayStr = new Date().toISOString().slice(0, 10);
    const yest = new Date(); yest.setDate(yest.getDate() - 1);
    const yestStr = yest.toISOString().slice(0, 10);

    const [[t]] = await pool.query(`SELECT COUNT(*) total, SUM(status IN ('flagged','blocked')) fraud_count, SUM(status='blocked') blocked_count, SUM(IF(status IN ('flagged','blocked'), amount, 0)) revenue_at_risk FROM transactions WHERE DATE(created_at)=?`, [todayStr]);
    const [[y]] = await pool.query(`SELECT COUNT(*) total, SUM(status IN ('flagged','blocked')) fraud_count, SUM(status='blocked') blocked_count FROM transactions WHERE DATE(created_at)=?`, [yestStr]);

    const pct = (a, b) => b > 0 ? parseFloat(((a - b) / b * 100).toFixed(1)) : 0;
    res.json({ success: true, data: {
      total_transactions_today: t.total || 0,
      fraud_detected: t.fraud_count || 0,
      blocked_count: t.blocked_count || 0,
      revenue_at_risk: parseFloat(t.revenue_at_risk || 0).toFixed(2),
      fraud_rate: t.total > 0 ? parseFloat(((t.fraud_count / t.total) * 100).toFixed(1)) : 0,
      changes: { total: pct(t.total, y.total), fraud: pct(t.fraud_count, y.fraud_count), blocked: pct(t.blocked_count, y.blocked_count) },
    }});
  } catch (err) { next(err); }
}

async function getLiveFeed(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT t.*, u.full_name, u.risk_score, ap.fraud_probability, ap.decision FROM transactions t JOIN users u ON t.user_id=u.id LEFT JOIN ai_predictions ap ON ap.transaction_id=t.id ORDER BY t.created_at DESC LIMIT 20`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

async function getGeoData(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT t.country, AVG(t.location_lat) lat, AVG(t.location_lng) lng, COUNT(*) count, MAX(fa.severity) severity FROM transactions t LEFT JOIN fraud_alerts fa ON fa.transaction_id=t.id WHERE t.status IN ('flagged','blocked') GROUP BY t.country HAVING lat IS NOT NULL ORDER BY count DESC LIMIT 50`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

async function getTrends(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT DATE(created_at) date, COUNT(*) total, SUM(status IN ('flagged','blocked')) fraudulent, SUM(status='approved') approved FROM transactions WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) GROUP BY DATE(created_at) ORDER BY date ASC`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

async function getAlertSeverity(req, res, next) {
  try {
    const [rows] = await pool.query(`SELECT severity, COUNT(*) count FROM fraud_alerts WHERE is_resolved=false GROUP BY severity`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
}

module.exports = { getStats, getLiveFeed, getGeoData, getTrends, getAlertSeverity };
