const client = require('prom-client');

// collecte des métriques système de base (CPU, mémoire, etc.)
client.collectDefaultMetrics();

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total des requêtes HTTP',
  labelNames: ['service', 'method', 'path', 'status'],
});

function httpMetricsMiddleware(serviceName) {
  return (req, res, next) => {
    res.on('finish', () => {
      httpRequestsTotal
        .labels(serviceName, req.method, req.path, res.statusCode)
        .inc();
    });
    next();
  };
}

module.exports = {
  client,
  httpMetricsMiddleware,
};
