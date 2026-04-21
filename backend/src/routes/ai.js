import { Router } from 'express';
import { parseIntent, extractProjectName, extractBranchName, mapIntentToAction, INTENTS } from '../../../ai/intentParser.js';
import { executeGitPull, executeGitCheckout, executeGitBranch, getGitStatus, getGitLog, executeGitFetch } from '../services/git.js';
import { runCommand } from '../services/commandRunner.js';
import { scanProjects } from '../services/projectScanner.js';

const router = Router();

router.post('/command', async (req, res, next) => {
  try {
    const { message, serverId = 'local' } = req.body;
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }
    
    const projects = await scanProjects(serverId);
    
    const intent = parseIntent(message);
    const projectName = extractProjectName(message, projects);
    const branchName = extractBranchName(message);
    
    if (intent.intent === INTENTS.UNKNOWN) {
      return res.json({
        response: "I'm not sure what you want to do. I can help with: deploying, pulling updates, switching branches, installing dependencies, restarting services, checking status, and more.",
        intent: intent.intent,
        requiresProject: true
      });
    }
    
    if (!projectName) {
      return res.json({
        response: `I understood you want to "${intent.intent}", but which project? Available projects: ${projects.map(p => p.name).join(', ')}`,
        intent: intent.intent,
        requiresProject: true,
        projects: projects.map(p => p.name)
      });
    }
    
    const action = mapIntentToAction(intent.intent, {
      project: projectName,
      branch: branchName
    });
    
    if (action.error) {
      return res.json({
        response: action.error,
        intent: intent.intent
      });
    }
    
    let result;
    switch (action.action) {
      case 'pull':
        result = await executeGitPull(action.target, serverId);
        break;
      case 'checkout':
        result = await executeGitCheckout(action.target, action.branch, serverId);
        break;
      case 'branch':
        result = await executeGitBranch(action.target, serverId);
        if (result.success) {
          result = {
            ...result,
            message: `Branches: ${result.branches.join(', ')}`
          };
        }
        break;
      case 'status':
        result = await getGitStatus(action.target, serverId);
        break;
      case 'log':
        result = await getGitLog(action.target, 5, serverId);
        if (result.success) {
          result = {
            ...result,
            message: result.commits.map(c => `${c.hash.substring(0, 7)} - ${c.message}`).join('\n')
          };
        }
        break;
      case 'fetch':
        result = await executeGitFetch(action.target, serverId);
        break;
      case 'npm_install':
      case 'npm_run_build':
      case 'pm2_restart':
        result = await runCommand(action.target, action.action, action.args || {}, serverId);
        break;
      default:
        result = { success: false, message: 'Unknown action' };
    }

    
    const responseMessage = result.success
      ? `Successfully executed ${intent.intent} on ${projectName}. ${result.message || ''}`
      : `Failed to ${intent.intent} on ${projectName}: ${result.message}`;
    
    res.json({
      response: responseMessage,
      intent: intent.intent,
      action: action.action,
      project: projectName,
      branch: branchName,
      result: result.success ? 'success' : 'failed'
    });
  } catch (err) {
    next(err);
  }
});

export default router;