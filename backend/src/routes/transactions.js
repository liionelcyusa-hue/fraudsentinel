const express = require('express');
const r = express.Router();
const c = require('../controllers/transactionsController');
r.get('/', c.listTransactions);
r.post('/', c.createTransaction);
r.get('/:id', c.getTransaction);
r.patch('/:id/status', c.updateStatus);
module.exports = r;
