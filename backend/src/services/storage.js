import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_DIR = path.resolve('data');
const SERVERS_FILE = path.join(STORAGE_DIR, 'servers.json');

// Ensure storage directory exists
if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

// Initialise file if it doesn't exist
if (!fs.existsSync(SERVERS_FILE)) {
  fs.writeFileSync(SERVERS_FILE, JSON.stringify([], null, 2));
}

export const getServers = () => {
  try {
    const data = fs.readFileSync(SERVERS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Failed to read servers file:', err);
    return [];
  }
};

export const getServerById = (id) => {
  const servers = getServers();
  return servers.find(s => s.id === id);
};

const trimFields = (data) => {
  const result = { ...data };
  ['name', 'host', 'username', 'password', 'baseDir'].forEach(k => {
    if (result[k] && typeof result[k] === 'string') result[k] = result[k].trim();
  });
  return result;
};

export const addServer = (server) => {
  const servers = getServers();
  const trimmed = trimFields(server);
  const newServer = {
    ...trimmed,
    id: uuidv4(),
    createdAt: new Date().toISOString()
  };
  servers.push(newServer);
  saveServers(servers);
  return newServer;
};

export const updateServer = (id, updates) => {
  const servers = getServers();
  const index = servers.findIndex(s => s.id === id);
  if (index === -1) throw new Error('Server not found');
  
  const trimmed = trimFields(updates);
  servers[index] = { ...servers[index], ...trimmed, updatedAt: new Date().toISOString() };
  saveServers(servers);
  return servers[index];
};


export const deleteServer = (id) => {
  const servers = getServers();
  const filtered = servers.filter(s => s.id !== id);
  saveServers(filtered);
};

const saveServers = (servers) => {
  try {
    fs.writeFileSync(SERVERS_FILE, JSON.stringify(servers, null, 2));
  } catch (err) {
    console.error('Failed to save servers file:', err);
  }
};
