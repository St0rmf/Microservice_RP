const { client, httpMetricsMiddleware } = require('./metrics');
const express = require('express');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const { authMiddleware } = require('./auth-middleware');
const { healthRouter } = require('./health');

const app = express();
app.use(bodyParser.json());
app.use(httpMetricsMiddleware('user-service'));


// Connexion DB (pour plus tard, même si pour l'instant on garde le panier en mémoire)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Auth globale (sauf health)
app.use(authMiddleware);

// Health
app.use('/cart/health', healthRouter);

// --- Panier en mémoire ---
// clé = userId (sub du token), valeur = tableau d'items
const carts = {};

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

// GET /cart -> récupérer le panier courant
app.get('/cart', (req, res) => {
  const userId = getUserId(req);
  const cart = carts[userId] || [];
  res.json({ userId, items: cart });
});

// POST /cart/items -> ajouter un produit
// body: { productId, quantity }
app.post('/cart/items', (req, res) => {
  const userId = getUserId(req);
  const { productId, quantity } = req.body;

  if (!productId || !quantity) {
    return res.status(400).json({ error: 'productId and quantity are required' });
  }

  if (!carts[userId]) {
    carts[userId] = [];
  }

  const existing = carts[userId].find((item) => item.productId === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    carts[userId].push({ productId, quantity });
  }

  res.status(201).json({ userId, items: carts[userId] });
});

// DELETE /cart/items/:productId -> retirer un produit
app.delete('/cart/items/:productId', (req, res) => {
  const userId = getUserId(req);
  const productId = req.params.productId;

  if (!carts[userId]) {
    return res.status(404).json({ error: 'Cart is empty' });
  }

  carts[userId] = carts[userId].filter((item) => item.productId !== productId);

  res.json({ userId, items: carts[userId] });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`cart-service running on port ${port}`);
});
