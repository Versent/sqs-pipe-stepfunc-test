#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { SqsPipeStepFunctionStack } from '../lib/sqs-pipe-stepfunction-stack';

const app = new cdk.App();
new SqsPipeStepFunctionStack(app, 'SqsPipeStepFunctionStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
});