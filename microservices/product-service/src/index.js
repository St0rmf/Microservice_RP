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
  connectionString: process.env.DATABASE_URL,
});


app.use(authMiddleware);


app.use('/products/health', healthRouter);


const products = [
  { id: 1, name: 'Laptop', price: 1200, stock: 10 },
  { id: 2, name: 'Smartphone', price: 800, stock: 25 },
  { id: 3, name: 'Headphones', price: 150, stock: 50 },
];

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


app.get('/products', (req, res) => {
  res.json(products);
});


app.get('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const product = products.find((p) => p.id === id);

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  res.json(product);
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`product-service running on port ${port}`);
});
