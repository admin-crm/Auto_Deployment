'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import api from '@/utils/api';
import { io } from 'socket.io-client';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [servers, setServers] = useState([{ id: 'local', name: 'Local Engine' }]);
  const [selectedServer, setSelectedServer] = useState('local');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [logs, setLogs] = useState([]);
  const logsEndRef = useRef(null);

  useEffect(() => {
    fetchServers();
    connectSocket();
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [selectedServer]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const connectSocket = () => {
    const ws = io('http://localhost:3001');
    ws.on('connect', () => console.log('Socket connected'));
    ws.on('deploy-log', (log) => {
      setLogs(prev => [...prev, log]);
    });
  };

  const fetchServers = async () => {
    try {
      const data = await api.servers.list();
      setServers([{ id: 'local', name: 'Local Engine' }, ...data]);
    } catch (err) {
      console.error('Failed to fetch servers:', err);
    }
  };

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await api.projects.list(selectedServer);
      setProjects(data);
    } catch (err) {
      console.error('Failed to fetch projects:', err);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (projectName, action) => {
    const key = `${projectName}-${action}`;
    setActionLoading(prev => ({ ...prev, [key]: true }));
    
    try {
      const result = await api.deploy.action(projectName, action, {}, selectedServer);
      setLogs(prev => [...prev, {
        project: projectName,
        message: result.success ? `${action} started` : `Error: ${result.message}`,
        type: result.success ? 'success' : 'error',
        timestamp: new Date().toISOString()
      }]);
    } catch (err) {
      setLogs(prev => [...prev, {
        project: projectName,
        message: `API Error: ${err.message}`,
        type: 'error',
        timestamp: new Date().toISOString()
      }]);
    } finally {
      setActionLoading(prev => ({ ...prev, [key]: false }));
    }
  };

  const handleDeployAction = async (projectName) => {
    const key = `${projectName}-deploy`;
    setActionLoading(prev => ({ ...prev, [key]: true }));
    try {
      const result = await api.deploy.pull(projectName, selectedServer);
      setLogs(prev => [...prev, {
        project: projectName,
        message: result.success ? 'Deployment successful' : `Deployment failed: ${result.message}`,
        type: result.success ? 'success' : 'error',
        timestamp: new Date().toISOString()
      }]);
      fetchProjects();
    } catch (err) {
      setLogs(prev => [...prev, { project: projectName, message: err.message, type: 'error', timestamp: new Date().toISOString() }]);
    } finally {
      setActionLoading(prev => ({ ...prev, [key]: false }));
    }
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    const msg = chatMessage;
    setChatMessage('');
    setChatHistory(prev => [...prev, { role: 'user', content: msg }]);
    try {
      const result = await api.ai.command(msg, selectedServer);
      setChatHistory(prev => [...prev, { role: 'assistant', content: result.response, action: result.action, project: result.project }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}` }]);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-8">
              <h1 className="text-xl font-bold text-primary-600">DeployMaster</h1>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Active Server:</span>
                <select
                  value={selectedServer}
                  onChange={(e) => setSelectedServer(e.target.value)}
                  className="bg-gray-100 border-none text-sm font-medium rounded-md px-3 py-1.5 focus:ring-2 focus:ring-primary-500"
                >
                  {servers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/settings" className="p-2 text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </Link>
              <button onClick={logout} className="text-sm font-medium text-red-600">Logout</button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
          <div className="lg:col-span-3 space-y-6">
            {/* Projects List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                <h2 className="font-bold text-gray-800">Projects Managed via {servers.find(s => s.id === selectedServer)?.name}</h2>
                <button onClick={fetchProjects} className="text-primary-600 text-sm hover:underline">Refresh</button>
              </div>
              <div className="divide-y divide-gray-50">
                {loading ? (
                  <div className="p-12 text-center text-gray-400">Loading projects...</div>
                ) : projects.length === 0 ? (
                  <div className="p-12 text-center text-gray-400">
                    No git repositories found in the server's base directory.
                  </div>
                ) : (
                  projects.map(project => (
                    <div key={project.name} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">{project.name}</h3>
                          <div className="flex items-center gap-4 mt-1 text-sm">
                            <span className="flex items-center gap-1.5 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md font-medium">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                              </svg>
                              {project.branch}
                            </span>
                            <span className="text-gray-400 truncate max-w-md">
                              {project.lastCommit}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDeployAction(project.name)}
                            disabled={actionLoading[`${project.name}-deploy`]}
                            className="btn-action bg-green-50 text-green-700 border border-green-100 hover:bg-green-100 px-4 py-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-50"
                          >
                            Deploy
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Logs Section */}
            <div className="bg-gray-900 rounded-xl shadow-2xl overflow-hidden border border-gray-800">
               <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-gray-800/50">
                <h2 className="text-white font-bold flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  Deployment Terminal
                </h2>
                <button onClick={() => setLogs([])} className="text-gray-400 text-xs hover:text-white uppercase tracking-widest font-bold">Clear Buffer</button>
              </div>
              <div className="p-6 h-80 overflow-y-auto font-mono text-xs leading-relaxed custom-scrollbar">
                {logs.length === 0 ? (
                  <div className="text-gray-600 italic">Waiting for process signals...</div>
                ) : (
                  logs.map((log, i) => (
                    <div key={i} className="mb-1.5 whitespace-pre-wrap">
                      <span className="text-gray-500 mr-2">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                      <span className="text-blue-400 font-bold mr-2">[{log.project}]</span>
                      <span className={
                        log.type === 'error' ? 'text-red-400' : 
                        log.type === 'success' ? 'text-green-400' : 
                        log.type === 'warn' ? 'text-yellow-400' : 'text-gray-300'
                      }>{log.message}</span>
                    </div>
                  ))
                )}
                <div ref={logsEndRef} />
              </div>
            </div>
          </div>

          {/* AI Side Panel */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col overflow-hidden h-[calc(100vh-120px)] sticky top-24">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50">
              <h2 className="font-bold text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 2a8 8 0 100 16 8 8 0 000-16zM7 9a1 1 0 112 0 1 1 0 01-2 0zm5-1a1 1 0 100 2 1 1 0 000-2z" />
                </svg>
                AI Deployment Agent
              </h2>
            </div>
            <div className="flex-1 p-6 overflow-y-auto space-y-4 custom-scrollbar">
              {chatHistory.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-sm text-gray-400">Ask me to pull changes, build, or deploy to {servers.find(s => s.id === selectedServer)?.name}</p>
                </div>
              ) : (
                chatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[90%] p-3 rounded-2xl text-sm ${
                      msg.role === 'user' ? 'bg-primary-600 text-white rounded-tr-none' : 'bg-gray-100 text-gray-800 rounded-tl-none'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 bg-gray-50 border-t border-gray-100">
              <form onSubmit={handleChatSubmit} className="relative">
                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Tell me what to do..."
                  className="w-full pl-4 pr-12 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all shadow-sm"
                />
                <button type="submit" className="absolute right-2 top-2 p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}