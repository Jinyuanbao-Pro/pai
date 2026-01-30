
import Link from 'next/link';

export default function AdminDashboard() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* User Management Card */}
        <Link href="/admin/users" className="block">
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow border border-gray-200">
            <h2 className="text-xl font-semibold mb-2 text-blue-600">User Management</h2>
            <p className="text-gray-600">
              Manage users, roles, levels, and points. View registration details.
            </p>
          </div>
        </Link>

        {/* Model Management Card */}
        <Link href="/admin/models" className="block">
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow border border-gray-200">
            <h2 className="text-xl font-semibold mb-2 text-green-600">Model Management</h2>
            <p className="text-gray-600">
              Configure AI models, providers, API keys, and endpoints.
            </p>
          </div>
        </Link>

        {/* Task Management Card */}
        <Link href="/admin/tasks" className="block">
          <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-shadow border border-gray-200">
            <h2 className="text-xl font-semibold mb-2 text-purple-600">Task Management</h2>
            <p className="text-gray-600">
              Monitor system tasks, view status, and manage task execution.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
}
