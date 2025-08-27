"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SqsPipeStepFunctionStack = void 0;
const cdk = require("aws-cdk-lib");
const sqs = require("aws-cdk-lib/aws-sqs");
const sfn = require("aws-cdk-lib/aws-stepfunctions");
const sfnTasks = require("aws-cdk-lib/aws-stepfunctions-tasks");
const iam = require("aws-cdk-lib/aws-iam");
const pipes = require("aws-cdk-lib/aws-pipes");
class SqsPipeStepFunctionStack extends cdk.Stack {
    constructor(scope, id, props) {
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
        const definition = sfn.Chain.start(new sfn.Pass(this, 'ProcessMessage', {
            parameters: {
                'messageId.$': '$.messageId',
                'body.$': '$.body',
                'attributes.$': '$.attributes',
                'messageAttributes.$': '$.messageAttributes',
                'receiptHandle.$': '$.receiptHandle',
                'timestamp.$': '$$.Execution.StartTime'
            }
        })).next(successTask);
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
        const pipe = new pipes.CfnPipe(this, 'SqsToStepFunctionPipe', {
            name: 'sqs-to-stepfunction-pipe',
            roleArn: pipeRole.roleArn,
            source: queue.queueArn,
            sourceParameters: {
                sqsQueueParameters: {
                    batchSize: 1,
                    maximumBatchingWindowInSeconds: 0,
                },
            },
            target: stateMachine.stateMachineArn,
            targetParameters: {
                stepFunctionStateMachineParameters: {
                    invocationType: 'FIRE_AND_FORGET',
                },
            },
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
            value: pipe.attrArn,
            description: 'ARN of the EventBridge Pipe'
        });
    }
}
exports.SqsPipeStepFunctionStack = SqsPipeStepFunctionStack;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic3FzLXBpcGUtc3RlcGZ1bmN0aW9uLXN0YWNrLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsic3FzLXBpcGUtc3RlcGZ1bmN0aW9uLXN0YWNrLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7OztBQUFBLG1DQUFtQztBQUVuQywyQ0FBMkM7QUFDM0MscURBQXFEO0FBQ3JELGdFQUFnRTtBQUNoRSwyQ0FBMkM7QUFDM0MsK0NBQStDO0FBRS9DLE1BQWEsd0JBQXlCLFNBQVEsR0FBRyxDQUFDLEtBQUs7SUFJckQsWUFBWSxLQUFnQixFQUFFLEVBQVUsRUFBRSxLQUFzQjtRQUM5RCxLQUFLLENBQUMsS0FBSyxFQUFFLEVBQUUsRUFBRSxLQUFLLENBQUMsQ0FBQztRQUV4QixNQUFNLEtBQUssR0FBRyxJQUFJLEdBQUcsQ0FBQyxLQUFLLENBQUMsSUFBSSxFQUFFLGFBQWEsRUFBRTtZQUMvQyxTQUFTLEVBQUUsNEJBQTRCO1lBQ3ZDLGlCQUFpQixFQUFFLEdBQUcsQ0FBQyxRQUFRLENBQUMsT0FBTyxDQUFDLEdBQUcsQ0FBQztZQUM1QyxlQUFlLEVBQUUsR0FBRyxDQUFDLFFBQVEsQ0FBQyxJQUFJLENBQUMsQ0FBQyxDQUFDO1NBQ3RDLENBQUMsQ0FBQztRQUVILElBQUksQ0FBQyxRQUFRLEdBQUcsS0FBSyxDQUFDLFFBQVEsQ0FBQztRQUUvQixNQUFNLFdBQVcsR0FBRyxJQUFJLFFBQVEsQ0FBQyxjQUFjLENBQUMsSUFBSSxFQUFFLFlBQVksRUFBRTtZQUNsRSxPQUFPLEVBQUUsZ0JBQWdCO1lBQ3pCLE1BQU0sRUFBRSxjQUFjO1lBQ3RCLFVBQVUsRUFBRTtnQkFDVixZQUFZLEVBQUUsa0NBQWtDO2dCQUNoRCxhQUFhLEVBQUUsR0FBRyxDQUFDLFFBQVEsQ0FBQyxRQUFRLENBQUMsbUJBQW1CLENBQUM7Z0JBQ3pELFNBQVMsRUFBRTtvQkFDVDt3QkFDRSxPQUFPLEVBQUUsR0FBRyxDQUFDLFFBQVEsQ0FBQyxRQUFRLENBQUMsUUFBUSxDQUFDO3dCQUN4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U0FBUyxDQUFDLElBQUksRUFBRSxVQUFVLEVBQUU7WUFDbEMsS0FBSyxFQUFFLEtBQUssQ0FBQyxRQUFRO1lBQ3JCLFdBQVcsRUFBRSxzQkFBc0I7U0FDcEMsQ0FBQyxDQUFDO1FBRUgsSUFBSSxHQUFHLENBQUMsU0FBUyxDQUFDLElBQUksRUFBRSxpQkFBaUIsRUFBRTtZQUN6QyxLQUFLLEVBQUUsWUFBWSxDQUFDLGVBQWU7WUFDbkMsV0FBVyxFQUFFLHlDQUF5QztTQUN2RCxDQUFDLENBQUM7UUFFSCxJQUFJLEdBQUcsQ0FBQyxTQUFTLENBQUMsSUFBSSxFQUFFLFNBQVMsRUFBRTtZQUNqQyxLQUFLLEVBQUUsSUFBSSxDQUFDLE9BQU87WUFDbkIsV0FBVyxFQUFFLDZCQUE2QjtTQUMzQyxDQUFDLENBQUM7SUFDTCxDQUFDO0NBQ0Y7QUF0SEQsNERBc0hDIiwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0ICogYXMgY2RrIGZyb20gJ2F3cy1jZGstbGliJztcbmltcG9ydCB7IENvbnN0cnVjdCB9IGZyb20gJ2NvbnN0cnVjdHMnO1xuaW1wb3J0ICogYXMgc3FzIGZyb20gJ2F3cy1jZGstbGliL2F3cy1zcXMnO1xuaW1wb3J0ICogYXMgc2ZuIGZyb20gJ2F3cy1jZGstbGliL2F3cy1zdGVwZnVuY3Rpb25zJztcbmltcG9ydCAqIGFzIHNmblRhc2tzIGZyb20gJ2F3cy1jZGstbGliL2F3cy1zdGVwZnVuY3Rpb25zLXRhc2tzJztcbmltcG9ydCAqIGFzIGlhbSBmcm9tICdhd3MtY2RrLWxpYi9hd3MtaWFtJztcbmltcG9ydCAqIGFzIHBpcGVzIGZyb20gJ2F3cy1jZGstbGliL2F3cy1waXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBTcXNQaXBlU3RlcEZ1bmN0aW9uU3RhY2sgZXh0ZW5kcyBjZGsuU3RhY2sge1xuICBwdWJsaWMgcmVhZG9ubHkgcXVldWVVcmw6IHN0cmluZztcbiAgcHVibGljIHJlYWRvbmx5IHN0YXRlTWFjaGluZUFybjogc3RyaW5nO1xuXG4gIGNvbnN0cnVjdG9yKHNjb3BlOiBDb25zdHJ1Y3QsIGlkOiBzdHJpbmcsIHByb3BzPzogY2RrLlN0YWNrUHJvcHMpIHtcbiAgICBzdXBlcihzY29wZSwgaWQsIHByb3BzKTtcblxuICAgIGNvbnN0IHF1ZXVlID0gbmV3IHNxcy5RdWV1ZSh0aGlzLCAnU291cmNlUXVldWUnLCB7XG4gICAgICBxdWV1ZU5hbWU6ICd0ZXN0LXNxcy1waXBlLXNvdXJjZS1xdWV1ZScsXG4gICAgICB2aXNpYmlsaXR5VGltZW91dDogY2RrLkR1cmF0aW9uLnNlY29uZHMoMzAwKSxcbiAgICAgIHJldGVudGlvblBlcmlvZDogY2RrLkR1cmF0aW9uLmRheXMoMSksXG4gICAgfSk7XG5cbiAgICB0aGlzLnF1ZXVlVXJsID0gcXVldWUucXVldWVVcmw7XG5cbiAgICBjb25zdCBzdWNjZXNzVGFzayA9IG5ldyBzZm5UYXNrcy5DYWxsQXdzU2VydmljZSh0aGlzLCAnTG9nU3VjY2VzcycsIHtcbiAgICAgIHNlcnZpY2U6ICdjbG91ZHdhdGNobG9ncycsXG4gICAgICBhY3Rpb246ICdwdXRMb2dFdmVudHMnLFxuICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICBMb2dHcm91cE5hbWU6ICcvYXdzL3N0ZXBmdW5jdGlvbnMvc3FzLXBpcGUtdGVzdCcsXG4gICAgICAgIExvZ1N0cmVhbU5hbWU6IHNmbi5Kc29uUGF0aC5zdHJpbmdBdCgnJCQuRXhlY3V0aW9uLk5hbWUnKSxcbiAgICAgICAgTG9nRXZlbnRzOiBbXG4gICAgICAgICAge1xuICAgICAgICAgICAgTWVzc2FnZTogc2ZuLkpzb25QYXRoLnN0cmluZ0F0KCckLmJvZHknKSxcbiAgICAgICAgICAgIFRpbWVzdGFtcDogc2ZuLkpzb25QYXRoLnN0cmluZ0F0KCckJC5FeGVjdXRpb24uU3RhcnRUaW1lJylcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICBpYW1SZXNvdXJjZXM6IFsnKiddLFxuICAgICAgcmVzdWx0UGF0aDogc2ZuLkpzb25QYXRoLkRJU0NBUkQsXG4gICAgfSk7XG5cbiAgICBjb25zdCBkZWZpbml0aW9uID0gc2ZuLkNoYWluLnN0YXJ0KFxuICAgICAgbmV3IHNmbi5QYXNzKHRoaXMsICdQcm9jZXNzTWVzc2FnZScsIHtcbiAgICAgICAgcGFyYW1ldGVyczoge1xuICAgICAgICAgICdtZXNzYWdlSWQuJCc6ICckLm1lc3NhZ2VJZCcsXG4gICAgICAgICAgJ2JvZHkuJCc6ICckLmJvZHknLFxuICAgICAgICAgICdhdHRyaWJ1dGVzLiQnOiAnJC5hdHRyaWJ1dGVzJyxcbiAgICAgICAgICAnbWVzc2FnZUF0dHJpYnV0ZXMuJCc6ICckLm1lc3NhZ2VBdHRyaWJ1dGVzJyxcbiAgICAgICAgICAncmVjZWlwdEhhbmRsZS4kJzogJyQucmVjZWlwdEhhbmRsZScsXG4gICAgICAgICAgJ3RpbWVzdGFtcC4kJzogJyQkLkV4ZWN1dGlvbi5TdGFydFRpbWUnXG4gICAgICAgIH1cbiAgICAgIH0pXG4gICAgKS5uZXh0KHN1Y2Nlc3NUYXNrKTtcblxuICAgIGNvbnN0IHN0YXRlTWFjaGluZSA9IG5ldyBzZm4uU3RhdGVNYWNoaW5lKHRoaXMsICdQcm9jZXNzaW5nU3RhdGVNYWNoaW5lJywge1xuICAgICAgc3RhdGVNYWNoaW5lTmFtZTogJ3Nxcy1waXBlLXByb2Nlc3Npbmctc3RhdGUtbWFjaGluZScsXG4gICAgICBkZWZpbml0aW9uQm9keTogc2ZuLkRlZmluaXRpb25Cb2R5LmZyb21DaGFpbmFibGUoZGVmaW5pdGlvbiksXG4gICAgICBzdGF0ZU1hY2hpbmVUeXBlOiBzZm4uU3RhdGVNYWNoaW5lVHlwZS5FWFBSRVNTLFxuICAgICAgdHJhY2luZ0VuYWJsZWQ6IHRydWUsXG4gICAgfSk7XG5cbiAgICB0aGlzLnN0YXRlTWFjaGluZUFybiA9IHN0YXRlTWFjaGluZS5zdGF0ZU1hY2hpbmVBcm47XG5cbiAgICBjb25zdCBwaXBlUm9sZSA9IG5ldyBpYW0uUm9sZSh0aGlzLCAnUGlwZVJvbGUnLCB7XG4gICAgICBhc3N1bWVkQnk6IG5ldyBpYW0uU2VydmljZVByaW5jaXBhbCgncGlwZXMuYW1hem9uYXdzLmNvbScpLFxuICAgICAgaW5saW5lUG9saWNpZXM6IHtcbiAgICAgICAgU291cmNlUG9saWN5OiBuZXcgaWFtLlBvbGljeURvY3VtZW50KHtcbiAgICAgICAgICBzdGF0ZW1lbnRzOiBbXG4gICAgICAgICAgICBuZXcgaWFtLlBvbGljeVN0YXRlbWVudCh7XG4gICAgICAgICAgICAgIGVmZmVjdDogaWFtLkVmZmVjdC5BTExPVyxcbiAgICAgICAgICAgICAgYWN0aW9uczogW1xuICAgICAgICAgICAgICAgICdzcXM6UmVjZWl2ZU1lc3NhZ2UnLFxuICAgICAgICAgICAgICAgICdzcXM6RGVsZXRlTWVzc2FnZScsXG4gICAgICAgICAgICAgICAgJ3NxczpHZXRRdWV1ZUF0dHJpYnV0ZXMnXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICAgIHJlc291cmNlczogW3F1ZXVlLnF1ZXVlQXJuXVxuICAgICAgICAgICAgfSlcbiAgICAgICAgICBdXG4gICAgICAgIH0pLFxuICAgICAgICBUYXJnZXRQb2xpY3k6IG5ldyBpYW0uUG9saWN5RG9jdW1lbnQoe1xuICAgICAgICAgIHN0YXRlbWVudHM6IFtcbiAgICAgICAgICAgIG5ldyBpYW0uUG9saWN5U3RhdGVtZW50KHtcbiAgICAgICAgICAgICAgZWZmZWN0OiBpYW0uRWZmZWN0LkFMTE9XLFxuICAgICAgICAgICAgICBhY3Rpb25zOiBbXG4gICAgICAgICAgICAgICAgJ3N0YXRlczpTdGFydEV4ZWN1dGlvbicsXG4gICAgICAgICAgICAgICAgJ3N0YXRlczpTdGFydFN5bmNFeGVjdXRpb24nXG4gICAgICAgICAgICAgIF0sXG4gICAgICAgICAgICAgIHJlc291cmNlczogW3N0YXRlTWFjaGluZS5zdGF0ZU1hY2hpbmVBcm5dXG4gICAgICAgICAgICB9KVxuICAgICAgICAgIF1cbiAgICAgICAgfSlcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IHBpcGUgPSBuZXcgcGlwZXMuQ2ZuUGlwZSh0aGlzLCAnU3FzVG9TdGVwRnVuY3Rpb25QaXBlJywge1xuICAgICAgbmFtZTogJ3Nxcy10by1zdGVwZnVuY3Rpb24tcGlwZScsXG4gICAgICByb2xlQXJuOiBwaXBlUm9sZS5yb2xlQXJuLFxuICAgICAgc291cmNlOiBxdWV1ZS5xdWV1ZUFybixcbiAgICAgIHNvdXJjZVBhcmFtZXRlcnM6IHtcbiAgICAgICAgc3FzUXVldWVQYXJhbWV0ZXJzOiB7XG4gICAgICAgICAgYmF0Y2hTaXplOiAxLFxuICAgICAgICAgIG1heGltdW1CYXRjaGluZ1dpbmRvd0luU2Vjb25kczogMCxcbiAgICAgICAgfSxcbiAgICAgIH0sXG4gICAgICB0YXJnZXQ6IHN0YXRlTWFjaGluZS5zdGF0ZU1hY2hpbmVBcm4sXG4gICAgICB0YXJnZXRQYXJhbWV0ZXJzOiB7XG4gICAgICAgIHN0ZXBGdW5jdGlvblN0YXRlTWFjaGluZVBhcmFtZXRlcnM6IHtcbiAgICAgICAgICBpbnZvY2F0aW9uVHlwZTogJ0ZJUkVfQU5EX0ZPUkdFVCcsXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgbmV3IGNkay5DZm5PdXRwdXQodGhpcywgJ1F1ZXVlVXJsJywge1xuICAgICAgdmFsdWU6IHF1ZXVlLnF1ZXVlVXJsLFxuICAgICAgZGVzY3JpcHRpb246ICdVUkwgb2YgdGhlIFNRUyBRdWV1ZSdcbiAgICB9KTtcblxuICAgIG5ldyBjZGsuQ2ZuT3V0cHV0KHRoaXMsICdTdGF0ZU1hY2hpbmVBcm4nLCB7XG4gICAgICB2YWx1ZTogc3RhdGVNYWNoaW5lLnN0YXRlTWFjaGluZUFybixcbiAgICAgIGRlc2NyaXB0aW9uOiAnQVJOIG9mIHRoZSBTdGVwIEZ1bmN0aW9ucyBTdGF0ZSBNYWNoaW5lJ1xuICAgIH0pO1xuXG4gICAgbmV3IGNkay5DZm5PdXRwdXQodGhpcywgJ1BpcGVBcm4nLCB7XG4gICAgICB2YWx1ZTogcGlwZS5hdHRyQXJuLFxuICAgICAgZGVzY3JpcHRpb246ICdBUk4gb2YgdGhlIEV2ZW50QnJpZGdlIFBpcGUnXG4gICAgfSk7XG4gIH1cbn0iXX0=