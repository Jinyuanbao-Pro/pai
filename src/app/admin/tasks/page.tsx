'use client';

import { useState, useEffect } from 'react';

interface Task {
  id: string;
  source_project_id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  status: string;
  type: string;
  thumb_url?: string;
  original_url?: string;
  thumb_size?: number;
  original_size?: number;
  created_at: string;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [ossSettings, setOssSettings] = useState<any>({});
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formData, setFormData] = useState({
    source_project_id: '',
    user_id: '',
    status: '',
    type: '',
  });

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/tasks?page=${page}&search=${search}`);
      const data = await res.json();
      if (data.tasks) {
        setTasks(data.tasks);
        setTotalPages(data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch tasks', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    // 獲取 OSS 設置
    fetch('/api/admin/settings')
      .then(res => res.json())
      .then(data => setOssSettings(data));
  }, [page, search]);

  const getProxiedUrl = (url: string | undefined) => {
    if (!url) return '';
    // 始終使用代理以解決私有權限問題
    return `/api/proxy/image?url=${encodeURIComponent(url)}`;
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      const res = await fetch(`/api/admin/tasks/${id}`, { method: 'DELETE' });
      if (res.ok) fetchTasks();
    } catch (error) {
      console.error('Failed to delete task', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingTask ? `/api/admin/tasks/${editingTask.id}` : '/api/admin/tasks';
      const method = editingTask ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setEditingTask(null);
        setFormData({ source_project_id: '', user_id: '', status: '', type: '' });
        fetchTasks();
      } else {
        const error = await res.json();
        alert(error.error || 'Operation failed');
      }
    } catch (error) {
      console.error('Failed to save task', error);
    }
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormData({
      source_project_id: task.source_project_id,
      user_id: task.user_id,
      status: task.status,
      type: task.type,
    });
    setIsModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setFormData({ source_project_id: '', user_id: '', status: 'pending', type: 'generation' });
    setIsModalOpen(true);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Task Management</h2>
        <button
          onClick={openCreateModal}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Add Task
        </button>
      </div>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Search tasks..."
          className="w-full p-2 border rounded"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Project ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Preview / Data</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-4">Loading...</td></tr>
            ) : tasks.map((task) => (
              <tr key={task.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{task.source_project_id}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{task.user_name}</div>
                  <div className="text-sm text-gray-500">{task.user_email}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${task.status === 'completed' ? 'bg-green-100 text-green-800' : 
                      task.status === 'failed' ? 'bg-red-100 text-red-800' : 
                      'bg-yellow-100 text-yellow-800'}`}>
                    {task.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{task.type}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {task.thumb_url && (
                    <div className="flex items-center gap-3">
                      <a href={getProxiedUrl(task.original_url)} target="_blank" rel="noopener noreferrer" className="block w-12 h-12 rounded overflow-hidden border border-gray-200 hover:scale-110 transition-transform">
                        <img src={getProxiedUrl(task.thumb_url)} alt="Task" className="w-full h-full object-cover" />
                      </a>
                      <div className="text-[10px] leading-tight text-gray-400">
                        <div>原圖: {((task.original_size || 0) / 1024).toFixed(1)}KB</div>
                        <div>縮略: {((task.thumb_size || 0) / 1024).toFixed(1)}KB</div>
                      </div>
                    </div>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {new Date(task.created_at).toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <button onClick={() => openEditModal(task)} className="text-indigo-600 hover:text-indigo-900 mr-4">Edit</button>
                  <button onClick={() => handleDelete(task.id)} className="text-red-600 hover:text-red-900">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-center items-center gap-2">
        <button
          disabled={page === 1}
          onClick={() => setPage(p => p - 1)}
          className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100"
        >
          Previous
        </button>
        
        {Array.from({ length: Math.min(10, totalPages) }, (_, i) => {
          let startPage = Math.max(1, page - 4);
          if (startPage + 9 > totalPages) {
            startPage = Math.max(1, totalPages - 9);
          }
          const p = startPage + i;
          
          if (p > totalPages) return null;

          return (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`px-3 py-1 border rounded ${page === p ? 'bg-blue-600 text-white' : 'hover:bg-gray-100'}`}
            >
              {p}
            </button>
          );
        })}

        <button
          disabled={page === totalPages}
          onClick={() => setPage(p => p + 1)}
          className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100"
        >
          Next
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg w-96">
            <h3 className="text-lg font-bold mb-4">{editingTask ? 'Edit Task' : 'Add Task'}</h3>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Project ID</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded"
                  value={formData.source_project_id}
                  onChange={e => setFormData({...formData, source_project_id: e.target.value})}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">User ID</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded"
                  value={formData.user_id}
                  onChange={e => setFormData({...formData, user_id: e.target.value})}
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Status</label>
                <select
                  className="w-full p-2 border rounded"
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value})}
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Type</label>
                <input
                  type="text"
                  className="w-full p-2 border rounded"
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value})}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
