import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as sfn from 'aws-cdk-lib/aws-stepfunctions';
import * as sfnTasks from 'aws-cdk-lib/aws-stepfunctions-tasks';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as pipes from '@aws-cdk/aws-pipes-alpha';
import * as pipesources from '@aws-cdk/aws-pipes-sources-alpha';
import * as pipetargets from '@aws-cdk/aws-pipes-targets-alpha';

export class SqsPipeStepFunctionStack extends cdk.Stack {
  public readonly queueUrl: string;
  public readonly stateMachineArn: string;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const queue = new sqs.Queue(this, 'SourceQueue', {
      queueName: 'test-sqs-pipe-source-queue',
      visibilityTimeout: cdk.Duration.seconds(300),
      retentionPeriod: cdk.Duration.days(1),
    });

    this.queueUrl = queue.queueUrl;

    const successTask = new sfnTasks.CallAwsService(this, 'LogSuccess', {
      service: 'cloudwatchlogs',
      action: 'putLogEvents',
      parameters: {
        LogGroupName: '/aws/stepfunctions/sqs-pipe-test',
        LogStreamName: sfn.JsonPath.stringAt('$$.Execution.Name'),
        LogEvents: [
          {
            Message: sfn.JsonPath.stringAt('$.body'),
            Timestamp: sfn.JsonPath.stringAt('$$.Execution.StartTime')
          }
        ]
      },
      iamResources: ['*'],
      resultPath: sfn.JsonPath.DISCARD,
    });

    const definition = sfn.Chain.start(
      new sfn.Pass(this, 'ProcessMessage', {
        parameters: {
          'messageId.$': '$.messageId',
          'body.$': '$.body',
          'attributes.$': '$.attributes',
          'messageAttributes.$': '$.messageAttributes',
          'receiptHandle.$': '$.receiptHandle',
          'timestamp.$': '$$.Execution.StartTime'
        }
      })
    ).next(successTask);

    const stateMachine = new sfn.StateMachine(this, 'ProcessingStateMachine', {
      stateMachineName: 'sqs-pipe-processing-state-machine',
      definitionBody: sfn.DefinitionBody.fromChainable(definition),
      stateMachineType: sfn.StateMachineType.EXPRESS,
      tracingEnabled: true,
    });

    this.stateMachineArn = stateMachine.stateMachineArn;

    const pipeRole = new iam.Role(this, 'PipeRole', {
      assumedBy: new iam.ServicePrincipal('pipes.amazonaws.com'),
      inlinePolicies: {
        SourcePolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'sqs:ReceiveMessage',
                'sqs:DeleteMessage',
                'sqs:GetQueueAttributes'
              ],
              resources: [queue.queueArn]
            })
          ]
        }),
        TargetPolicy: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: [
                'states:StartExecution',
                'states:StartSyncExecution'
              ],
              resources: [stateMachine.stateMachineArn]
            })
          ]
        })
      }
    });

    const pipeSource = new pipesources.SqsSource(queue, {
      batchSize: 1,
      maximumBatchingWindow: cdk.Duration.seconds(0),
    });

    const pipeTarget = new pipetargets.SfnStateMachine(stateMachine, {
      invocationType: pipetargets.StateMachineInvocationType.FIRE_AND_FORGET,
    });

    const pipe = new pipes.Pipe(this, 'SqsToStepFunctionPipe', {
      pipeName: 'sqs-to-stepfunction-pipe',
      source: pipeSource,
      target: pipeTarget,
      role: pipeRole,
    });

    new cdk.CfnOutput(this, 'QueueUrl', {
      value: queue.queueUrl,
      description: 'URL of the SQS Queue'
    });

    new cdk.CfnOutput(this, 'StateMachineArn', {
      value: stateMachine.stateMachineArn,
      description: 'ARN of the Step Functions State Machine'
    });

    new cdk.CfnOutput(this, 'PipeArn', {
      value: pipe.pipeArn,
      description: 'ARN of the EventBridge Pipe'
    });
  }
}