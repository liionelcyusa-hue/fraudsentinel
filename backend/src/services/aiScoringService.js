'use strict';

const WEIGHTS = { amount_zscore: 0.25, geo_distance_km: 0.20, new_device_flag: 0.20, velocity_1hr: 0.15, time_anomaly: 0.10, country_mismatch: 0.10 };
const MODEL_VERSION = 'v2.4.1';

function haversine(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return 0;
  const R = 6371, toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function clamp(v, min=0, max=1) { return Math.min(max, Math.max(min, v)); }
function norm(v, min, max) { return max === min ? 0 : clamp((v - min) / (max - min)); }

async function scoreTransaction(txn, context) {
  const start = Date.now();
  const { amount, location_lat, location_lng, device_id, country: txnCountry, created_at } = txn;
  const { userAmounts=[], userCountry='', trustedDevices=[], recentTxnCount=0, lastTxnLat=null, lastTxnLng=null, userHours=[] } = context;

  // 1. Amount z-score
  let amountScore = 0;
  if (userAmounts.length > 1) {
    const mean = userAmounts.reduce((a,b) => a+b, 0) / userAmounts.length;
    const std  = Math.sqrt(userAmounts.reduce((s,v) => s+(v-mean)**2, 0) / userAmounts.length);
    amountScore = std > 0 ? norm(Math.abs((amount - mean) / std), 0, 5) : 0;
  }

  // 2. Geo distance
  const distKm = haversine(lastTxnLat, lastTxnLng, location_lat, location_lng);
  const geoScore = norm(distKm, 0, 10000);

  // 3. New device
  const deviceScore = trustedDevices.includes(device_id) ? 0 : 1;

  // 4. Velocity
  const velocityScore = norm(recentTxnCount, 0, 10);

  // 5. Time anomaly
  let timeScore = 0;
  if (created_at && userHours.length > 5) {
    const h = new Date(created_at).getUTCHours();
    const near = userHours.filter(uh => Math.abs(uh - h) <= 2).length;
    timeScore = clamp(1 - (near / userHours.length) * 5);
  }

  // 6. Country mismatch
  const countryScore = (userCountry && txnCountry && userCountry.toLowerCase() !== txnCountry.toLowerCase()) ? 1 : 0;

  const features = {
    amount_zscore:    parseFloat(amountScore.toFixed(4)),
    geo_distance_km:  parseFloat(geoScore.toFixed(4)),
    new_device_flag:  deviceScore,
    velocity_1hr:     parseFloat(velocityScore.toFixed(4)),
    time_anomaly:     parseFloat(timeScore.toFixed(4)),
    country_mismatch: countryScore,
  };

  const prob = clamp(Object.entries(features).reduce((s, [k, v]) => s + v * WEIGHTS[k], 0));

  return {
    fraud_probability: parseFloat(prob.toFixed(4)),
    decision: prob > 0.7 ? 'block' : prob > 0.4 ? 'review' : 'approve',
    features_used: features,
    inference_time_ms: Date.now() - start,
    model_version: MODEL_VERSION,
  };
}

function alertType(features) {
  const map = { amount_zscore:'amount_spike', geo_distance_km:'geo_anomaly', new_device_flag:'device_mismatch', velocity_1hr:'velocity', time_anomaly:'pattern_breach', country_mismatch:'geo_anomaly' };
  const top = Object.entries(features).sort(([,a],[,b]) => b-a)[0][0];
  return map[top] || 'pattern_breach';
}

function severity(prob) {
  return prob >= 0.85 ? 'critical' : prob >= 0.70 ? 'high' : prob >= 0.55 ? 'medium' : 'low';
}

module.exports = { scoreTransaction, alertType, severity };
