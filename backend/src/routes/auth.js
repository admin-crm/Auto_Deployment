import { Router } from 'express';
import { generateToken, authenticateUser, verifyRefreshToken, invalidateRefreshToken } from '../middleware/auth.js';
import { sanitizeMiddleware } from '../middleware/sanitize.js';

const router = Router();

router.post('/login', sanitizeMiddleware, (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  
  const user = authenticateUser(username, password);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  const tokens = generateToken(user);
  res.json({ user: { id: user.id, username: user.username, role: user.role }, ...tokens });
});

router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token required' });
  }
  
  try {
    const decoded = verifyRefreshToken(refreshToken);
    if (!decoded) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }
    
    const user = { id: decoded.id, username: decoded.username || 'admin', role: 'admin' };
    const tokens = generateToken(user);
    res.json(tokens);
  } catch (err) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

router.post('/logout', (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    invalidateRefreshToken(refreshToken);
  }
  res.json({ message: 'Logged out successfully' });
});

export default router;