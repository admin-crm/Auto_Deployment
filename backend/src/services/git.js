import { simpleGit } from 'simple-git';
import { validateBranchName, sanitizePath } from '../middleware/sanitize.js';
import { logger } from './logger.js';
import { io } from '../index.js';
import { getSSHConnection, runRemoteCommand } from './ssh.js';
import { getServerById } from './storage.js';
import path from 'path';

const getProjectPath = (projectName, serverId) => {
  if (serverId === 'local') {
    return sanitizePath(projectName);
  }
  const server = getServerById(serverId);
  return path.posix.join(server.baseDir || '/var/www', projectName);
};

const emitLog = (projectName, message, type = 'info') => {
  io.emit('deploy-log', { project: projectName, message, type, timestamp: new Date().toISOString() });
};

export const executeGitPull = async (projectName, serverId = 'local') => {
  try {
    const projectPath = getProjectPath(projectName, serverId);
    
    emitLog(projectName, `Starting git pull for ${projectName} on ${serverId}...`);
    
    if (serverId === 'local') {
      const git = simpleGit(projectPath);
      const result = await git.pull();
      emitLog(projectName, `Git pull completed: ${result.summary.changes} changes`);
      return { success: true, message: 'Pull completed', details: result };
    } else {
      const ssh = await getSSHConnection(serverId);
      const result = await runRemoteCommand(ssh, 'git', ['pull'], projectPath);
      
      if (result.code !== 0) throw new Error(result.stderr);
      emitLog(projectName, `Remote pull completed`);
      return { success: true, message: 'Remote pull completed', details: result.stdout };
    }
  } catch (err) {
    emitLog(projectName, `Git pull failed: ${err.message}`, 'error');
    return { success: false, message: err.message };
  }
};

export const executeGitCheckout = async (projectName, branch, serverId = 'local') => {
  try {
    if (!validateBranchName(branch)) throw new Error('Invalid branch name');
    const projectPath = getProjectPath(projectName, serverId);
    
    emitLog(projectName, `Switching to branch ${branch}...`);
    
    if (serverId === 'local') {
      const git = simpleGit(projectPath);
      await git.checkout(branch);
      return { success: true, message: `Switched to ${branch}` };
    } else {
      const ssh = await getSSHConnection(serverId);
      const result = await runRemoteCommand(ssh, 'git', ['checkout', branch], projectPath);
      if (result.code !== 0) throw new Error(result.stderr);
      return { success: true, message: `Switched to ${branch} remotely` };
    }
  } catch (err) {
    emitLog(projectName, `Checkout failed: ${err.message}`, 'error');
    return { success: false, message: err.message };
  }
};

export const getGitStatus = async (projectName, serverId = 'local') => {
  try {
    const projectPath = getProjectPath(projectName, serverId);
    if (serverId === 'local') {
      const git = simpleGit(projectPath);
      return { success: true, details: await git.status() };
    } else {
      const ssh = await getSSHConnection(serverId);
      const result = await runRemoteCommand(ssh, 'git', ['status'], projectPath);
      return { success: true, details: result.stdout };
    }
  } catch (err) {
    return { success: false, message: err.message };
  }
};

export const getGitLog = async (projectName, limit = 10, serverId = 'local') => {
  try {
    const projectPath = getProjectPath(projectName, serverId);
    if (serverId === 'local') {
      const git = simpleGit(projectPath);
      const log = await git.log({ maxCount: limit });
      return { success: true, commits: log.all };
    } else {
      const ssh = await getSSHConnection(serverId);
      const result = await runRemoteCommand(ssh, 'git', ['log', `-${limit}`, '--pretty=format:"%H|%an|%ar|%s"'], projectPath);
      const commits = result.stdout.split('\n').map(line => {
        const [hash, author, date, message] = line.replace(/"/g, '').split('|');
        return { hash, author_name: author, date, message };
      });
      return { success: true, commits };
    }
  } catch (err) {
    return { success: false, message: err.message };
  }
};

export const executeGitFetch = async (projectName, serverId = 'local') => {
  try {
    const projectPath = getProjectPath(projectName, serverId);
    emitLog(projectName, `Fetching latest changes on ${serverId}...`);
    
    if (serverId === 'local') {
      const git = simpleGit(projectPath);
      await git.fetch();
    } else {
      const ssh = await getSSHConnection(serverId);
      const result = await runRemoteCommand(ssh, 'git', ['fetch'], projectPath);
      if (result.code !== 0) throw new Error(result.stderr);
    }
    
    emitLog(projectName, 'Fetch completed');
    return { success: true, message: 'Fetch completed' };
  } catch (err) {
    emitLog(projectName, `Fetch failed: ${err.message}`, 'error');
    return { success: false, message: err.message };
  }
};

export const executeGitBranch = async (projectName, serverId = 'local') => {
  try {
    const projectPath = getProjectPath(projectName, serverId);
    if (serverId === 'local') {
      const git = simpleGit(projectPath);
      const branches = await git.branchLocal();
      return { success: true, branches: branches.all, current: branches.current };
    } else {
      const ssh = await getSSHConnection(serverId);
      const result = await runRemoteCommand(ssh, 'git', ['branch', '--format="%(refname:short)"'], projectPath);
      const branches = result.stdout.split('\n').filter(b => b.trim());
      return { success: true, branches, current: 'unknown' };
    }
  } catch (err) {
    return { success: false, message: err.message };
  }
};