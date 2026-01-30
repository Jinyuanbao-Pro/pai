
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: projectId } = await params;

  try {
    const { email } = await request.json();
    
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // 1. Verify project ownership
    const [projects]: any = await pool.query('SELECT owner_id, collaborators FROM projects WHERE id = ?', [projectId]);
    const project = projects[0];

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (project.owner_id !== session.user.id) {
      return NextResponse.json({ error: 'Only the owner can add collaborators' }, { status: 403 });
    }

    // 2. Find user by email
    const [users]: any = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    const userToAdd = users[0];

    if (!userToAdd) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (userToAdd.id === project.owner_id) {
        return NextResponse.json({ error: 'Cannot add owner as collaborator' }, { status: 400 });
    }

    // 3. Add to collaborators list
    let collaborators = project.collaborators || [];
    // Ensure it's an array (MySQL JSON type handling)
    if (typeof collaborators === 'string') {
        try { collaborators = JSON.parse(collaborators); } catch(e) { collaborators = []; }
    }

    if (collaborators.includes(userToAdd.id)) {
      return NextResponse.json({ error: 'User is already a collaborator' }, { status: 409 });
    }

    collaborators.push(userToAdd.id);

    await pool.query('UPDATE projects SET collaborators = ? WHERE id = ?', [JSON.stringify(collaborators), projectId]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Add collaborator error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: projectId } = await params;

  try {
    const { userId } = await request.json();

    // 1. Verify project ownership
    const [projects]: any = await pool.query('SELECT owner_id, collaborators FROM projects WHERE id = ?', [projectId]);
    const project = projects[0];

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (project.owner_id !== session.user.id) {
      return NextResponse.json({ error: 'Only the owner can remove collaborators' }, { status: 403 });
    }

    // 2. Remove from collaborators list
    let collaborators = project.collaborators || [];
    if (typeof collaborators === 'string') {
        try { collaborators = JSON.parse(collaborators); } catch(e) { collaborators = []; }
    }

    const newCollaborators = collaborators.filter((id: string) => id !== userId);

    await pool.query('UPDATE projects SET collaborators = ? WHERE id = ?', [JSON.stringify(newCollaborators), projectId]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Remove collaborator error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await getSession();
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: projectId } = await params;

    try {
        // Check access first (optional but good practice)
        const [projects]: any = await pool.query('SELECT owner_id, collaborators FROM projects WHERE id = ?', [projectId]);
        const project = projects[0];
        
        if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });

        // Parse collaborators
        let collaboratorIds = project.collaborators || [];
        if (typeof collaboratorIds === 'string') {
             try { collaboratorIds = JSON.parse(collaboratorIds); } catch(e) { collaboratorIds = []; }
        }
        
        if (collaboratorIds.length === 0) {
            return NextResponse.json({ collaborators: [] });
        }

        // Fetch user details
        // Using IN clause
        const [users]: any = await pool.query('SELECT id, name, email, avatar FROM users WHERE id IN (?)', [collaboratorIds]);
        
        return NextResponse.json({ collaborators: users });

    } catch (error) {
        console.error('Get collaborators error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
