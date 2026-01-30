
import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getSession } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

// Helper to check admin status
async function isAdmin() {
  const session = await getSession();
  if (!session || !session.user) return false;
  
  const [users]: any = await pool.query('SELECT role FROM users WHERE id = ?', [session.user.id]);
  if (users.length === 0) return false;
  
  return users[0].role === 'admin';
}

export async function GET(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');
  const search = searchParams.get('search') || '';
  const offset = (page - 1) * limit;

  try {
    // Join with users to get user info
    let query = `
      SELECT t.*, u.email as user_email, u.name as user_name 
      FROM tasks t 
      LEFT JOIN users u ON t.user_id = u.id
    `;
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM tasks t 
      LEFT JOIN users u ON t.user_id = u.id
    `;
    const params: any[] = [];

    if (search) {
      const searchClause = ' WHERE t.status LIKE ? OR t.type LIKE ? OR u.email LIKE ?';
      query += searchClause;
      countQuery += searchClause;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY t.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [tasks] = await pool.query(query, params);
    const [countResult]: any = await pool.query(countQuery, search ? [`%${search}%`, `%${search}%`, `%${search}%`] : []);
    
    return NextResponse.json({
      tasks,
      total: countResult[0].total,
      page,
      limit,
      totalPages: Math.ceil(countResult[0].total / limit)
    });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const { source_project_id, user_id, status, type } = await request.json();

    const id = uuidv4();

    await pool.query(
      'INSERT INTO tasks (id, source_project_id, user_id, status, type) VALUES (?, ?, ?, ?, ?)',
      [id, source_project_id, user_id, status, type]
    );

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Error creating task:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
