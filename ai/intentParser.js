const INTENTS = {
  DEPLOY: 'deploy',
  PULL: 'pull',
  CHECKOUT: 'checkout',
  INSTALL: 'install',
  RESTART: 'restart',
  STATUS: 'status',
  BUILD: 'build',
  LIST_BRANCHES: 'list_branches',
  LOGS: 'logs',
  FETCH: 'fetch',
  UNKNOWN: 'unknown'
};

const KEYWORDS = {
  [INTENTS.DEPLOY]: ['deploy', 'deploying', 'deployment', 'push', 'release'],
  [INTENTS.PULL]: ['pull', 'update', 'update', 'latest', 'fetch updates', 'get latest', 'sync'],
  [INTENTS.CHECKOUT]: ['checkout', 'switch', 'change branch', 'switch to', 'go to branch'],
  [INTENTS.INSTALL]: ['install', 'dependencies', 'npm install', 'install dependencies', 'setup'],
  [INTENTS.RESTART]: ['restart', 'reload', 'reboot', 'refresh', 'start again'],
  [INTENTS.STATUS]: ['status', 'state', 'what\'s happening', 'check status'],
  [INTENTS.BUILD]: ['build', 'compile', 'make', 'create build'],
  [INTENTS.LIST_BRANCHES]: ['branches', 'list branches', 'show branches', 'all branches'],
  [INTENTS.LOGS]: ['logs', 'history', 'commits', 'git log', 'recent commits'],
  [INTENTS.FETCH]: ['fetch', 'check for updates']
};

export const parseIntent = (message) => {
  const lower = message.toLowerCase().trim();
  
  for (const [intent, keywords] of Object.entries(KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        return { intent, confidence: 0.8, original: message };
      }
    }
  }
  
  return { intent: INTENTS.UNKNOWN, confidence: 0, original: message };
};

export const extractProjectName = (message, projects) => {
  const lower = message.toLowerCase();
  
  for (const project of projects) {
    const projectName = project.name.toLowerCase();
    if (lower.includes(projectName)) {
      return project.name;
    }
  }
  
  const commonPatterns = [
    /(?:frontend|front-end|front end)/i,
    /(?:backend|back-end|back end)/i,
    /(?:api|server)/i,
    /(?:web|website)/i,
    /(?:app|application)/i
  ];
  
  for (let i = 0; i < commonPatterns.length; i++) {
    if (commonPatterns[i].test(lower)) {
      const defaultMapping = ['frontend', 'backend', 'api', 'web', 'app'][i];
      const found = projects.find(p => p.name.toLowerCase().includes(defaultMapping));
      if (found) return found.name;
    }
  }
  
  return null;
};

export const extractBranchName = (message) => {
  const patterns = [
    /(?:branch|switch to)\s+(?:to\s+)?([a-zA-Z0-9_\-\/]+)/i,
    /(?:checkout|go to)\s+(?:branch\s+)?([a-zA-Z0-9_\-\/]+)/i,
    /(?:change|switch)\s+(?:to\s+)?([a-zA-Z0-9_\-\/]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  
  const commonBranches = ['main', 'master', 'develop', 'development', 'staging', 'prod', 'production'];
  const lower = message.toLowerCase();
  for (const branch of commonBranches) {
    if (lower.includes(branch)) {
      return branch;
    }
  }
  
  return null;
};

export const mapIntentToAction = (intent, params) => {
  const { project, branch } = params;
  
  if (!project) {
    return { error: 'Project name not specified' };
  }
  
  switch (intent) {
    case INTENTS.PULL:
    case INTENTS.DEPLOY:
      return { action: 'pull', target: project };
    
    case INTENTS.CHECKOUT:
      if (!branch) {
        return { error: 'Branch name required for checkout' };
      }
      return { action: 'checkout', target: project, branch };
    
    case INTENTS.INSTALL:
      return { action: 'npm_install', target: project };
    
    case INTENTS.BUILD:
      return { action: 'npm_run_build', target: project };
    
    case INTENTS.RESTART:
      return { action: 'pm2_restart', target: project, args: { service: project } };
    
    case INTENTS.STATUS:
      return { action: 'status', target: project };
    
    case INTENTS.FETCH:
      return { action: 'fetch', target: project };
    
    case INTENTS.LIST_BRANCHES:
      return { action: 'branch', target: project };
    
    case INTENTS.LOGS:
      return { action: 'log', target: project };
    
    default:
      return { error: 'Unknown intent' };
  }
};

export { INTENTS };