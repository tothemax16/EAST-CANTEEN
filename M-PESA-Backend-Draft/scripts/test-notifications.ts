import africastalking from 'africastalking';
import dotenv from 'dotenv';

dotenv.config();

const at = africastalking({
  apiKey: process.env.AT_API_KEY || 'YOUR_AT_API_KEY_PLACEHOLDER',
  username: process.env.AT_USERNAME || 'sandbox'
});

const sms = at.SMS;

async function sendTestSMS() {
  console.log('Testing Africa\'s Talking SMS...');
  try {
    const response = await sms.send({
      to: ['+254712345678'], // Replace with a real test number if available
      message: 'Hello from East Canteen! This is a test USSD/SMS notification.'
    });
    console.log('Success:', response);
  } catch (error) {
    console.error('Error:', error);
    console.log('\nNote: This will fail with placeholders. Update .env with real credentials to test.');
  }
}

sendTestSMS();
