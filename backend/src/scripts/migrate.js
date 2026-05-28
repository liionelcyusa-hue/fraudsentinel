require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mysql = require('mysql2/promise');

async function migrate() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  const dbName = process.env.DB_NAME || 'fraudsentinel';
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await conn.query(`USE \`${dbName}\``);
  console.log(`[MIGRATE] Using database: ${dbName}`);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS admins (
      id INT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role ENUM('analyst','supervisor','superadmin') NOT NULL DEFAULT 'analyst',
      last_login TIMESTAMP NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INT PRIMARY KEY AUTO_INCREMENT,
      full_name VARCHAR(100) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      phone VARCHAR(20),
      country VARCHAR(60),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      is_flagged BOOLEAN DEFAULT false,
      risk_score DECIMAL(5,2) DEFAULT 0.00
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      amount DECIMAL(12,2) NOT NULL,
      currency VARCHAR(10) DEFAULT 'USD',
      merchant_name VARCHAR(150),
      merchant_category VARCHAR(80),
      transaction_type ENUM('credit','debit','transfer','withdrawal') NOT NULL,
      ip_address VARCHAR(45),
      device_id VARCHAR(100),
      location_lat DECIMAL(9,6),
      location_lng DECIMAL(9,6),
      country VARCHAR(60),
      status ENUM('pending','approved','flagged','blocked') DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_user_id (user_id),
      INDEX idx_status (status),
      INDEX idx_created_at (created_at)
    );

    CREATE TABLE IF NOT EXISTS fraud_alerts (
      id INT PRIMARY KEY AUTO_INCREMENT,
      transaction_id INT NOT NULL,
      user_id INT NOT NULL,
      alert_type ENUM('velocity','geo_anomaly','device_mismatch','amount_spike','pattern_breach') NOT NULL,
      confidence_score DECIMAL(5,2),
      severity ENUM('low','medium','high','critical') NOT NULL,
      is_resolved BOOLEAN DEFAULT false,
      resolved_by INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (resolved_by) REFERENCES admins(id) ON DELETE SET NULL,
      INDEX idx_severity (severity),
      INDEX idx_is_resolved (is_resolved)
    );

    CREATE TABLE IF NOT EXISTS ai_predictions (
      id INT PRIMARY KEY AUTO_INCREMENT,
      transaction_id INT NOT NULL,
      model_version VARCHAR(30) DEFAULT 'v2.4.1',
      fraud_probability DECIMAL(5,4),
      features_used JSON,
      decision ENUM('approve','review','block') NOT NULL,
      inference_time_ms INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS device_fingerprints (
      id INT PRIMARY KEY AUTO_INCREMENT,
      user_id INT NOT NULL,
      device_hash VARCHAR(255) NOT NULL,
      user_agent TEXT,
      os VARCHAR(60),
      browser VARCHAR(60),
      is_trusted BOOLEAN DEFAULT false,
      last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT PRIMARY KEY AUTO_INCREMENT,
      admin_id INT NOT NULL,
      action VARCHAR(150) NOT NULL,
      target_type VARCHAR(60),
      target_id INT,
      details JSON,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );
  `);

  console.log('[MIGRATE] All tables created successfully');
  await conn.end();
}

migrate().catch(err => { console.error('[MIGRATE] Error:', err); process.exit(1); });
