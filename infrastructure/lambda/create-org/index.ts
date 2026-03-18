import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'crypto';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const ORGANIZATIONS_TABLE = process.env.ORGANIZATIONS_TABLE ?? 'GlobalEye-Organizations';

interface CreateOrgBody {
  name: string;
  ownerId: string;
}

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Request body is required' }),
      };
    }

    const body: CreateOrgBody = JSON.parse(event.body);
    const { name, ownerId } = body;

    if (!name || !ownerId) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'name and ownerId are required' }),
      };
    }

    const orgId = randomUUID();
    const createdAt = new Date().toISOString();

    const org = {
      orgId,
      name,
      ownerId,
      createdAt,
    };

    await docClient.send(
      new PutCommand({
        TableName: ORGANIZATIONS_TABLE,
        Item: org,
        ConditionExpression: 'attribute_not_exists(orgId)',
      })
    );

    return {
      statusCode: 201,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(org),
    };
  } catch (error) {
    console.error('Error in createOrg:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
