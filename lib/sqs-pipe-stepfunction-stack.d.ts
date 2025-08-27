import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
export declare class SqsPipeStepFunctionStack extends cdk.Stack {
    readonly queueUrl: string;
    readonly stateMachineArn: string;
    constructor(scope: Construct, id: string, props?: cdk.StackProps);
}
