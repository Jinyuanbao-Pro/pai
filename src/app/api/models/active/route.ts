import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [models]: any = await pool.query(
      'SELECT id, name, model_id, type, config, points FROM models WHERE is_enabled = 1 AND type = "image" ORDER BY name ASC'
    );
    
    // Ensure config is parsed
    models.forEach((m: any) => {
      if (typeof m.config === 'string') {
        try { m.config = JSON.parse(m.config); } catch(e) {}
      }
    });

    return NextResponse.json({ models });
  } catch (error) {
    console.error('Error fetching active image models:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
