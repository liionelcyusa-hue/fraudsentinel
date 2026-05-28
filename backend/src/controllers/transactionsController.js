const { pool } = require('../config/db');
const { scoreTransaction, alertType, severity } = require('../services/aiScoringService');

async function listTransactions(req, res, next) {
  try {
    const { page=1, limit=20, status, dateFrom, dateTo, country, minAmount, maxAmount, search, sortBy='created_at', sortDir='DESC' } = req.query;
    const offset = (parseInt(page)-1) * parseInt(limit);
    const conds = [], params = [];
    if (status) { conds.push('t.status=?'); params.push(status); }
    if (dateFrom) { conds.push('t.created_at>=?'); params.push(dateFrom); }
    if (dateTo) { conds.push('t.created_at<=?'); params.push(dateTo+' 23:59:59'); }
    if (country) { conds.push('t.country LIKE ?'); params.push(`%${country}%`); }
    if (minAmount) { conds.push('t.amount>=?'); params.push(parseFloat(minAmount)); }
    if (maxAmount) { conds.push('t.amount<=?'); params.push(parseFloat(maxAmount)); }
    if (search) { conds.push('(u.full_name LIKE ? OR t.merchant_name LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    const where = conds.length ? 'WHERE '+conds.join(' AND ') : '';
    const safe = ['created_at','amount','status'].includes(sortBy) ? `t.${sortBy}` : 't.created_at';
    const dir = sortDir.toUpperCase()==='ASC' ? 'ASC' : 'DESC';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) total FROM transactions t JOIN users u ON t.user_id=u.id ${where}`, params);
    const [rows] = await pool.query(`SELECT t.*, u.full_name, u.email, u.risk_score, ap.fraud_probability, ap.decision, ap.inference_time_ms FROM transactions t JOIN users u ON t.user_id=u.id LEFT JOIN ai_predictions ap ON ap.transaction_id=t.id ${where} ORDER BY ${safe} ${dir} LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);
    res.json({ success: true, data: rows, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
}

async function getTransaction(req, res, next) {
  try {
    const [[txn]] = await pool.query(`SELECT t.*, u.full_name, u.email, u.phone, u.country user_country, u.risk_score, ap.fraud_probability, ap.decision, ap.features_used, ap.model_version, ap.inference_time_ms, fa.alert_type, fa.confidence_score, fa.severity, fa.is_resolved FROM transactions t JOIN users u ON t.user_id=u.id LEFT JOIN ai_predictions ap ON ap.transaction_id=t.id LEFT JOIN fraud_alerts fa ON fa.transaction_id=t.id WHERE t.id=?`, [req.params.id]);
    if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found', code: 'NOT_FOUND' });
    const [devs] = await pool.query('SELECT * FROM device_fingerprints WHERE device_hash=? LIMIT 1', [txn.device_id]);
    txn.device_info = devs[0] || null;
    res.json({ success: true, data: txn });
  } catch (err) { next(err); }
}

async function createTransaction(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const {
      user_id,
      amount,
      currency='USD',
      merchant_name='',
      merchant_category='',
      transaction_type='debit',
      ip_address='',
      device_id='',
      location_lat=null,
      location_lng=null,
      country='',
      status,
    } = req.body;

    if (!user_id || amount === undefined || amount === '') return res.status(400).json({ success: false, message: 'user_id and amount are required', code: 'MISSING_FIELDS' });
    if (!['credit','debit','transfer','withdrawal'].includes(transaction_type)) return res.status(400).json({ success: false, message: 'Invalid transaction type', code: 'INVALID_TYPE' });

    const [userRows] = await conn.query('SELECT * FROM users WHERE id=?', [user_id]);
    if (!userRows.length) return res.status(404).json({ success: false, message: 'User not found', code: 'NOT_FOUND' });

    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return res.status(400).json({ success: false, message: 'Amount must be greater than zero', code: 'INVALID_AMOUNT' });

    const txnData = {
      user_id: parseInt(user_id),
      amount: numericAmount,
      currency: currency || 'USD',
      merchant_name: merchant_name || 'Unknown merchant',
      merchant_category,
      transaction_type,
      ip_address,
      device_id,
      location_lat: location_lat === '' ? null : location_lat,
      location_lng: location_lng === '' ? null : location_lng,
      country: country || userRows[0].country,
      created_at: new Date(),
    };

    const [amounts] = await conn.query('SELECT amount FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 50', [user_id]);
    const [devices] = await conn.query('SELECT device_hash FROM device_fingerprints WHERE user_id=? AND is_trusted=true', [user_id]);
    const [lastTxn] = await conn.query('SELECT location_lat, location_lng FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 1', [user_id]);
    const [[{cnt}]] = await conn.query('SELECT COUNT(*) cnt FROM transactions WHERE user_id=? AND created_at>=DATE_SUB(NOW(),INTERVAL 1 HOUR)', [user_id]);
    const [hours] = await conn.query('SELECT HOUR(created_at) h FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 100', [user_id]);

    const result = await scoreTransaction(txnData, {
      userAmounts: amounts.map(r => parseFloat(r.amount)),
      userCountry: userRows[0].country,
      trustedDevices: devices.map(r => r.device_hash),
      recentTxnCount: cnt,
      lastTxnLat: lastTxn[0]?.location_lat || null,
      lastTxnLng: lastTxn[0]?.location_lng || null,
      userHours: hours.map(r => r.h),
    });

    const finalStatus = status && ['approved','blocked','flagged','pending'].includes(status)
      ? status
      : result.decision === 'block' ? 'blocked' : result.decision === 'review' ? 'flagged' : 'approved';

    await conn.beginTransaction();
    const [inserted] = await conn.query(
      `INSERT INTO transactions (user_id,amount,currency,merchant_name,merchant_category,transaction_type,ip_address,device_id,location_lat,location_lng,country,status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [txnData.user_id, txnData.amount, txnData.currency, txnData.merchant_name, txnData.merchant_category, txnData.transaction_type, txnData.ip_address, txnData.device_id, txnData.location_lat, txnData.location_lng, txnData.country, finalStatus]
    );
    const transactionId = inserted.insertId;
    await conn.query('INSERT INTO ai_predictions (transaction_id,model_version,fraud_probability,features_used,decision,inference_time_ms) VALUES (?,?,?,?,?,?)',
      [transactionId, result.model_version, result.fraud_probability, JSON.stringify(result.features_used), result.decision, result.inference_time_ms]);
    if (result.decision !== 'approve') {
      await conn.query('INSERT INTO fraud_alerts (transaction_id,user_id,alert_type,confidence_score,severity) VALUES (?,?,?,?,?)',
        [transactionId, txnData.user_id, alertType(result.features_used), parseFloat((result.fraud_probability*100).toFixed(2)), severity(result.fraud_probability)]);
    }
    await conn.query('INSERT INTO audit_logs (admin_id,action,target_type,target_id,details) VALUES (?,?,?,?,?)', [req.admin.id, 'TRANSACTION_CREATED', 'transaction', transactionId, JSON.stringify({ status: finalStatus })]);
    await conn.commit();

    const [[txn]] = await pool.query(`SELECT t.*, u.full_name, u.email, u.risk_score, ap.fraud_probability, ap.decision, ap.inference_time_ms FROM transactions t JOIN users u ON t.user_id=u.id LEFT JOIN ai_predictions ap ON ap.transaction_id=t.id WHERE t.id=?`, [transactionId]);
    res.status(201).json({ success: true, message: 'Transaction created', data: txn });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
}

async function updateStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['approved','blocked','flagged','pending'].includes(status)) return res.status(400).json({ success: false, message: 'Invalid status', code: 'INVALID_STATUS' });
    await pool.query('UPDATE transactions SET status=? WHERE id=?', [status, req.params.id]);
    await pool.query('INSERT INTO audit_logs (admin_id,action,target_type,target_id,details) VALUES (?,?,?,?,?)', [req.admin.id, `TRANSACTION_${status.toUpperCase()}`, 'transaction', req.params.id, JSON.stringify({ status })]);
    res.json({ success: true, message: 'Status updated' });
  } catch (err) { next(err); }
}

module.exports = { listTransactions, createTransaction, getTransaction, updateStatus };
