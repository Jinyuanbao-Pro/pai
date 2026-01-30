
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get projects owned by user OR where user is a collaborator
    // Note: collaborators is stored as JSON array of user IDs
    const query = `
      SELECT p.*, u.name as owner_name 
      FROM projects p 
      JOIN users u ON p.owner_id = u.id
      WHERE p.owner_id = ? 
      OR JSON_CONTAINS(p.collaborators, ?)
      ORDER BY p.updated_at DESC
    `;
    
    // JSON_CONTAINS requires the value to be a JSON string, so we wrap the ID in quotes
    const userIdJson = JSON.stringify(session.user.id);
    
    const [projects]: any = await pool.query(query, [session.user.id, userIdJson]);

    return NextResponse.json({ projects });
  } catch (error) {
    console.error('Fetch projects error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { name, description } = await request.json();
    
    if (!name) {
      return NextResponse.json({ error: 'Project name is required' }, { status: 400 });
    }

    const projectId = uuidv4();
    const canvasId = uuidv4(); // Default main canvas

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Create Project
      await connection.query(
        'INSERT INTO projects (id, name, description, owner_id, collaborators) VALUES (?, ?, ?, ?, ?)',
        [projectId, name, description || '', session.user.id, JSON.stringify([])]
      );

      // Create Default Main Canvas
      await connection.query(
        'INSERT INTO canvases (id, project_id, name) VALUES (?, ?, ?)',
        [canvasId, projectId, '主畫布']
      );

      await connection.commit();
      
      return NextResponse.json({ success: true, projectId });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Create project error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
