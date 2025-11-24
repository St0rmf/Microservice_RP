const { client, httpMetricsMiddleware } = require('./metrics');
const express = require('express');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const { authMiddleware } = require('./auth-middleware');
const { healthRouter } = require('./health');

const app = express();
app.use(bodyParser.json());
app.use(httpMetricsMiddleware('user-service'));


const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

app.use(authMiddleware);


app.use('/users/health', healthRouter);

// endpoint /metrics pour Prometheus
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', client.register.contentType);
    res.end(await client.register.metrics());
  } catch (err) {
    console.error('Error generating metrics', err);
    res.status(500).end();
  }
});

app.get('/users/me', async (req, res) => {
  res.json({
    id: req.user?.sub || 'fake-user-id',
    username: req.user?.preferred_username || 'demo',
    roles: req.user?.realm_access?.roles || []
  });
});

app.post('/users', async (req, res) => {
  const { email } = req.body;
  res.status(201).json({ message: 'User created (stub)', email });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`user-service running on port ${port}`);
});
