const API_URL = ''; // Use relative path for Next.js rewrites

const getAuthHeaders = () => {
  if (typeof window === 'undefined') return {};
  const token = localStorage.getItem('accessToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const api = {
  async request(endpoint, options = {}) {
    const url = `${API_URL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401 && !url.includes('/api/auth/login')) {
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }

    if (response.status === 204) return null;

    const contentType = response.headers.get('content-type');
    let data;
    
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${text.substring(0, 50)}`);
      }
      return text;
    }

    if (!response.ok) {
      throw new Error(data.error || data.message || 'Request failed');
    }
    return data;
  },

  auth: {
    login: (username, password) => 
      api.request('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    logout: () => 
      api.request('/api/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: localStorage.getItem('refreshToken') }) }),
  },

  servers: {
    list: () => api.request('/api/servers'),
    create: (data) => api.request('/api/servers', { method: 'POST', body: JSON.stringify(data) }),
    delete: (id) => api.request(`/api/servers/${id}`, { method: 'DELETE' }),
    test: (id) => api.request(`/api/servers/${id}/test`, { method: 'POST' }),
  },

  projects: {
    list: (serverId = 'local') => api.request(`/api/projects?serverId=${serverId}`),
    get: (name, serverId = 'local') => api.request(`/api/projects/${name}?serverId=${serverId}`),
    getBranches: (name, serverId = 'local') => api.request(`/api/projects/${name}/branches?serverId=${serverId}`),
  },

  deploy: {
    pull: (name, serverId = 'local') => 
      api.request(`/api/deploy/${name}/pull?serverId=${serverId}`, { method: 'POST' }),
    checkout: (name, branch, serverId = 'local') => 
      api.request(`/api/deploy/${name}/checkout`, { method: 'POST', body: JSON.stringify({ branch, serverId }) }),
    status: (name, serverId = 'local') => 
      api.request(`/api/deploy/${name}/status?serverId=${serverId}`),
    log: (name, limit = 10, serverId = 'local') => 
      api.request(`/api/deploy/${name}/log?limit=${limit}&serverId=${serverId}`),
    action: (name, action, args, serverId = 'local') => 
      api.request(`/api/deploy/${name}/action`, { method: 'POST', body: JSON.stringify({ action, args, serverId }) }),
  },

  ai: {
    command: (message, serverId = 'local') => 
      api.request('/api/ai/command', { method: 'POST', body: JSON.stringify({ message, serverId }) }),
  },
};

export default api;