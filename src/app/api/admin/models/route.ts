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
    let query = 'SELECT * FROM models';
    let countQuery = 'SELECT COUNT(*) as total FROM models';
    const params: any[] = [];

    if (search) {
      const searchClause = ' WHERE name LIKE ? OR model_id LIKE ? OR provider LIKE ?';
      query += searchClause;
      countQuery += searchClause;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [models]: any = await pool.query(query, params);
    
    // Ensure JSON fields are parsed if they come as strings
    models.forEach((m: any) => {
      if (typeof m.config === 'string') {
        try { m.config = JSON.parse(m.config); } catch(e) {}
      }
      if (typeof m.error_handling === 'string') {
        try { m.error_handling = JSON.parse(m.error_handling); } catch(e) {}
      }
    });

    const [countResult]: any = await pool.query(countQuery, search ? [`%${search}%`, `%${search}%`, `%${search}%`] : []);
    
    return NextResponse.json({
      models,
      total: countResult[0].total,
      page,
      limit,
      totalPages: Math.ceil(countResult[0].total / limit)
    });
  } catch (error) {
    console.error('Error fetching models:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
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

    if (!name || !model_id) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const id = uuidv4();

    await pool.query(
      'INSERT INTO models (id, name, model_id, provider, type, api_url, api_key, config, error_handling, points, is_enabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id, 
        name, 
        model_id, 
        provider, 
        type || 'text', 
        api_url, 
        api_key, 
        config ? JSON.stringify(config) : null, 
        error_handling ? JSON.stringify(error_handling) : null, 
        points || 0,
        is_enabled !== undefined ? is_enabled : 1
      ]
    );

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error('Error creating model:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
