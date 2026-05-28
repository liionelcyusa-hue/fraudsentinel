const { pool } = require('../config/db');
const { scoreTransaction, alertType, severity } = require('../services/aiScoringService');

async function predict(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const txnData = req.body;
    const { user_id, amount } = txnData;
    if (!user_id || !amount) return res.status(400).json({ success: false, message: 'user_id and amount are required', code: 'MISSING_FIELDS' });

    const [userRows] = await conn.query('SELECT * FROM users WHERE id=?', [user_id]);
    if (!userRows.length) return res.status(404).json({ success: false, message: 'User not found', code: 'NOT_FOUND' });

    const [amounts]  = await conn.query('SELECT amount FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 50', [user_id]);
    const [devices]  = await conn.query('SELECT device_hash FROM device_fingerprints WHERE user_id=? AND is_trusted=true', [user_id]);
    const [lastTxn]  = await conn.query('SELECT location_lat, location_lng FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 1', [user_id]);
    const [[{cnt}]]  = await conn.query('SELECT COUNT(*) cnt FROM transactions WHERE user_id=? AND created_at>=DATE_SUB(NOW(),INTERVAL 1 HOUR)', [user_id]);
    const [hours]    = await conn.query('SELECT HOUR(created_at) h FROM transactions WHERE user_id=? ORDER BY created_at DESC LIMIT 100', [user_id]);

    const ctx = {
      userAmounts: amounts.map(r => parseFloat(r.amount)),
      userCountry: userRows[0].country,
      trustedDevices: devices.map(r => r.device_hash),
      recentTxnCount: cnt,
      lastTxnLat: lastTxn[0]?.location_lat || null,
      lastTxnLng: lastTxn[0]?.location_lng || null,
      userHours: hours.map(r => r.h),
    };

    const result = await scoreTransaction(txnData, ctx);
    const type = alertType(result.features_used);
    const sev  = severity(result.fraud_probability);

    await conn.beginTransaction();
    await conn.query('INSERT INTO ai_predictions (transaction_id,model_version,fraud_probability,features_used,decision,inference_time_ms) VALUES (?,?,?,?,?,?)',
      [txnData.id||null, result.model_version, result.fraud_probability, JSON.stringify(result.features_used), result.decision, result.inference_time_ms]);
    if (result.decision !== 'approve' && txnData.id) {
      await conn.query('INSERT INTO fraud_alerts (transaction_id,user_id,alert_type,confidence_score,severity) VALUES (?,?,?,?,?)',
        [txnData.id, user_id, type, parseFloat((result.fraud_probability*100).toFixed(2)), sev]);
    }
    await conn.commit();

    res.json({ success: true, data: { ...result, confidence_score: parseFloat((result.fraud_probability*100).toFixed(2)), alert_type: type, severity: sev } });
  } catch (err) { await conn.rollback(); next(err); }
  finally { conn.release(); }
}

module.exports = { predict };
