const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    status: 'UP',
    service: 'user-service',
    timestamp: new Date()
  });
});

module.exports = { healthRouter: router };

