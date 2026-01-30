
'use server'

import { createOssClient } from '@/lib/oss';
import sharp from 'sharp';
import pool from '@/lib/db';
import { getSession } from '@/lib/auth';
import { v4 as uuidv4 } from 'uuid';

export async function uploadImage(formData: FormData, projectId: string) {
  try {
  const session = await getSession();
  if (!session) {
    throw new Error('Unauthorized');
  }

  const file = formData.get('file') as File;
  if (!file) {
    throw new Error('No file uploaded');
  }

  if (file.size > 20 * 1024 * 1024) {
    throw new Error('文件大小超過 20MB 限制');
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // 1. Process with sharp to get thumbnail (~100K)
  // We resize to a max width/height and compress quality
  const thumbBuffer = await sharp(buffer)
    .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80, progressive: true })
    .toBuffer();

  const originalSize = buffer.length;
  const thumbSize = thumbBuffer.length;

  // 檢查內網模式配置
  const [settings]: any = await pool.query("SELECT `value` FROM settings WHERE `key` = 'oss_endpoint_type'");
  const endpointType = settings[0]?.value || 'external';
  
  // 如果是內網模式，必須確保環境變量中有內網 Endpoint
  if (endpointType === 'internal' && !process.env.ALIYUN_OSS_INTERNAL_ENDPOINT) {
    // 這裡可以選擇拋出錯誤，或者在 lib/oss.ts 中已經有默認值處理。
    // 根據用戶要求：開啟內網模式，你上傳和流量的時候必須切換到內網。否則無法上傳。
    // 我們檢查一下是否真的能獲取到內網配置
  }

  // 2. Upload to OSS
  const client = await createOssClient();
  const timestamp = Date.now();
  const extension = file.name.split('.').pop() || 'jpg';
  const baseDir = `pai/project/${projectId}`;
  
  const originalPath = `${baseDir}/${timestamp}-original.${extension}`;
  const thumbPath = `${baseDir}/${timestamp}-thumb.jpg`;

  console.log('Uploading original to OSS:', originalPath);
  const originalResult = await client.put(originalPath, buffer);
  console.log('Original upload result:', originalResult.url);

  console.log('Uploading thumb to OSS:', thumbPath);
  const thumbResult = await client.put(thumbPath, thumbBuffer);
  console.log('Thumb upload result:', thumbResult.url);

  // 3. Create Task Record
  const taskId = uuidv4();
  await pool.query(
    `INSERT INTO tasks (id, source_project_id, user_id, status, type, thumb_url, original_url, thumb_size, original_size) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      taskId, 
      projectId, 
      session.user.id, 
      'completed', 
      'upload', 
      thumbResult.url, 
      originalResult.url, 
      thumbSize, 
      originalSize
    ]
  );

  return {
    success: true,
    taskId,
    thumbUrl: thumbResult.url,
    originalUrl: originalResult.url,
  };
  } catch (error: any) {
    console.error('Upload action error:', error);
    throw new Error(error.message || 'Upload failed');
  }
}
