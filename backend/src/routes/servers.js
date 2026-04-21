import { Router } from 'express';
import { getServers, addServer, updateServer, deleteServer } from '../services/storage.js';
import { getSSHConnection } from '../services/ssh.js';

const router = Router();

router.get('/', (req, res) => {
  const servers = getServers();
  // Don't send passwords back
  res.json(servers.map(({ password, ...rest }) => rest));
});

router.post('/', (req, res) => {
  const { name, host, username, password, port, baseDir } = req.body;
  
  if (!name || !host || !username || !password) {
    return res.status(400).json({ error: 'Name, host, username and password required' });
  }
  
  const server = addServer({
    name, host, username, password, 
    port: parseInt(port) || 22,
    baseDir: baseDir || '/var/www'
  });
  
  const { password: _, ...safeServer } = server;
  res.status(201).json(safeServer);
});

router.delete('/:id', (req, res) => {
  deleteServer(req.params.id);
  res.status(204).end();
});

router.post('/:id/test', async (req, res) => {
  try {
    const { id } = req.params;
    const ssh = await getSSHConnection(id);
    
    if (!ssh) {
      return res.status(404).json({ error: 'Server not found' });
    }
    
    const result = await ssh.execCommand('uptime');
    res.json({ success: true, uptime: result.stdout });
  } catch (err) {
    logger.error('Server Test Failed:', err);
    res.status(500).json({ 
      success: false, 
      error: err.message || 'Unknown connection error'
    });
  }
});


export default router;
