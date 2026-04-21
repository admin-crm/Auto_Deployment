import { Router } from 'express';
import { executeGitPull, executeGitCheckout, getGitStatus, getGitLog } from '../services/git.js';
import { runCommand } from '../services/commandRunner.js';
import { validateProjectName } from '../middleware/sanitize.js';

const router = Router();

router.post('/:name/pull', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { serverId } = req.query;
    
    if (!validateProjectName(name)) {
      return res.status(400).json({ error: 'Invalid project name' });
    }
    
    const result = await executeGitPull(name, serverId || 'local');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:name/checkout', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { branch, serverId } = req.body;
    
    if (!validateProjectName(name)) {
      return res.status(400).json({ error: 'Invalid project name' });
    }
    
    if (!branch) {
      return res.status(400).json({ error: 'Branch name required' });
    }
    
    const result = await executeGitCheckout(name, branch, serverId || 'local');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:name/status', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { serverId } = req.query;
    
    if (!validateProjectName(name)) {
      return res.status(400).json({ error: 'Invalid project name' });
    }
    
    const result = await getGitStatus(name, serverId || 'local');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:name/log', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { serverId } = req.query;
    const limit = parseInt(req.query.limit) || 10;
    
    if (!validateProjectName(name)) {
      return res.status(400).json({ error: 'Invalid project name' });
    }
    
    const result = await getGitLog(name, limit, serverId || 'local');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:name/action', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { action, args, serverId } = req.body;
    
    if (!validateProjectName(name)) {
      return res.status(400).json({ error: 'Invalid project name' });
    }
    
    if (!action) {
      return res.status(400).json({ error: 'Action required' });
    }
    
    const result = await runCommand(name, action, args || {}, serverId || 'local');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;