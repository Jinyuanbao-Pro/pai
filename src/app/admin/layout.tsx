
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import pool from '@/lib/db';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  // Verify admin role from DB to be sure
  const [users]: any = await pool.query('SELECT role FROM users WHERE id = ?', [session.user.id]);
  const user = users[0];

  if (!user || user.role !== 'admin') {
    redirect('/');
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-md">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-800">Admin Panel</h1>
        </div>
        <nav className="mt-6">
          <Link
            href="/admin/users"
            className="block px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          >
            User Management
          </Link>
          <Link
            href="/admin/models"
            className="block px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          >
            Model Management
          </Link>
          <Link
            href="/admin/tasks"
            className="block px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          >
            Task Management
          </Link>
          <Link
            href="/admin/settings"
            className="block px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"
          >
            Global Settings
          </Link>
          <Link
            href="/"
            className="block px-6 py-3 mt-6 text-gray-600 hover:bg-gray-50 hover:text-gray-900 border-t"
          >
            Back to Home
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
