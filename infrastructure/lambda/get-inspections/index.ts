import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

const dynamoClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(dynamoClient);

const INSPECTION_TABLE = process.env.INSPECTION_RESULTS_TABLE ?? 'GlobalEye-InspectionResults';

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
    const inspectionId = event.pathParameters?.inspectionId;
    const orgId = event.queryStringParameters?.orgId;

    if (inspectionId && orgId) {
      // Fetch single inspection by composite key
      const result = await docClient.send(
        new GetCommand({
          TableName: INSPECTION_TABLE,
          Key: { inspectionId, orgId },
        })
      );

      if (!result.Item) {
        return {
          statusCode: 404,
          headers: cors(),
          body: JSON.stringify({ message: 'Inspection not found' }),
        };
      }

      return {
        statusCode: 200,
        headers: cors(),
        body: JSON.stringify(result.Item),
      };
    }

    if (orgId) {
      // List all inspections for an org via GSI
      const result = await docClient.send(
        new QueryCommand({
          TableName: INSPECTION_TABLE,
          IndexName: 'org-created-index',
          KeyConditionExpression: 'orgId = :orgId',
          ExpressionAttributeValues: { ':orgId': orgId },
          ScanIndexForward: false, // newest first
          Limit: 50,
        })
      );

      return {
        statusCode: 200,
        headers: cors(),
        body: JSON.stringify({ items: result.Items ?? [], count: result.Count ?? 0 }),
      };
    }

    return {
      statusCode: 400,
      headers: cors(),
      body: JSON.stringify({ message: 'orgId query parameter is required' }),
    };
  } catch (error) {
    console.error('Error in getInspections:', error);
    return {
      statusCode: 500,
      headers: cors(),
      body: JSON.stringify({ message: 'Internal server error' }),
    };
  }
};
