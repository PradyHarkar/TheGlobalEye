import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  QueryCommand,
  ScanCommand,
} from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const ACTIONS_TABLE = process.env.ACTIONS_TABLE ?? 'GlobalEye-Actions';

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const orgId = event.queryStringParameters?.orgId;
    const assigneeId = event.queryStringParameters?.assigneeId;

    let items: Record<string, unknown>[] = [];

    if (assigneeId) {
      // Query by assigneeId using GSI
      const result = await docClient.send(
        new QueryCommand({
          TableName: ACTIONS_TABLE,
          IndexName: 'assignee-index',
          KeyConditionExpression: 'assigneeId = :assigneeId',
          ExpressionAttributeValues: {
            ':assigneeId': assigneeId,
          },
        })
      );
      items = (result.Items ?? []) as Record<string, unknown>[];

      // Filter by orgId if also provided
      if (orgId) {
        items = items.filter((item) => item['orgId'] === orgId);
      }
    } else if (orgId) {
      // Scan filtered by orgId (no GSI on orgId for the actions table partition key is actionId)
      const result = await docClient.send(
        new ScanCommand({
          TableName: ACTIONS_TABLE,
          FilterExpression: 'orgId = :orgId',
          ExpressionAttributeValues: {
            ':orgId': orgId,
          },
        })
      );
      items = (result.Items ?? []) as Record<string, unknown>[];
    } else {
      // Return all actions (admin usage - consider adding pagination for production)
      const result = await docClient.send(
        new ScanCommand({ TableName: ACTIONS_TABLE })
      );
      items = (result.Items ?? []) as Record<string, unknown>[];
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, count: items.length }),
    };
  } catch (error) {
    console.error('Error in getActions:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
