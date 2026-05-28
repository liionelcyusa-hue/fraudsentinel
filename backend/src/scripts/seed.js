require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { faker } = require('@faker-js/faker');

const COUNTRIES = [
  { name: 'United States', lat: 37.09, lng: -95.71 },
  { name: 'United Kingdom', lat: 55.37, lng: -3.43 },
  { name: 'Germany', lat: 51.16, lng: 10.45 },
  { name: 'France', lat: 46.23, lng: 2.21 },
  { name: 'Canada', lat: 56.13, lng: -106.34 },
  { name: 'Australia', lat: -25.27, lng: 133.77 },
  { name: 'Brazil', lat: -14.23, lng: -51.92 },
  { name: 'India', lat: 20.59, lng: 78.96 },
  { name: 'Japan', lat: 36.20, lng: 138.25 },
  { name: 'South Africa', lat: -30.55, lng: 22.93 },
  { name: 'Nigeria', lat: 9.08, lng: 8.67 },
  { name: 'Mexico', lat: 23.63, lng: -102.55 },
  { name: 'Singapore', lat: 1.35, lng: 103.81 },
  { name: 'UAE', lat: 23.42, lng: 53.84 },
  { name: 'Netherlands', lat: 52.13, lng: 5.29 },
  { name: 'Russia', lat: 61.52, lng: 105.31 },
  { name: 'China', lat: 35.86, lng: 104.19 },
  { name: 'Argentina', lat: -38.41, lng: -63.61 },
  { name: 'Kenya', lat: -0.02, lng: 37.90 },
  { name: 'Turkey', lat: 38.96, lng: 35.24 },
];

const MERCHANTS = [
  { name: 'Amazon Prime', category: 'E-commerce' },
  { name: 'Netflix', category: 'Streaming' },
  { name: 'Uber Eats', category: 'Food Delivery' },
  { name: 'Apple Store', category: 'Electronics' },
  { name: 'Airbnb', category: 'Travel' },
  { name: 'Binance', category: 'Crypto Exchange' },
  { name: 'Walmart', category: 'Retail' },
  { name: 'Shell Gas', category: 'Fuel' },
  { name: 'Marriott Hotels', category: 'Hotels' },
  { name: 'Coinbase', category: 'Crypto Exchange' },
  { name: 'Spotify', category: 'Streaming' },
  { name: 'Steam', category: 'Gaming' },
  { name: 'PayPal', category: 'Payment' },
  { name: 'Revolut', category: 'Banking' },
  { name: 'Western Union', category: 'Remittance' },
  { name: 'Booking.com', category: 'Travel' },
  { name: 'eBay', category: 'E-commerce' },
  { name: 'Target', category: 'Retail' },
  { name: 'Unknown Vendor XR-09', category: 'Unknown' },
  { name: 'FastCash ATM', category: 'Cash Withdrawal' },
  { name: 'LuxuryGoods-Online', category: 'Luxury' },
  { name: 'CryptoSwap Pro', category: 'Crypto Exchange' },
  { name: 'Wire Transfer Int', category: 'Transfer' },
];

const DEVICES = [
  { os: 'Windows 11', browser: 'Chrome 124' },
  { os: 'macOS 14', browser: 'Safari 17' },
  { os: 'Android 14', browser: 'Chrome Mobile' },
  { os: 'iOS 17', browser: 'Safari Mobile' },
  { os: 'Ubuntu 22', browser: 'Firefox 126' },
  { os: 'Windows 10', browser: 'Edge 124' },
  { os: 'Android 13', browser: 'Samsung Browser' },
];

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const randFloat = (min, max, dec = 6) => parseFloat((Math.random() * (max - min) + min).toFixed(dec));
const randHex = () => faker.string.hexadecimal({ length: 40, prefix: '' });

async function seed() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'fraudsentinel',
    multipleStatements: true,
  });

  console.log('[SEED] Clearing old data...');
  await conn.query('SET FOREIGN_KEY_CHECKS=0');
  for (const t of ['audit_logs','device_fingerprints','ai_predictions','fraud_alerts','transactions','users','admins']) {
    await conn.query(`TRUNCATE TABLE ${t}`);
  }
  await conn.query('SET FOREIGN_KEY_CHECKS=1');

  // Admins
  const pw = await bcrypt.hash('Admin123!', 10);
  const adminList = [
    { name: 'Sarah Chen', email: 'sarah@fraudsentinel.io', role: 'superadmin' },
    { name: 'Marcus Webb', email: 'marcus@fraudsentinel.io', role: 'supervisor' },
    { name: 'Priya Patel', email: 'priya@fraudsentinel.io', role: 'analyst' },
    { name: 'James Okafor', email: 'james@fraudsentinel.io', role: 'analyst' },
  ];
  const adminIds = [];
  for (const a of adminList) {
    const [r] = await conn.query('INSERT INTO admins (name,email,password_hash,role,last_login) VALUES (?,?,?,?,NOW())', [a.name, a.email, pw, a.role]);
    adminIds.push(r.insertId);
  }
  console.log('[SEED] 4 admins created');

  // Users + devices
  const userIds = [], userCountries = [], userDevices = [];
  for (let i = 0; i < 50; i++) {
    const country = pick(COUNTRIES);
    const riskScore = randFloat(0, 100, 2);
    const [r] = await conn.query(
      'INSERT INTO users (full_name,email,phone,country,is_flagged,risk_score,created_at) VALUES (?,?,?,?,?,?,?)',
      [faker.person.fullName(), faker.internet.email(), faker.phone.number(), country.name, riskScore > 70, riskScore, faker.date.past({ years: 2 })]
    );
    userIds.push(r.insertId);
    userCountries.push(country);
    const devs = [];
    const numDevs = 1 + Math.floor(Math.random() * 3);
    for (let d = 0; d < numDevs; d++) {
      const dev = pick(DEVICES);
      const hash = randHex();
      await conn.query(
        'INSERT INTO device_fingerprints (user_id,device_hash,user_agent,os,browser,is_trusted,last_seen) VALUES (?,?,?,?,?,?,?)',
        [r.insertId, hash, faker.internet.userAgent(), dev.os, dev.browser, d === 0, faker.date.recent({ days: 30 })]
      );
      devs.push({ hash, ...dev, is_trusted: d === 0 });
    }
    userDevices.push(devs);
  }
  console.log('[SEED] 50 users + devices created');

  // Transactions
  const txnRows = [];
  for (let t = 0; t < 500; t++) {
    const idx = Math.floor(Math.random() * 50);
    const uid = userIds[idx];
    const uc = userCountries[idx];
    const devs = userDevices[idx];
    const isFraud = Math.random() < 0.15;
    const merchant = pick(MERCHANTS);
    const amount = isFraud ? randFloat(500, 15000, 2) : randFloat(5, 800, 2);
    let txnCountry = uc.name, lat, lng;
    if (isFraud && Math.random() > 0.4) {
      const fc = pick(COUNTRIES.filter(c => c.name !== uc.name));
      txnCountry = fc.name;
      lat = randFloat(fc.lat - 2, fc.lat + 2);
      lng = randFloat(fc.lng - 2, fc.lng + 2);
    } else {
      lat = randFloat(uc.lat - 1, uc.lat + 1);
      lng = randFloat(uc.lng - 1, uc.lng + 1);
    }
    const deviceId = (isFraud && Math.random() > 0.5) ? randHex() : devs[0].hash;
    const status = isFraud ? pick(['flagged', 'blocked', 'flagged']) : pick(['approved', 'approved', 'approved', 'pending']);
    const createdAt = faker.date.recent({ days: 30 });
    const [r] = await conn.query(
      `INSERT INTO transactions (user_id,amount,currency,merchant_name,merchant_category,transaction_type,ip_address,device_id,location_lat,location_lng,country,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [uid, amount, pick(['USD','EUR','GBP','USD','USD']), merchant.name, merchant.category, pick(['credit','debit','transfer','withdrawal']), faker.internet.ip(), deviceId, lat, lng, txnCountry, status, createdAt]
    );
    txnRows.push({ id: r.insertId, uid, isFraud, amount, status, createdAt, txnCountry, deviceId, uc });
  }
  console.log('[SEED] 500 transactions created');

  // AI predictions + alerts
  const alertTypes = ['velocity','geo_anomaly','device_mismatch','amount_spike','pattern_breach'];
  for (const tx of txnRows) {
    const prob = tx.isFraud ? randFloat(0.55, 0.99, 4) : randFloat(0.01, 0.38, 4);
    const decision = prob > 0.7 ? 'block' : prob > 0.4 ? 'review' : 'approve';
    const features = {
      amount_zscore: randFloat(0, 3, 4),
      geo_distance_km: tx.isFraud ? randFloat(500, 8000, 1) : randFloat(0, 100, 1),
      new_device_flag: tx.isFraud ? (Math.random() > 0.4 ? 1 : 0) : 0,
      velocity_1hr: tx.isFraud ? Math.floor(randFloat(3, 12, 0)) : Math.floor(randFloat(0, 2, 0)),
      time_anomaly: tx.isFraud ? randFloat(0.5, 1, 2) : randFloat(0, 0.3, 2),
      country_mismatch: tx.isFraud ? (Math.random() > 0.3 ? 1 : 0) : 0,
    };
    await conn.query(
      'INSERT INTO ai_predictions (transaction_id,model_version,fraud_probability,features_used,decision,inference_time_ms,created_at) VALUES (?,?,?,?,?,?,?)',
      [tx.id, 'v2.4.1', prob, JSON.stringify(features), decision, Math.floor(randFloat(12, 180, 0)), tx.createdAt]
    );
    if (tx.isFraud) {
      const sev = prob >= 0.85 ? 'critical' : prob >= 0.70 ? 'high' : prob >= 0.55 ? 'medium' : 'low';
      const isResolved = Math.random() > 0.6;
      await conn.query(
        'INSERT INTO fraud_alerts (transaction_id,user_id,alert_type,confidence_score,severity,is_resolved,resolved_by,created_at) VALUES (?,?,?,?,?,?,?,?)',
        [tx.id, tx.uid, pick(alertTypes), randFloat(60, 99, 2), sev, isResolved, isResolved ? pick(adminIds) : null, tx.createdAt]
      );
    }
  }

  // Audit logs
  for (let i = 0; i < 50; i++) {
    await conn.query(
      'INSERT INTO audit_logs (admin_id,action,target_type,target_id,details,created_at) VALUES (?,?,?,?,?,?)',
      [pick(adminIds), pick(['ALERT_RESOLVED','TRANSACTION_BLOCKED','USER_FLAGGED','TRANSACTION_APPROVED']), pick(['transaction','user','alert']), Math.floor(Math.random() * 500) + 1, JSON.stringify({ ip: faker.internet.ip() }), faker.date.recent({ days: 14 })]
    );
  }

  console.log('\n[SEED] ✅ Database seeded successfully!');
  console.log('[SEED] Demo admin credentials:');
  adminList.forEach(a => console.log(`  📧 ${a.email}  🔑 Admin123!  (${a.role})`));
  await conn.end();
}

seed().catch(err => { console.error('[SEED] Error:', err); process.exit(1); });
