const jwt = require('jsonwebtoken');

const RAW_PUBLIC_KEY = process.env.KEYCLOAK_PUBLIC_KEY || null;

// Transforme la clé brute (une seule ligne) en PEM
function buildPemKey(rawKey) {
  const wrapped = rawKey.match(/.{1,64}/g).join('\n');
  return `-----BEGIN PUBLIC KEY-----\n${wrapped}\n-----END PUBLIC KEY-----`;
}

const PUBLIC_KEY_PEM = RAW_PUBLIC_KEY ? buildPemKey(RAW_PUBLIC_KEY) : null;

function authMiddleware(req, res, next) {
  // On laisse le healthcheck ouvert
  if (req.path === '/metrics' || req.path.startsWith('/users/health')) {
  return next();
 }
 

  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Bearer token' });
  }

  const token = authHeader.substring(7);

  if (!PUBLIC_KEY_PEM) {
    console.error('No public key configured');
    return res.status(500).json({ error: 'Auth misconfigured' });
  }

  try {
    const decoded = jwt.verify(token, PUBLIC_KEY_PEM, {
      algorithms: ['RS256'],
    });
    req.user = decoded;
    next();
  } catch (err) {
    console.error('Invalid token', err.message);
    return res.status(401).json({ error: 'Invalid token' });
  }
}

module.exports = { authMiddleware };
