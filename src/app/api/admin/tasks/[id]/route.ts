
import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getSession } from '@/lib/auth';

// Helper to check admin status
async function isAdmin() {
  const session = await getSession();
  if (!session || !session.user) return false;
  
  const [users]: any = await pool.query('SELECT role FROM users WHERE id = ?', [session.user.id]);
  if (users.length === 0) return false;
  
  return users[0].role === 'admin';
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const { id } = await params;
    const { source_project_id, user_id, status, type } = await request.json();

    const updates: string[] = [];
    const values: any[] = [];

    if (source_project_id) {
      updates.push('source_project_id = ?');
      values.push(source_project_id);
    }
    if (user_id) {
      updates.push('user_id = ?');
      values.push(user_id);
    }
    if (status) {
      updates.push('status = ?');
      values.push(status);
    }
    if (type) {
      updates.push('type = ?');
      values.push(type);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    values.push(id);
    await pool.query(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, values);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating task:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const { id } = await params;
    await pool.query('DELETE FROM tasks WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting task:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
