const express = require('express');
const r = express.Router();
const c = require('../controllers/usersController');
r.get('/', c.listUsers);
r.post('/', c.createUser);
r.get('/:id', c.getUser);
r.patch('/:id/flag', c.toggleFlag);
module.exports = r;
