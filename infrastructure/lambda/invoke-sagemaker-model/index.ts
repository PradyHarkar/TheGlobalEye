import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { SageMakerRuntimeClient, InvokeEndpointCommand } from '@aws-sdk/client-sagemaker-runtime';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

const sagemakerClient = new SageMakerRuntimeClient({});
const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);
const s3Client = new S3Client({});

const ENDPOINT_NAME = process.env.SAGEMAKER_ENDPOINT_NAME ?? 'global-eye-leak-detector';
const INSPECTION_TABLE = process.env.INSPECTION_RESULTS_TABLE ?? 'GlobalEye-InspectionResults';
const TEST_DETECTIONS_TABLE = process.env.TEST_DETECTIONS_TABLE ?? 'GlobalEye-TestDetections';
const TEST_DATA_BUCKET = process.env.TEST_DATA_BUCKET ?? '';
const INSPECTION_IMAGES_BUCKET = process.env.INSPECTION_IMAGES_BUCKET ?? '';
const SAGEMAKER_ENABLED = process.env.SAGEMAKER_ENABLED === 'true';

interface Detection {
  class: string;
  confidence: number;
  bbox: [number, number, number, number];
}

interface AnalyzeRequest {
  image: string;         // base64-encoded JPEG/PNG
  testMode?: boolean;
  userId: string;
  orgId: string;
  filename?: string;
  latitude?: number;
  longitude?: number;
}

const DETECTION_CLASSES = [
  'leak_confirmed',
  'leak_suspected',
  'pipe_visible',
  'pipe_corroded',
  'crack_structural',
  'thermal_anomaly',
  'pooling_water',
];

function getMockDetections(): Detection[] {
  const count = Math.floor(Math.random() * 3) + 1;
  return Array.from({ length: count }, () => ({
    class: DETECTION_CLASSES[Math.floor(Math.random() * DETECTION_CLASSES.length)],
    confidence: parseFloat((Math.random() * 0.45 + 0.50).toFixed(3)),
    bbox: [
      Math.floor(Math.random() * 150 + 20),
      Math.floor(Math.random() * 150 + 20),
      Math.floor(Math.random() * 200 + 200),
      Math.floor(Math.random() * 200 + 200),
    ] as [number, number, number, number],
  }));
}

function cors(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  };
}

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    if (!event.body) {
      return { statusCode: 400, headers: cors(), body: JSON.stringify({ message: 'Request body required' }) };
    }

    const rawBody = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf-8')
      : event.body;

    const body: AnalyzeRequest = JSON.parse(rawBody);
    const { image, testMode = false, userId, orgId, filename = 'upload.jpg', latitude, longitude } = body;

    if (!image || !userId || !orgId) {
      return {
        statusCode: 400,
        headers: cors(),
        body: JSON.stringify({ message: 'image, userId, and orgId are required' }),
      };
    }

    // Validate base64
    const imageBuffer = Buffer.from(image, 'base64');
    if (imageBuffer.length === 0) {
      return { statusCode: 400, headers: cors(), body: JSON.stringify({ message: 'Invalid image data' }) };
    }

    let detections: Detection[];

    if (SAGEMAKER_ENABLED) {
      const command = new InvokeEndpointCommand({
        EndpointName: ENDPOINT_NAME,
        ContentType: 'image/jpeg',
        Accept: 'application/json',
        Body: imageBuffer,
      });
      const response = await sagemakerClient.send(command);
      const responseBody = Buffer.from(response.Body as Uint8Array).toString('utf-8');
      const parsed = JSON.parse(responseBody) as { detections?: Detection[] };
      detections = parsed.detections ?? [];
    } else {
      // Dev mode — mock detections so the full pipeline can be tested end-to-end
      detections = getMockDetections();
    }

    const now = new Date().toISOString();
    const id = randomUUID();

    if (testMode) {
      // Store image in test data bucket
      if (TEST_DATA_BUCKET) {
        await s3Client.send(
          new PutObjectCommand({
            Bucket: TEST_DATA_BUCKET,
            Key: `test-uploads/${userId}/${id}/${filename}`,
            Body: imageBuffer,
            ContentType: 'image/jpeg',
            Metadata: { userId, orgId, createdAt: now },
          })
        );
      }

      await docClient.send(
        new PutCommand({
          TableName: TEST_DETECTIONS_TABLE,
          Item: {
            detectionId: id,
            userId,
            orgId,
            filename,
            detections,
            detectionCount: detections.length,
            testMode: true,
            sagemakerEnabled: SAGEMAKER_ENABLED,
            createdAt: now,
          },
        })
      );

      return {
        statusCode: 200,
        headers: cors(),
        body: JSON.stringify({ detectionId: id, detections, testMode: true, sagemakerEnabled: SAGEMAKER_ENABLED, createdAt: now }),
      };
    }

    // Production inspection — store image + results
    if (INSPECTION_IMAGES_BUCKET) {
      await s3Client.send(
        new PutObjectCommand({
          Bucket: INSPECTION_IMAGES_BUCKET,
          Key: `inspections/${orgId}/${id}/${filename}`,
          Body: imageBuffer,
          ContentType: 'image/jpeg',
          Metadata: { userId, orgId, createdAt: now },
        })
      );
    }

    const imageKey = INSPECTION_IMAGES_BUCKET
      ? `inspections/${orgId}/${id}/${filename}`
      : null;

    await docClient.send(
      new PutCommand({
        TableName: INSPECTION_TABLE,
        Item: {
          inspectionId: id,
          orgId,
          userId,
          filename,
          imageKey,
          detections,
          detectionCount: detections.length,
          latitude: latitude ?? null,
          longitude: longitude ?? null,
          sagemakerEnabled: SAGEMAKER_ENABLED,
          createdAt: now,
        },
      })
    );

    return {
      statusCode: 200,
      headers: cors(),
      body: JSON.stringify({
        inspectionId: id,
        detections,
        sagemakerEnabled: SAGEMAKER_ENABLED,
        createdAt: now,
      }),
    };
  } catch (error) {
    console.error('Error in invokeSageMakerModel:', error);
    return {
      statusCode: 500,
      headers: cors(),
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
