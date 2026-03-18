import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const ACTIONS_TABLE = process.env.ACTIONS_TABLE ?? 'GlobalEye-Actions';

interface UpdateActionBody {
  orgId: string;
  title?: string;
  description?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  status?: 'open' | 'in-progress' | 'completed' | 'cancelled';
  assigneeId?: string;
  dueDate?: string;
}

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const actionId = event.pathParameters?.actionId;

    if (!actionId) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'actionId path parameter is required' }),
      };
    }

    if (!event.body) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Request body is required' }),
      };
    }

    const body: UpdateActionBody = JSON.parse(event.body);
    const { orgId, ...fieldsToUpdate } = body;

    if (!orgId) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'orgId is required in the request body' }),
      };
    }

    const updatableFields = Object.entries(fieldsToUpdate).filter(
      ([, v]) => v !== undefined
    );

    if (updatableFields.length === 0) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'No fields to update provided' }),
      };
    }

    const updateExpressionParts = updatableFields.map(
      ([key], idx) => `#field${idx} = :val${idx}`
    );
    const expressionAttributeNames = Object.fromEntries(
      updatableFields.map(([key], idx) => [`#field${idx}`, key])
    );
    const expressionAttributeValues: Record<string, unknown> = Object.fromEntries(
      updatableFields.map(([, val], idx) => [`:val${idx}`, val])
    );

    // Always update an updatedAt timestamp
    updateExpressionParts.push('#updatedAt = :updatedAt');
    expressionAttributeNames['#updatedAt'] = 'updatedAt';
    expressionAttributeValues[':updatedAt'] = new Date().toISOString();

    const result = await docClient.send(
      new UpdateCommand({
        TableName: ACTIONS_TABLE,
        Key: { actionId, orgId },
        UpdateExpression: `SET ${updateExpressionParts.join(', ')}`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: expressionAttributeValues,
        ConditionExpression: 'attribute_exists(actionId)',
        ReturnValues: 'ALL_NEW',
      })
    );

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result.Attributes),
    };
  } catch (error: unknown) {
    console.error('Error in updateAction:', error);

    if (
      error instanceof Error &&
      error.name === 'ConditionalCheckFailedException'
    ) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Action not found' }),
      };
    }

    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
