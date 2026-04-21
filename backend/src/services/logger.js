const logs = [];
const MAX_LOGS = 1000;

export const logger = {
  info: (message) => {
    const log = { level: 'info', message, timestamp: new Date().toISOString() };
    addLog(log);
    console.log(`[INFO] ${message}`);
  },
  
  error: (message, error) => {
    const log = { 
      level: 'error', 
      message, 
      error: error?.message || error,
      timestamp: new Date().toISOString() 
    };
    addLog(log);
    console.error(`[ERROR] ${message}`, error);
  },
  
  warn: (message) => {
    const log = { level: 'warn', message, timestamp: new Date().toISOString() };
    addLog(log);
    console.warn(`[WARN] ${message}`);
  },
  
  debug: (message) => {
    const log = { level: 'debug', message, timestamp: new Date().toISOString() };
    addLog(log);
    console.log(`[DEBUG] ${message}`);
  },
  
  getLogs: (limit = 100) => logs.slice(-limit),
  
  clear: () => {
    logs.length = 0;
  }
};

function addLog(log) {
  logs.push(log);
  if (logs.length > MAX_LOGS) {
    logs.shift();
  }
}