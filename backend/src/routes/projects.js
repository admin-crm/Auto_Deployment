import { Router } from 'express';
import { scanProjects, getProject, getProjectBranches } from '../services/projectScanner.js';
import { validateProjectName } from '../middleware/sanitize.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { serverId } = req.query;
    const projects = await scanProjects(serverId || 'local');
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

router.get('/:name', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { serverId } = req.query;
    
    if (!validateProjectName(name)) {
      return res.status(400).json({ error: 'Invalid project name' });
    }
    
    const project = await getProject(name, serverId || 'local');
    res.json(project);
  } catch (err) {
    if (err.message === 'Project not found' || err.message === 'Not a git repository') {
      return res.status(404).json({ error: err.message });
    }
    next(err);
  }
});

router.get('/:name/branches', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { serverId } = req.query;
    
    if (!validateProjectName(name)) {
      return res.status(400).json({ error: 'Invalid project name' });
    }
    
    const branches = await getProjectBranches(name, serverId || 'local');
    res.json({ branches });
  } catch (err) {
    next(err);
  }
});

export default router;