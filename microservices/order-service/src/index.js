const { client, httpMetricsMiddleware } = require('./metrics');
const express = require('express');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const { authMiddleware } = require('./auth-middleware');
const { healthRouter } = require('./health');

const app = express();
app.use(bodyParser.json());
app.use(httpMetricsMiddleware('user-service'));


// DB pour plus tard si tu veux persister les commandes
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Auth globale (sauf health)
app.use(authMiddleware);

// Health
app.use('/orders/health', healthRouter);

// --- Commandes en mémoire ---
// { userId: [ { id, items, total, status, createdAt } ] }
const ordersByUser = {};
let nextOrderId = 1;

function getUserId(req) {
  return req.user?.sub || 'anonymous';
}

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


// GET /orders -> liste des commandes de l'utilisateur
app.get('/orders', (req, res) => {
  const userId = getUserId(req);
  const orders = ordersByUser[userId] || [];
  res.json({ userId, orders });
});

// GET /orders/:id -> détail d'une commande
app.get('/orders/:id', (req, res) => {
  const userId = getUserId(req);
  const id = Number(req.params.id);
  const orders = ordersByUser[userId] || [];
  const order = orders.find((o) => o.id === id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  res.json(order);
});

// POST /orders -> créer une commande
// body: { items: [ { productId, quantity, price } ] }
app.post('/orders', (req, res) => {
  const userId = getUserId(req);
  const { items } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'items array is required' });
  }

  const total = items.reduce((sum, item) => {
    const q = Number(item.quantity) || 0;
    const p = Number(item.price) || 0;
    return sum + q * p;
  }, 0);

  const order = {
    id: nextOrderId++,
    userId,
    items,
    total,
    status: 'CREATED',
    createdAt: new Date().toISOString()
  };

  if (!ordersByUser[userId]) {
    ordersByUser[userId] = [];
  }
  ordersByUser[userId].push(order);

  res.status(201).json(order);
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`order-service running on port ${port}`);
});
