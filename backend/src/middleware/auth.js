import jwt from 'jsonwebtoken';

const users = new Map([
  ['admin', { id: '1', username: 'admin', password: '$2a$10$xQZ3K9H7K8L9M0N1P2Q3R4S5T6U7V8W9X0Y1Z2A3B4C5D6E7F8G9H0I', role: 'admin' }]
]);

const refreshTokens = new Set();

export const generateToken = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
  refreshTokens.add(refreshToken);
  return { accessToken, refreshToken };
};

export const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

export const verifyRefreshToken = (token) => {
  if (!refreshTokens.has(token)) return null;
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

export const authenticateUser = (username, password) => {
  const defaultAdmin = process.env.DEFAULT_ADMIN_USER || 'admin';
  const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';
  
  if (username === defaultAdmin && password === defaultPassword) {
    return { id: '1', username: defaultAdmin, role: 'admin' };
  }
  return null;
};

export const invalidateRefreshToken = (token) => {
  refreshTokens.delete(token);
};

export const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const requireRole = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};