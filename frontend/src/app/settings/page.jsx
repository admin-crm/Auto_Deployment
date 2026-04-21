'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import api from '@/utils/api';

export default function SettingsPage() {
  const { logout } = useAuth();
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    host: '',
    username: '',
    password: '',
    port: '22',
    baseDir: '/var/www'
  });
  const [actionLoading, setActionLoading] = useState({});

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServers = async () => {
    try {
      const data = await api.servers.list();
      setServers(data);
    } catch (err) {
      console.error('Failed to fetch servers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddServer = async (e) => {
    e.preventDefault();
    try {
      await api.servers.create(formData);
      await fetchServers();
      setShowAdd(false);
      setFormData({ name: '', host: '', username: '', password: '', port: '22', baseDir: '/var/www' });
    } catch (err) {
      alert(`Failed to add server: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this server?')) return;
    try {
      await api.servers.delete(id);
      await fetchServers();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleTest = async (id) => {
    setActionLoading(prev => ({ ...prev, [id]: true }));
    try {
      const res = await api.servers.test(id);
      alert(`Success! Remote uptime: ${res.uptime}`);
    } catch (err) {
      alert(`Test failed: ${err.message}`);
    } finally {
      setActionLoading(prev => ({ ...prev, [id]: false }));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link href="/" className="text-primary-600 hover:text-primary-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </Link>
              <h1 className="text-xl font-bold text-gray-800">Settings - Remote Servers</h1>
            </div>
            <button onClick={logout} className="text-sm text-red-600">Logout</button>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Your Servers</h2>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition"
          >
            {showAdd ? 'Cancel' : 'Add Server'}
          </button>
        </div>

        {showAdd && (
          <div className="bg-white p-6 rounded-lg shadow-md mb-8">
            <h3 className="text-lg font-semibold mb-4">Add New Remote Server</h3>
            <form onSubmit={handleAddServer} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Server Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Production Web"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 sm:text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">IP / Host</label>
                <input
                  type="text"
                  value={formData.host}
                  onChange={e => setFormData({ ...formData, host: e.target.value })}
                  placeholder="1.2.3.4"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 sm:text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Username</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={e => setFormData({ ...formData, username: e.target.value })}
                  placeholder="root"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 sm:text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 sm:text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Port</label>
                <input
                  type="number"
                  value={formData.port}
                  onChange={e => setFormData({ ...formData, port: e.target.value })}
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Base Directory</label>
                <input
                  type="text"
                  value={formData.baseDir}
                  onChange={e => setFormData({ ...formData, baseDir: e.target.value })}
                  placeholder="/var/www"
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 sm:text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <button type="submit" className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700">
                  Save Server
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading servers...</div>
          ) : servers.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No remote servers added yet.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Host</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Dir</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {servers.map(server => (
                  <tr key={server.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{server.name}</div>
                      <div className="text-xs text-gray-500">as {server.username}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{server.host}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{server.baseDir}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleTest(server.id)}
                        disabled={actionLoading[server.id]}
                        className="text-primary-600 hover:text-primary-900 mr-4 disabled:opacity-50"
                      >
                        {actionLoading[server.id] ? 'Testing...' : 'Test'}
                      </button>
                      <button onClick={() => handleDelete(server.id)} className="text-red-600 hover:text-red-900">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
