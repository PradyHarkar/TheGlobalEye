#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { GlobalEyeStack } from '../lib/global-eye-stack';
import { SageMakerStack } from '../lib/sagemaker-stack';

const app = new cdk.App();

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION || 'ap-southeast-2',
};

const mainStack = new GlobalEyeStack(app, 'GlobalEyeStack', {
  env,
  description: 'GlobalEye Company - Main Infrastructure Stack',
});

// SageMaker stack — deploy endpoint only after model artifact exists in S3
// To activate: set deployEndpoint=true and modelArtifactS3Uri to your trained model path
new SageMakerStack(app, 'GlobalEyeSageMakerStack', {
  env,
  description: 'GlobalEye - SageMaker Training Role & Endpoint',
  trainingBucketName: `global-eye-training-${env.account}`,
  deployEndpoint: false,
  // modelArtifactS3Uri: `s3://global-eye-training-${env.account}/models/production/model.tar.gz`,
});

app.synth();
