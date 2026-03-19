import { S3Event } from 'aws-lambda';
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';

const s3Client = new S3Client({});
const TRAINING_BUCKET = process.env.TRAINING_BUCKET ?? '';

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'tiff', 'tif', 'webp']);

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    stream.on('data', (chunk: Buffer) => chunks.push(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

function contentTypeForExt(ext: string): string {
  if (ext === 'png') return 'image/png';
  if (ext === 'tiff' || ext === 'tif') return 'image/tiff';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export const handler = async (event: S3Event): Promise<void> => {
  const targetBucket = TRAINING_BUCKET;

  for (const record of event.Records) {
    const sourceBucket = record.s3.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, ' '));

    console.log(`Processing: s3://${sourceBucket}/${key}`);

    if (!key.startsWith('raw/')) {
      console.log(`Skipping — not in raw/ prefix: ${key}`);
      continue;
    }

    try {
      const getResp = await s3Client.send(
        new GetObjectCommand({ Bucket: sourceBucket, Key: key })
      );

      if (!getResp.Body) {
        console.warn(`Empty body for: ${key}`);
        continue;
      }

      const buffer = await streamToBuffer(getResp.Body as Readable);
      const filename = key.split('/').pop() ?? key;
      const ext = filename.split('.').pop()?.toLowerCase() ?? '';
      const timestamp = Date.now();

      if (IMAGE_EXTENSIONS.has(ext)) {
        // Direct image — copy to processed/images/
        const destKey = `processed/images/${timestamp}_${filename}`;
        await s3Client.send(
          new PutObjectCommand({
            Bucket: targetBucket || sourceBucket,
            Key: destKey,
            Body: buffer,
            ContentType: contentTypeForExt(ext),
            Metadata: {
              'source-key': key,
              'source-bucket': sourceBucket,
              'processed-at': new Date().toISOString(),
            },
          })
        );
        console.log(`Image copied to processed/: ${destKey} (${buffer.length} bytes)`);
      } else if (ext === 'zip') {
        // ZIP files: write a manifest so they can be extracted via Step Function or manual process
        // Full in-Lambda unzip requires a Lambda layer (e.g., unzipper npm package)
        const manifestKey = `processed/manifests/${timestamp}_${filename}.json`;
        const manifest = {
          sourceZip: key,
          sourceBucket,
          targetBucket: targetBucket || sourceBucket,
          receivedAt: new Date().toISOString(),
          sizeBytes: buffer.length,
          status: 'pending_extraction',
          note: 'Add unzipper Lambda layer for automatic extraction in production',
        };
        await s3Client.send(
          new PutObjectCommand({
            Bucket: targetBucket || sourceBucket,
            Key: manifestKey,
            Body: JSON.stringify(manifest, null, 2),
            ContentType: 'application/json',
          })
        );
        console.log(`ZIP manifest written: ${manifestKey}`);
      } else {
        console.log(`Unsupported type "${ext}" for key: ${key} — skipping`);
      }
    } catch (err) {
      console.error(`Failed to process ${key}:`, err);
      // Don't throw — process remaining records in batch
    }
  }
};
