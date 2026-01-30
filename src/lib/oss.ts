
import OSS from 'ali-oss';
import pool from './db';

export async function getOssConfig() {
  // Get endpoint type from settings table
  const [settings]: any = await pool.query("SELECT `value` FROM settings WHERE `key` = 'oss_endpoint_type'");
  const endpointType = settings[0]?.value || 'external';

  const config = {
    region: 'oss-cn-hongkong',
    accessKeyId: process.env.ALIYUN_OSS_ACCESS_KEY_ID,
    accessKeySecret: process.env.ALIYUN_OSS_ACCESS_KEY_SECRET,
    bucket: process.env.ALIYUN_OSS_BUCKET_NAME,
    secure: true,
  };

  // If you have specific endpoints in env, use them
  const internalEndpoint = process.env.ALIYUN_OSS_INTERNAL_ENDPOINT || 'oss-cn-hongkong-internal.aliyuncs.com';
  const externalEndpoint = process.env.ALIYUN_OSS_EXTERNAL_ENDPOINT || 'oss-cn-hongkong.aliyuncs.com';

  return {
    ...config,
    endpoint: endpointType === 'internal' ? internalEndpoint : externalEndpoint,
  };
}

export async function createOssClient() {
  const config = await getOssConfig();
  return new OSS(config);
}

/**
 * 將 OSS URL 轉換為代理 URL
 * 為了安全和解決私有桶權限問題，始終使用代理
 */
export async function getImageUrl(originalUrl: string) {
  if (!originalUrl) return originalUrl;

  // 始終返回代理 URL，因為 OSS 桶可能是私有的
  return `/api/proxy/image?url=${encodeURIComponent(originalUrl)}`;
}
