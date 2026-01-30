import { getSession } from '@/lib/auth';
import pool from '@/lib/db';
import { redirect } from 'next/navigation';
import ProjectEditor from '@/components/ProjectEditor';

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id: projectId } = await params;

  // Verify project access
  const [projects]: any = await pool.query('SELECT owner_id, collaborators FROM projects WHERE id = ?', [projectId]);
  const project = projects[0];

  if (!project) {
    redirect('/'); // Or 404 page
  }

  let collaborators: string[] = [];
  if (project.collaborators) {
      try {
          collaborators = typeof project.collaborators === 'string' 
            ? JSON.parse(project.collaborators) 
            : project.collaborators;
      } catch (e) {
          collaborators = [];
      }
  }

  const isOwner = project.owner_id === session.user.id;
  const isCollaborator = collaborators.includes(session.user.id);

  if (!isOwner && !isCollaborator) {
    redirect('/');
  }

  return <ProjectEditor projectId={projectId} currentUser={session.user} />;
}
