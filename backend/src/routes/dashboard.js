// dashboard.js
const express = require('express');
const r = express.Router();
const c = require('../controllers/dashboardController');
r.get('/stats', c.getStats);
r.get('/live-feed', c.getLiveFeed);
r.get('/geo-data', c.getGeoData);
r.get('/trends', c.getTrends);
r.get('/alert-severity', c.getAlertSeverity);
module.exports = r;
