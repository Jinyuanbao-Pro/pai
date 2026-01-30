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

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  try {
    const { modelId, prompt, files } = await request.json();

    // Get model details
    const [models]: any = await pool.query('SELECT * FROM models WHERE id = ?', [modelId]);
    if (models.length === 0) {
      return NextResponse.json({ error: `Model not found` }, { status: 404 });
    }

    const model = models[0];
    const { model_id, api_url, api_key, error_handling } = model;
    
    if (!api_url || !api_key || !model_id) {
      return NextResponse.json({ error: 'Model configuration missing (URL/Key/ID)' }, { status: 400 });
    }

    // Construct the endpoint
    const baseUrl = api_url.endsWith('/') ? api_url.slice(0, -1) : api_url;
    const endpoint = `${baseUrl}/v1beta/models/${model_id}:generateContent?key=${api_key}`;

    // Construct the payload
    const parts: any[] = [];

    // Add text prompt first
    if (prompt) {
      parts.push({ text: prompt });
    }

    // Add files (images, videos, etc.)
    if (files && files.length > 0) {
      files.forEach((file: { mimeType: string, data: string }) => {
        // data is expected to be base64 string without prefix
        const base64Data = file.data.includes(',') ? file.data.split(',')[1] : file.data;
        parts.push({
          inline_data: {
            mime_type: file.mimeType,
            data: base64Data
          }
        });
      });
    }

    const body: any = {
      contents: [{ parts }]
    };

    console.log('Forwarding Text Model request to:', endpoint);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Upstream Error:', data);
      
      let errConfig: any = error_handling;
      if (typeof errConfig === 'string') {
        try { errConfig = JSON.parse(errConfig); } catch(e) {}
      }

      const errorMsg = JSON.stringify(data);
      let finalMappedMessage = errConfig?.generic || '未知錯誤，請檢查後重試。';
      let shouldRefund = false;

      if (errConfig?.mappings && Array.isArray(errConfig.mappings)) {
        for (const mapping of errConfig.mappings) {
          if (errorMsg.includes(mapping.original)) {
            finalMappedMessage = mapping.mapped;
            shouldRefund = mapping.refund;
            break;
          }
        }
      }

      return NextResponse.json({ 
        error: finalMappedMessage, 
        originalError: data,
        shouldRefund: shouldRefund,
        isMapped: true 
      }, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Text Proxy Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
