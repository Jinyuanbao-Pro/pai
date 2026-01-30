import { NextRequest, NextResponse } from 'next/server';
import { createOssClient } from '@/lib/oss';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');

  if (!imageUrl) {
    return new NextResponse('Missing image URL', { status: 400 });
  }

  try {
    const client = await createOssClient();
    
    // 從 URL 中解析出 object name
    // 假設 URL 格式為: http://bucket.oss-endpoint/path/to/file.jpg
    let objectName = '';
    try {
      const url = new URL(imageUrl);
      // 去掉開頭的 '/'
      objectName = url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
    } catch (e) {
      // 如果不是完整的 URL，嘗試當作路徑處理
      objectName = imageUrl.startsWith('/') ? imageUrl.substring(1) : imageUrl;
    }

    if (!objectName) {
      return new NextResponse('Invalid image path', { status: 400 });
    }

    // 獲取文件流
    const result = await client.getStream(objectName);

    // 設置響應頭
    const headers = new Headers();
    const resHeaders = result.res.headers as any;
    if (resHeaders['content-type']) {
      headers.set('Content-Type', resHeaders['content-type']);
    } else {
      headers.set('Content-Type', 'image/jpeg');
    }

    if (resHeaders['content-length']) {
      headers.set('Content-Length', resHeaders['content-length']);
    }

    // 設置緩存：緩存一年
    headers.set('Cache-Control', 'public, max-age=31536000, immutable');

    // 返回流式響應
    // 注意：Next.js NextResponse 接受 ReadableStream，而 OSS 返回的是 Node.js 的 Readable 流
    // 我們需要將其轉換或直接使用 Response
    
    // @ts-ignore - result.stream is a Node.js Readable stream
    return new Response(result.stream, {
      status: 200,
      headers,
    });
  } catch (error: any) {
    console.error('Image proxy error:', error);
    return new NextResponse('Image not found or proxy error', { status: 404 });
  }
}
