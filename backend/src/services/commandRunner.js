import { spawn } from 'child_process';
import os from 'os';
import path from 'path';
import { logger } from './logger.js';
import { io } from '../index.js';
import { getSSHConnection, runRemoteCommand } from './ssh.js';
import { getServerById } from './storage.js';

const ALLOWED_ACTIONS = new Set([
  'npm_install', 'yarn_install', 'pnpm_install',
  'npm_run_build', 'yarn_build', 'pnpm_build',
  'pm2_restart', 'pm2_stop', 'pm2_start', 'pm2_delete',
  'systemctl_restart', 'systemctl_stop', 'systemctl_start',
  'docker_up', 'docker_down', 'docker_restart',
  'custom'
]);

const emitLog = (projectName, message, type = 'info') => {
  io.emit('deploy-log', { project: projectName, message, type, timestamp: new Date().toISOString() });
};

const getProjectPath = (projectName, serverId) => {
  const baseDir = process.env.PROJECTS_BASE_DIR || '/var/www/html';
  if (!serverId || serverId === 'local') {
    return path.resolve(baseDir, projectName);
  }
  const server = getServerById(serverId);
  return path.posix.join(server.baseDir || '/var/www', projectName);
};

export const runCommand = async (projectName, action, args = {}, serverId = 'local') => {
  const allowedActions = (process.env.ALLOWED_COMMANDS || 'pull,checkout,install,restart,status,logs,branch,list').split(',');
  
  if (!allowedActions.includes(action) && !ALLOWED_ACTIONS.has(action)) {
    throw new Error(`Action '${action}' is not allowed`);
  }

  const projectPath = getProjectPath(projectName, serverId);

  // Mapping generic actions to actual binary commands
  const actionMap = {
    'install': ['npm', ['install']],
    'npm_install': ['npm', ['install']],
    'npm_run_build': ['npm', ['run', 'build']],
    'pm2_restart': ['pm2', ['restart', args.service || projectName]],
    'docker_up': ['docker-compose', ['up', '-d']],
  };

  const [cmd, cmdArgs] = actionMap[action] || [action, []];

  if (serverId === 'local') {
    return runProcess(projectName, cmd, cmdArgs, projectPath);
  } else {
    const ssh = await getSSHConnection(serverId);
    emitLog(projectName, `Executing remote: ${cmd} ${cmdArgs.join(' ')}`);
    const result = await runRemoteCommand(ssh, cmd, cmdArgs, projectPath);
    
    const output = result.stdout + result.stderr;
    emitLog(projectName, output);
    
    return {
      success: result.code === 0,
      output,
      exitCode: result.code
    };
  }
};

const runProcess = (projectName, command, args, cwd) => {
  return new Promise((resolve) => {
    emitLog(projectName, `Executing: ${command} ${args.join(' ')}`);
    logger.info(`Command: ${command} ${args.join(' ')} in ${cwd}`);
    
    const proc = spawn(command, args, {
      cwd,
      shell: true,
      env: { ...process.env, HOME: process.env.HOME || os.homedir() }
    });

    let output = '';
    let errorOutput = '';
    
    proc.stdout.on('data', (data) => {
      const text = data.toString();
      output += text;
      emitLog(projectName, text);
    });
    
    proc.stderr.on('data', (data) => {
      const text = data.toString();
      errorOutput += text;
      emitLog(projectName, text, 'warn');
    });
    
    proc.on('close', (code) => {
      if (code === 0) {
        emitLog(projectName, `Command completed successfully (exit code: ${code})`);
        resolve({ success: true, output, exitCode: code });
      } else {
        emitLog(projectName, `Command failed with exit code: ${code}`, 'error');
        resolve({ success: false, output: errorOutput || output, exitCode: code });
      }
    });
    
    proc.on('error', (err) => {
      emitLog(projectName, `Command error: ${err.message}`, 'error');
      resolve({ success: false, message: err.message });
    });
    
    setTimeout(() => {
      proc.kill();
      resolve({ success: false, message: 'Command timed out' });
    }, 600000); // 10 minutes for build
  });
};