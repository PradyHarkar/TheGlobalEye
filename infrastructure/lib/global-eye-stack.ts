import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigatewayv2 from 'aws-cdk-lib/aws-apigatewayv2';
import * as apigatewayv2Integrations from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as apigatewayv2Authorizers from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as path from 'path';

export class GlobalEyeStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // =========================================================
    // 1. COGNITO USER POOL
    // =========================================================
    const userPool = new cognito.UserPool(this, 'GlobalEyeUserPool', {
      userPoolName: 'GlobalEye-UserPool',
      selfSignUpEnabled: true,
      signInAliases: {
        email: true,
      },
      autoVerify: {
        email: true,
      },
      userVerification: {
        emailStyle: cognito.VerificationEmailStyle.CODE,
        emailSubject: 'GlobalEye - Verify your email',
        emailBody: 'Your GlobalEye verification code is {####}',
      },
      passwordPolicy: {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: false,
        requireDigits: true,
        requireSymbols: false,
      },
      customAttributes: {
        role: new cognito.StringAttribute({
          mutable: true,
          minLen: 1,
          maxLen: 50,
        }),
        orgId: new cognito.StringAttribute({
          mutable: true,
          minLen: 1,
          maxLen: 100,
        }),
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // =========================================================
    // 2. COGNITO USER POOL CLIENT (SPA - no secret)
    // =========================================================
    const userPoolClient = new cognito.UserPoolClient(this, 'GlobalEyeUserPoolClient', {
      userPool,
      userPoolClientName: 'GlobalEye-SPA-Client',
      generateSecret: false,
      authFlows: {
        userSrp: true,
        userPassword: true,
      },
      oAuth: {
        flows: {
          implicitCodeGrant: true,
          authorizationCodeGrant: true,
        },
        scopes: [
          cognito.OAuthScope.EMAIL,
          cognito.OAuthScope.OPENID,
          cognito.OAuthScope.PROFILE,
        ],
      },
      preventUserExistenceErrors: true,
    });

    // =========================================================
    // 3. DYNAMODB TABLES
    // =========================================================

    // Organizations table
    const organizationsTable = new dynamodb.Table(this, 'OrganizationsTable', {
      tableName: 'GlobalEye-Organizations',
      partitionKey: {
        name: 'orgId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Users table with GSI on email
    const usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: 'GlobalEye-Users',
      partitionKey: {
        name: 'userId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    usersTable.addGlobalSecondaryIndex({
      indexName: 'email-index',
      partitionKey: {
        name: 'email',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // Actions table with composite key and GSI on assigneeId
    const actionsTable = new dynamodb.Table(this, 'ActionsTable', {
      tableName: 'GlobalEye-Actions',
      partitionKey: {
        name: 'actionId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'orgId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    actionsTable.addGlobalSecondaryIndex({
      indexName: 'assignee-index',
      partitionKey: {
        name: 'assigneeId',
        type: dynamodb.AttributeType.STRING,
      },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // DataSources table with composite key
    const dataSourcesTable = new dynamodb.Table(this, 'DataSourcesTable', {
      tableName: 'GlobalEye-DataSources',
      partitionKey: {
        name: 'orgId',
        type: dynamodb.AttributeType.STRING,
      },
      sortKey: {
        name: 'sourceId',
        type: dynamodb.AttributeType.STRING,
      },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // =========================================================
    // 4. S3 BUCKET FOR FRONTEND HOSTING
    // =========================================================
    const frontendBucket = new s3.Bucket(this, 'FrontendBucket', {
      bucketName: `global-eye-frontend-${this.account}`,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: false,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    // =========================================================
    // 5. CLOUDFRONT DISTRIBUTION WITH OAC
    // =========================================================
    const oac = new cloudfront.S3OriginAccessControl(this, 'FrontendOAC', {
      description: 'OAC for GlobalEye frontend S3 bucket',
    });

    const s3Origin = origins.S3BucketOrigin.withOriginAccessControl(frontendBucket, {
      originAccessControl: oac,
    });

    const distribution = new cloudfront.Distribution(this, 'FrontendDistribution', {
      defaultRootObject: 'index.html',
      defaultBehavior: {
        origin: s3Origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        compress: true,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD_OPTIONS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      errorResponses: [
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.seconds(0),
        },
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.seconds(0),
        },
      ],
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      comment: 'GlobalEye Frontend Distribution',
    });

    // Grant CloudFront OAC read access to the bucket
    frontendBucket.addToResourcePolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('cloudfront.amazonaws.com')],
        actions: ['s3:GetObject'],
        resources: [`${frontendBucket.bucketArn}/*`],
        conditions: {
          StringEquals: {
            'AWS:SourceArn': `arn:aws:cloudfront::${this.account}:distribution/${distribution.distributionId}`,
          },
        },
      })
    );

    // =========================================================
    // 6. LAMBDA FUNCTIONS
    // =========================================================
    const lambdaEnvironment = {
      ORGANIZATIONS_TABLE: organizationsTable.tableName,
      USERS_TABLE: usersTable.tableName,
      ACTIONS_TABLE: actionsTable.tableName,
      DATASOURCES_TABLE: dataSourcesTable.tableName,
      USER_POOL_ID: userPool.userPoolId,
    };

    const lambdaRole = new iam.Role(this, 'LambdaExecutionRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    // Grant DynamoDB permissions to the Lambda role
    organizationsTable.grantReadWriteData(lambdaRole);
    usersTable.grantReadWriteData(lambdaRole);
    actionsTable.grantReadWriteData(lambdaRole);
    dataSourcesTable.grantReadWriteData(lambdaRole);

    const getUserFn = new lambda.Function(this, 'GetUserFunction', {
      functionName: 'GlobalEye-getUser',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/get-user')),
      role: lambdaRole,
      environment: lambdaEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
    });

    const createOrgFn = new lambda.Function(this, 'CreateOrgFunction', {
      functionName: 'GlobalEye-createOrg',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/create-org')),
      role: lambdaRole,
      environment: lambdaEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
    });

    const getActionsFn = new lambda.Function(this, 'GetActionsFunction', {
      functionName: 'GlobalEye-getActions',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/get-actions')),
      role: lambdaRole,
      environment: lambdaEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
    });

    const updateActionFn = new lambda.Function(this, 'UpdateActionFunction', {
      functionName: 'GlobalEye-updateAction',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/update-action')),
      role: lambdaRole,
      environment: lambdaEnvironment,
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
    });

    // =========================================================
    // 7. API GATEWAY HTTP API
    // =========================================================
    const httpApi = new apigatewayv2.HttpApi(this, 'GlobalEyeApi', {
      apiName: 'GlobalEye-API',
      description: 'GlobalEye HTTP API',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [
          apigatewayv2.CorsHttpMethod.GET,
          apigatewayv2.CorsHttpMethod.POST,
          apigatewayv2.CorsHttpMethod.PUT,
          apigatewayv2.CorsHttpMethod.DELETE,
          apigatewayv2.CorsHttpMethod.OPTIONS,
        ],
        allowHeaders: ['Content-Type', 'Authorization', 'X-Amz-Date', 'X-Api-Key'],
        maxAge: cdk.Duration.days(1),
      },
    });

    // Cognito JWT Authorizer
    const cognitoAuthorizer = new apigatewayv2Authorizers.HttpJwtAuthorizer(
      'CognitoAuthorizer',
      `https://cognito-idp.${this.region}.amazonaws.com/${userPool.userPoolId}`,
      {
        jwtAudience: [userPoolClient.userPoolClientId],
        authorizerName: 'CognitoJWT',
      }
    );

    // Lambda integrations
    const getUserIntegration = new apigatewayv2Integrations.HttpLambdaIntegration(
      'GetUserIntegration',
      getUserFn
    );

    const createOrgIntegration = new apigatewayv2Integrations.HttpLambdaIntegration(
      'CreateOrgIntegration',
      createOrgFn
    );

    const getActionsIntegration = new apigatewayv2Integrations.HttpLambdaIntegration(
      'GetActionsIntegration',
      getActionsFn
    );

    const updateActionIntegration = new apigatewayv2Integrations.HttpLambdaIntegration(
      'UpdateActionIntegration',
      updateActionFn
    );

    // Routes with Cognito authorizer
    httpApi.addRoutes({
      path: '/users/{userId}',
      methods: [apigatewayv2.HttpMethod.GET],
      integration: getUserIntegration,
      authorizer: cognitoAuthorizer,
    });

    httpApi.addRoutes({
      path: '/orgs',
      methods: [apigatewayv2.HttpMethod.POST],
      integration: createOrgIntegration,
      authorizer: cognitoAuthorizer,
    });

    httpApi.addRoutes({
      path: '/actions',
      methods: [apigatewayv2.HttpMethod.GET],
      integration: getActionsIntegration,
      authorizer: cognitoAuthorizer,
    });

    httpApi.addRoutes({
      path: '/actions/{actionId}',
      methods: [apigatewayv2.HttpMethod.PUT],
      integration: updateActionIntegration,
      authorizer: cognitoAuthorizer,
    });

    // =========================================================
    // 8. CFN OUTPUTS
    // =========================================================
    new cdk.CfnOutput(this, 'UserPoolId', {
      exportName: 'GlobalEye-UserPoolId',
      value: userPool.userPoolId,
      description: 'Cognito User Pool ID',
    });

    new cdk.CfnOutput(this, 'UserPoolClientId', {
      exportName: 'GlobalEye-UserPoolClientId',
      value: userPoolClient.userPoolClientId,
      description: 'Cognito User Pool Client ID',
    });

    new cdk.CfnOutput(this, 'CloudFrontUrl', {
      exportName: 'GlobalEye-CloudFrontUrl',
      value: `https://${distribution.distributionDomainName}`,
      description: 'CloudFront Distribution URL',
    });

    new cdk.CfnOutput(this, 'ApiUrl', {
      exportName: 'GlobalEye-ApiUrl',
      value: httpApi.apiEndpoint,
      description: 'API Gateway HTTP API Endpoint',
    });
  }
}
