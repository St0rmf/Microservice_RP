const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    status: 'UP',
    service: 'order-service',
    timestamp: new Date().toISOString()
  });
});

module.exports = { healthRouter: router };
