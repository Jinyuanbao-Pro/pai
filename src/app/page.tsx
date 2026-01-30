
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface User {
  id: string;
  name: string;
  email: string;
  points: number;
}

interface Project {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  owner_name: string;
  collaborators: string[];
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const authRes = await fetch('/api/auth/me');
      const authData = await authRes.json();
      
      if (!authData.user) {
        setLoading(false);
        return;
      }
      
      setUser(authData.user);

      const projectsRes = await fetch('/api/projects');
      const projectsData = await projectsRes.json();
      setProjects(projectsData.projects || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName, description: newProjectDesc }),
      });

      if (res.ok) {
        const data = await res.json();
        setIsCreateModalOpen(false);
        setNewProjectName('');
        setNewProjectDesc('');
        fetchData(); // Refresh list
        // Optionally redirect to new project
        // router.push(`/project/${data.projectId}`);
      }
    } catch (error) {
      console.error('Error creating project:', error);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setProjects([]);
    router.refresh();
  };

  const handleAddCollaborator = async (projectId: string) => {
      const email = prompt('請輸入協作者郵箱：');
      if (!email) return;

      try {
          const res = await fetch(`/api/projects/${projectId}/collaborators`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email }),
          });
          
          if (res.ok) {
              alert('添加成功');
              fetchData();
          } else {
              const data = await res.json();
              alert(data.error || '添加失敗');
          }
      } catch (e) {
          alert('發生錯誤');
      }
  };

  const handleRemoveCollaborator = async (projectId: string, userId: string) => {
      if(!confirm('確定要移除該協作者嗎？')) return;
      
      try {
          const res = await fetch(`/api/projects/${projectId}/collaborators`, {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId }),
          });
          
          if (res.ok) {
              fetchData();
          } else {
              alert('移除失敗');
          }
      } catch (e) {
          alert('發生錯誤');
      }
  };

  if (loading) {
    return <div className="flex h-screen items-center justify-center">加載中...</div>;
  }

  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 flex-col gap-4">
        <h1 className="text-2xl font-bold text-gray-800">歡迎來到項目管理系統</h1>
        <div className="flex gap-4">
          <Link href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
            登錄
          </Link>
          <Link href="/register" className="px-6 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">
            註冊
          </Link>
        </div>
      </div>
    );
  }

  const myProjects = projects.filter(p => p.owner_id === user.id);
  const sharedProjects = projects.filter(p => p.owner_id !== user.id);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-md flex flex-col">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold">
              {user.name[0].toUpperCase()}
            </div>
            <div>
              <div className="font-medium text-gray-900">{user.name}</div>
              <div className="text-xs text-gray-500">{user.email}</div>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="text-sm text-red-500 hover:text-red-700"
          >
            退出登錄
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">導航</div>
          <a href="#" className="block px-4 py-2 bg-blue-50 text-blue-700 rounded-md font-medium">
            我的項目
          </a>
          <a href="#" className="block px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-md">
            分享給我的
          </a>
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-xs text-gray-500 mb-1">當前積分</div>
            <div className="text-xl font-bold text-blue-600">{user.points}</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-800">項目列表</h1>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 shadow-sm"
          >
            + 新建項目
          </button>
        </div>

        <div className="space-y-8">
          {/* My Projects */}
          <section>
            <h2 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <span>📁</span> 我的項目
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myProjects.map(project => (
                <div key={project.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <Link href={`/project/${project.id}`} className="text-lg font-bold text-gray-800 hover:text-blue-600">
                      {project.name}
                    </Link>
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">Owner</span>
                  </div>
                  <p className="text-gray-500 text-sm mb-4 line-clamp-2 h-10">
                    {project.description || '暫無描述'}
                  </p>
                  
                  <div className="border-t border-gray-100 pt-4 mt-2">
                    <div className="flex justify-between items-center">
                        <div className="text-xs text-gray-500">
                            {(Array.isArray(project.collaborators) ? project.collaborators : JSON.parse(project.collaborators as any || '[]'))?.length || 0} 位協作者
                        </div>
                        <button 
                            onClick={() => handleAddCollaborator(project.id)}
                            className="text-xs text-blue-600 hover:text-blue-800"
                        >
                            管理協作者
                        </button>
                    </div>
                  </div>
                </div>
              ))}
              {myProjects.length === 0 && (
                <div className="col-span-full text-center py-10 text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
                  還沒有創建任何項目
                </div>
              )}
            </div>
          </section>

          {/* Shared Projects */}
          <section>
            <h2 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <span>🤝</span> 分享給我的
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sharedProjects.map(project => (
                <div key={project.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <Link href={`/project/${project.id}`} className="text-lg font-bold text-gray-800 hover:text-blue-600">
                      {project.name}
                    </Link>
                    <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full">Shared</span>
                  </div>
                  <p className="text-gray-500 text-sm mb-4 line-clamp-2 h-10">
                    {project.description || '暫無描述'}
                  </p>
                  <div className="border-t border-gray-100 pt-4 mt-2 flex items-center gap-2">
                    <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs text-gray-600">
                        {project.owner_name?.[0]}
                    </div>
                    <span className="text-xs text-gray-500">所有者: {project.owner_name}</span>
                  </div>
                </div>
              ))}
               {sharedProjects.length === 0 && (
                <div className="col-span-full text-center py-10 text-gray-400 bg-white rounded-xl border border-dashed border-gray-300">
                  暫無分享給您的項目
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Create Project Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-gray-900 mb-4">新建項目</h3>
            <form onSubmit={handleCreateProject}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">項目名稱</label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">描述 (可選)</label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  創建
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
