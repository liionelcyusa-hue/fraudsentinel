const express = require('express');
const r = express.Router();
const c = require('../controllers/aiController');
const { aiRateLimiter } = require('../middlewares/rateLimiter');
r.post('/predict', aiRateLimiter, c.predict);
module.exports = r;
