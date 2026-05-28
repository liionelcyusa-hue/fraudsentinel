const express = require('express');
const r = express.Router();
const c = require('../controllers/alertsController');
r.get('/', c.listAlerts);
r.get('/:id', c.getAlert);
r.patch('/:id/resolve', c.resolveAlert);
module.exports = r;
