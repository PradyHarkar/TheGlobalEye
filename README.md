# GlobalEye Company

A situational awareness platform enabling organizations to monitor data sources, assign actions, and coordinate responses across analyst, commander, and actioner roles.

## Project Structure

```
GlobalEyeCompany/
  frontend/          # React + TypeScript SPA (Vite)
  infrastructure/    # AWS CDK TypeScript project
  .gitignore
  README.md
```

## Architecture Overview

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Auth | AWS Cognito User Pool (email/password) |
| API | AWS API Gateway HTTP API (v2) |
| Compute | AWS Lambda (Node.js 20.x) |
| Database | AWS DynamoDB (on-demand) |
| Hosting | S3 + CloudFront (OAC) |

### DynamoDB Tables

| Table | PK | SK | GSI |
|---|---|---|---|
| GlobalEye-Organizations | orgId | — | — |
| GlobalEye-Users | userId | — | email-index (email) |
| GlobalEye-Actions | actionId | orgId | assignee-index (assigneeId) |
| GlobalEye-DataSources | orgId | sourceId | — |

### API Endpoints

All routes are protected by a Cognito JWT authorizer.

| Method | Path | Lambda | Description |
|---|---|---|---|
| GET | /users/{userId} | getUser | Fetch a user by ID |
| POST | /orgs | createOrg | Create a new organization |
| GET | /actions | getActions | List actions (filter by orgId / assigneeId) |
| PUT | /actions/{actionId} | updateAction | Update an existing action |

### User Roles

- **analyst** — monitors data sources and surfaces insights
- **commander** — reviews insights and assigns actions
- **actioner** — executes assigned actions and updates status

Custom Cognito attributes: `custom:role`, `custom:orgId`

---

## Prerequisites

- Node.js 20.x
- AWS CLI configured (`aws configure`)
- AWS CDK CLI: `npm install -g aws-cdk`

---

## Setup

### 1. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 2. Install Infrastructure Dependencies

```bash
cd infrastructure
npm install
```

---

## Development

### Run Frontend Locally

```bash
cd frontend
npm run dev
```

### Build Frontend

```bash
cd frontend
npm run build
```

### Synthesize CDK (dry run)

```bash
cd infrastructure
npm run synth
```

### Preview Infrastructure Changes

```bash
cd infrastructure
npm run diff
```

---

## Deployment

### 1. Bootstrap CDK (first time only)

```bash
cd infrastructure
npx cdk bootstrap aws://<ACCOUNT_ID>/<REGION>
```

### 2. Deploy the Stack

```bash
cd infrastructure
npm run deploy
```

CDK will output:

- `UserPoolId` — Cognito User Pool ID
- `UserPoolClientId` — Cognito App Client ID (use in the frontend)
- `CloudFrontUrl` — Public URL of the frontend
- `ApiUrl` — API Gateway endpoint

### 3. Deploy Frontend to S3

After infrastructure is deployed, build and sync the frontend to S3:

```bash
cd frontend
npm run build
aws s3 sync dist/ s3://global-eye-frontend-<ACCOUNT_ID> --delete
```

Then invalidate the CloudFront cache:

```bash
aws cloudfront create-invalidation \
  --distribution-id <DISTRIBUTION_ID> \
  --paths "/*"
```

---

## Teardown

To destroy all AWS resources:

```bash
cd infrastructure
npx cdk destroy
```

> Note: S3 bucket and DynamoDB tables use `RemovalPolicy.DESTROY` and will be deleted on stack teardown. Back up any important data first.

---

## Environment Variables (Frontend)

Create `frontend/.env.local` with the CDK outputs:

```env
VITE_USER_POOL_ID=us-east-1_xxxxxxxxx
VITE_USER_POOL_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
VITE_API_URL=https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com
```
