import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';

const QUEUE_URL = process.env.QUEUE_URL;

if (!QUEUE_URL) {
  console.error('Please set QUEUE_URL environment variable');
  console.error('You can get this from the CDK output after deployment');
  process.exit(1);
}

const client = new SQSClient({});

async function sendTestMessage() {
  const testMessage = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    data: {
      event: 'test-event',
      source: 'test-script',
      message: 'This is a test message from SQS to Step Functions via EventBridge Pipe'
    }
  };

  const command = new SendMessageCommand({
    QueueUrl: QUEUE_URL,
    MessageBody: JSON.stringify(testMessage),
    MessageAttributes: {
      Source: {
        DataType: 'String',
        StringValue: 'test-script'
      },
      Type: {
        DataType: 'String',
        StringValue: 'test-message'
      }
    }
  });

  try {
    const response = await client.send(command);
    console.log('Message sent successfully!');
    console.log('MessageId:', response.MessageId);
    console.log('Message Body:', JSON.stringify(testMessage, null, 2));
  } catch (error) {
    console.error('Error sending message:', error);
  }
}

sendTestMessage();