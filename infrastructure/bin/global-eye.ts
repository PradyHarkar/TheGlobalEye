#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { GlobalEyeStack } from '../lib/global-eye-stack';

const app = new cdk.App();

new GlobalEyeStack(app, 'GlobalEyeStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: 'GlobalEye Company - Main Infrastructure Stack',
});

app.synth();
