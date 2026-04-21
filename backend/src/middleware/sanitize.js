import path from 'path';

export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
};

export const sanitizePath = (projectRelativePath) => {
  if (typeof projectRelativePath !== 'string') return '';
  const baseDir = process.env.PROJECTS_BASE_DIR || '/var/www/html';
  const sanitized = projectRelativePath.replace(/[^a-zA-Z0-9_\-/]/g, '');
  const resolved = path.resolve(baseDir, sanitized);

  if (!resolved.startsWith(baseDir)) {
    throw new Error('Path traversal detected');
  }
  return resolved;
};

export const sanitizeMiddleware = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    for (const key in req.body) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeInput(req.body[key]);
      }
    }
  }
  next();
};

export const validateProjectName = (name) => {
  return /^[a-zA-Z0-9_-]+$/.test(name);
};

export const validateBranchName = (branch) => {
  return /^[a-zA-Z0-9_./-]+$/.test(branch);
};