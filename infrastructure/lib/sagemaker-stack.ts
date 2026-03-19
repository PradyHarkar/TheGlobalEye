/**
 * SageMaker Training & Endpoint Stack
 *
 * Deploys:
 *  - IAM execution role for SageMaker (S3 + CloudWatch + ECR access)
 *  - SSM Parameters to store training job config (trigger training via AWS CLI/console)
 *  - SageMaker Model + Endpoint Config + Endpoint (once model artifact exists in S3)
 *
 * Training flow (manual trigger after data is annotated):
 *   aws sagemaker create-training-job --cli-input-json file://infrastructure/sagemaker/training-job.json
 *
 * Once training completes, set SAGEMAKER_MODEL_ARTIFACT_URI in SSM then run:
 *   cdk deploy GlobalEyeSageMakerStack
 * to create the endpoint automatically.
 */
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import * as sagemaker from 'aws-cdk-lib/aws-sagemaker';
import * as s3 from 'aws-cdk-lib/aws-s3';

export interface SageMakerStackProps extends cdk.StackProps {
  trainingBucketName: string;
  /** Set to true only after a trained model artifact exists at modelArtifactS3Uri */
  deployEndpoint?: boolean;
  /** S3 URI of trained model.tar.gz — required when deployEndpoint=true */
  modelArtifactS3Uri?: string;
}

export class SageMakerStack extends cdk.Stack {
  public readonly executionRoleArn: string;

  constructor(scope: Construct, id: string, props: SageMakerStackProps) {
    super(scope, id, props);

    const { trainingBucketName, deployEndpoint = false, modelArtifactS3Uri } = props;

    // =========================================================
    // 1. SAGEMAKER EXECUTION ROLE
    // =========================================================
    const sageMakerRole = new iam.Role(this, 'SageMakerExecutionRole', {
      roleName: 'GlobalEye-SageMaker-ExecutionRole',
      assumedBy: new iam.ServicePrincipal('sagemaker.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSageMakerFullAccess'),
      ],
    });

    // Grant S3 access to training bucket
    const trainingBucket = s3.Bucket.fromBucketName(this, 'TrainingBucketRef', trainingBucketName);
    trainingBucket.grantReadWrite(sageMakerRole);

    // Allow SageMaker to pull from ECR (for YOLOv8 PyTorch container)
    sageMakerRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          'ecr:GetAuthorizationToken',
          'ecr:BatchCheckLayerAvailability',
          'ecr:GetDownloadUrlForLayer',
          'ecr:BatchGetImage',
        ],
        resources: ['*'],
      })
    );

    // CloudWatch logs for training
    sageMakerRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          'logs:CreateLogGroup',
          'logs:CreateLogStream',
          'logs:PutLogEvents',
          'logs:DescribeLogStreams',
        ],
        resources: [`arn:aws:logs:${this.region}:${this.account}:log-group:/aws/sagemaker/*`],
      })
    );

    this.executionRoleArn = sageMakerRole.roleArn;

    // =========================================================
    // 2. SSM PARAMETERS (training config reference)
    // =========================================================
    new ssm.StringParameter(this, 'SageMakerRoleArn', {
      parameterName: '/global-eye/sagemaker/execution-role-arn',
      stringValue: sageMakerRole.roleArn,
      description: 'SageMaker execution role ARN for GlobalEye training jobs',
    });

    new ssm.StringParameter(this, 'TrainingBucketParam', {
      parameterName: '/global-eye/sagemaker/training-bucket',
      stringValue: trainingBucketName,
      description: 'S3 bucket for training data and model artifacts',
    });

    new ssm.StringParameter(this, 'EndpointName', {
      parameterName: '/global-eye/sagemaker/endpoint-name',
      stringValue: 'global-eye-leak-detector',
      description: 'SageMaker endpoint name used by invoke-sagemaker-model Lambda',
    });

    // =========================================================
    // 3. SAGEMAKER ENDPOINT (conditional — only when model exists)
    // =========================================================
    if (deployEndpoint && modelArtifactS3Uri) {
      // YOLOv8 PyTorch inference container (ap-southeast-2)
      // Official AWS Deep Learning Container for PyTorch inference
      const pytorchInferenceImage =
        `763104351884.dkr.ecr.${this.region}.amazonaws.com/pytorch-inference:2.0.1-cpu-py310-ubuntu20.04-sagemaker`;

      const model = new sagemaker.CfnModel(this, 'GlobalEyeModel', {
        modelName: 'global-eye-leak-detector-model',
        executionRoleArn: sageMakerRole.roleArn,
        primaryContainer: {
          image: pytorchInferenceImage,
          modelDataUrl: modelArtifactS3Uri,
          environment: {
            SAGEMAKER_PROGRAM: 'inference.py',
            SAGEMAKER_SUBMIT_DIRECTORY: '/opt/ml/code',
            MODEL_SERVER_WORKERS: '1',
          },
        },
      });

      const endpointConfig = new sagemaker.CfnEndpointConfig(this, 'GlobalEyeEndpointConfig', {
        endpointConfigName: 'global-eye-leak-detector-config',
        productionVariants: [
          {
            variantName: 'AllTraffic',
            modelName: model.modelName!,
            instanceType: 'ml.t2.medium',  // Cost-effective for MVP inference
            initialInstanceCount: 1,
            initialVariantWeight: 1,
          },
        ],
      });
      endpointConfig.addDependency(model);

      const endpoint = new sagemaker.CfnEndpoint(this, 'GlobalEyeEndpoint', {
        endpointName: 'global-eye-leak-detector',
        endpointConfigName: endpointConfig.endpointConfigName!,
      });
      endpoint.addDependency(endpointConfig);

      new cdk.CfnOutput(this, 'EndpointNameOutput', {
        value: 'global-eye-leak-detector',
        description: 'SageMaker endpoint name — set SAGEMAKER_ENABLED=true in Lambda env once live',
      });
    }

    // =========================================================
    // 4. OUTPUTS
    // =========================================================
    new cdk.CfnOutput(this, 'SageMakerRoleArnOutput', {
      exportName: 'GlobalEye-SageMakerRoleArn',
      value: sageMakerRole.roleArn,
      description: 'Use this ARN in training job JSON (--role-arn)',
    });

    new cdk.CfnOutput(this, 'TrainingDataPath', {
      value: `s3://${trainingBucketName}/training/`,
      description: 'S3 path for annotated training data (YOLO format)',
    });

    new cdk.CfnOutput(this, 'ModelOutputPath', {
      value: `s3://${trainingBucketName}/models/production/`,
      description: 'S3 path where trained model artifacts will be saved',
    });
  }
}
