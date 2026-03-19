import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const client = new SecretsManagerClient({});

const cache = new Map<string, { value: Record<string, string>; expiresAt: number }>();
const TTL_MS = 5 * 60 * 1000; // 5 min cache — avoids hammering Secrets Manager per request

export async function getSecret(secretArn: string): Promise<Record<string, string>> {
  const now = Date.now();
  const cached = cache.get(secretArn);
  if (cached && cached.expiresAt > now) return cached.value;

  const response = await client.send(
    new GetSecretValueCommand({ SecretId: secretArn })
  );

  const value = JSON.parse(response.SecretString ?? '{}') as Record<string, string>;
  cache.set(secretArn, { value, expiresAt: now + TTL_MS });
  return value;
}

export async function getCopernicusCredentials(): Promise<{ client_id: string; client_secret: string }> {
  const arn = process.env.COPERNICUS_SECRET_ARN ?? '';
  const secret = await getSecret(arn);
  return { client_id: secret['client_id'] ?? '', client_secret: secret['client_secret'] ?? '' };
}
