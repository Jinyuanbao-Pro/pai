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
    const { 
      name, 
      model_id, 
      provider, 
      type, 
      api_url, 
      api_key, 
      config, 
      error_handling, 
      points, 
      is_enabled 
    } = await request.json();

    const updates: string[] = [];
    const values: any[] = [];

    if (name) {
      updates.push('name = ?');
      values.push(name);
    }
    if (model_id) {
      updates.push('model_id = ?');
      values.push(model_id);
    }
    if (provider) {
      updates.push('provider = ?');
      values.push(provider);
    }
    if (type) {
      updates.push('type = ?');
      values.push(type);
    }
    if (api_url) {
      updates.push('api_url = ?');
      values.push(api_url);
    }
    if (api_key) {
      updates.push('api_key = ?');
      values.push(api_key);
    }
    if (config !== undefined) {
      updates.push('config = ?');
      values.push(config ? JSON.stringify(config) : null);
    }
    if (error_handling !== undefined) {
      updates.push('error_handling = ?');
      values.push(error_handling ? JSON.stringify(error_handling) : null);
    }
    if (points !== undefined) {
      updates.push('points = ?');
      values.push(points);
    }
    if (is_enabled !== undefined) {
      updates.push('is_enabled = ?');
      values.push(is_enabled ? 1 : 0);
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
    }

    values.push(id);
    await pool.query(`UPDATE models SET ${updates.join(', ')} WHERE id = ?`, values);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating model:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const { id } = await params;
    await pool.query('DELETE FROM models WHERE id = ?', [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting model:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
