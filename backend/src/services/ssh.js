import { NodeSSH } from 'node-ssh';
import { getServerById } from './storage.js';
import { logger } from './logger.js';

const connectionCache = new Map();

/**
 * Gets or creates an SSH connection to a remote server.
 * @param {string} serverId - Database ID of the server
 * @returns {Promise<NodeSSH>} - Authenticated SSH connection
 */
export const getSSHConnection = async (serverId) => {
  if (!serverId || serverId === 'local') return null;

  if (connectionCache.has(serverId)) {
    const cached = connectionCache.get(serverId);
    if (cached.connection.isConnected()) {
      return cached.connection;
    }
    connectionCache.delete(serverId);
  }

  const server = getServerById(serverId);
  if (!server) {
    throw new Error(`Server ${serverId} not found`);
  }

  const ssh = new NodeSSH();
  
  try {
    const host = server.host.trim();
    const username = server.username.trim();
    const password = server.password.trim();
    
    logger.info(`Connecting to remote server: ${host} (as ${username})...`);
    await ssh.connect({
      host,
      username,
      password,
      port: parseInt(server.port) || 22,
      tryKeyboard: true,
    });

    
    connectionCache.set(serverId, {
      connection: ssh,
      lastUsed: Date.now()
    });
    
    return ssh;
  } catch (err) {
    logger.error(`SSH connection failed for ${server.host}: ${err.message}`);
    throw new Error(`Connection failed: ${err.message}`);
  }
};

/**
 * Lists directories at a path on a remote server.
 * @param {NodeSSH} ssh 
 * @param {string} remotePath 
 * @returns {Promise<string[]>} list of directory names
 */
export const listRemoteDirs = async (ssh, remotePath) => {
  try {
    // ls -d */ lists only directories
    const result = await ssh.execCommand('ls -d */', { cwd: remotePath });
    if (result.code !== 0) throw new Error(result.stderr || 'Directory not found');
    
    return result.stdout
      .split('\n')
      .map(line => line.replace('/', '').trim())
      .filter(Boolean);
  } catch (err) {
    logger.error(`Failed to list remote directories at ${remotePath}`, err);
    throw err;
  }
};

/**
 * Runs a command on a remote server.
 */
export const runRemoteCommand = async (ssh, command, args = [], cwd = '/') => {
  const fullCommand = `${command} ${args.join(' ')}`;
  logger.info(`Running remote command: ${fullCommand} in ${cwd}`);
  
  return await ssh.execCommand(fullCommand, { cwd });
};
