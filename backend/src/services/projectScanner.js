import fs from 'fs';
import path from 'path';
import { simpleGit } from 'simple-git';
import { logger } from './logger.js';
import { getSSHConnection } from './ssh.js';
import { getServerById } from './storage.js';

const getBaseDir = (server) => {
  if (!server || server.id === 'local') {
    return process.env.PROJECTS_BASE_DIR || '/var/www/html';
  }
  return server.baseDir || '/var/www';
};

export const scanProjects = async (serverId = 'local') => {
  const projects = [];
  
  if (serverId === 'local') {
    const baseDir = getBaseDir();
    try {
      if (!fs.existsSync(baseDir)) {
        logger.warn(`Local projects directory does not exist: ${baseDir}`);
        return projects;
      }
      
      const entries = fs.readdirSync(baseDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        
        const projectPath = path.join(baseDir, entry.name);
        const gitDir = path.join(projectPath, '.git');
        
        if (fs.existsSync(gitDir)) {
          try {
            const git = simpleGit(projectPath);
            const status = await git.status();
            const log = await git.log({ maxCount: 1 });
            
            projects.push({
              name: entry.name,
              path: projectPath,
              branch: status.current,
              lastCommit: log.latest?.message || 'No commits',
              lastCommitDate: log.latest?.date,
              isDirty: status.files.length > 0,
              files: status.files,
              serverId: 'local'
            });
          } catch (err) {
            projects.push({ name: entry.name, path: projectPath, error: 'Git error', serverId: 'local' });
          }
        }
      }
    } catch (err) {
      logger.error('Failed to scan local projects', err);
    }
  } else {
    // Remote Scan
    try {
      const server = getServerById(serverId);
      const ssh = await getSSHConnection(serverId);
      const remoteBase = getBaseDir(server);
      
      // List directories and check for .git
      const result = await ssh.execCommand(`find . -maxdepth 2 -name ".git" -type d`, { cwd: remoteBase });
      if (result.code !== 0) return projects;
      
      const gitPaths = result.stdout.split('\n').filter(p => p.trim());
      for (const gitPath of gitPaths) {
        const projectRelPath = path.dirname(gitPath).replace('./', '');
        if (projectRelPath === '.') continue;
        
        const projectPath = path.posix.join(remoteBase, projectRelPath);
        
        // Get git info via SSH
        const statusRes = await ssh.execCommand('git status --porcelain=v2 --branch', { cwd: projectPath });
        const logRes = await ssh.execCommand('git log -1 --format="%s|%ai"', { cwd: projectPath });
        
        const branchLine = statusRes.stdout.split('\n').find(l => l.startsWith('# branch.head'));
        const [lastCommit, lastDate] = logRes.stdout.split('|');
        
        projects.push({
          name: projectRelPath,
          path: projectPath,
          branch: branchLine ? branchLine.split(' ')[2] : 'unknown',
          lastCommit: lastCommit || 'No commits',
          lastCommitDate: lastDate,
          serverId
        });
      }
    } catch (err) {
      logger.error(`Failed to scan remote projects for ${serverId}`, err);
    }
  }
  
  return projects;
};

export const getProject = async (projectName, serverId = 'local') => {
  if (serverId === 'local') {
    const baseDir = getBaseDir();
    const projectPath = path.join(baseDir, projectName);
    // ... existing implementation
    const git = simpleGit(projectPath);
    const status = await git.status();
    const log = await git.log({ maxCount: 1 });
    const branches = await git.branchLocal();
    
    return {
      name: projectName,
      path: projectPath,
      branch: status.current,
      branches: branches.all,
      lastCommit: log.latest?.message || 'No commits',
      lastCommitDate: log.latest?.date,
      isDirty: status.files.length > 0,
      serverId
    };
  } else {
    const server = getServerById(serverId);
    const ssh = await getSSHConnection(serverId);
    const projectPath = path.posix.join(getBaseDir(server), projectName);
    
    const branchRes = await ssh.execCommand('git branch --format="%(refname:short)"', { cwd: projectPath });
    const statusRes = await ssh.execCommand('git status --porcelain', { cwd: projectPath });
    const logRes = await ssh.execCommand('git log -1 --format="%s|%ai|%H"', { cwd: projectPath });
    
    const [lastMsg, lastDate, lastHash] = logRes.stdout.split('|');
    
    return {
      name: projectName,
      path: projectPath,
      branches: branchRes.stdout.split('\n').filter(b => b.trim()),
      lastCommit: lastMsg,
      lastCommitDate: lastDate,
      lastCommitHash: lastHash,
      isDirty: statusRes.stdout.trim().length > 0,
      serverId
    };
  }
};

export const getProjectBranches = async (projectName, serverId = 'local') => {
  if (serverId === 'local') {
    const baseDir = getBaseDir();
    const projectPath = path.join(baseDir, projectName);
    const git = simpleGit(projectPath);
    const branches = await git.branchLocal();
    return branches.all;
  } else {
    const server = getServerById(serverId);
    const ssh = await getSSHConnection(serverId);
    const projectPath = path.posix.join(getBaseDir(server), projectName);
    const result = await ssh.execCommand('git branch --format="%(refname:short)"', { cwd: projectPath });
    return result.stdout.split('\n').filter(b => b.trim());
  }
};