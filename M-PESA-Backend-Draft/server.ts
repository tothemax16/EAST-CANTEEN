import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import africastalking from 'africastalking';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Africa's Talking Initialization
const at = africastalking({
  apiKey: process.env.AT_API_KEY || 'YOUR_AT_API_KEY_PLACEHOLDER',
  username: process.env.AT_USERNAME || 'sandbox'
});
const sms = at.SMS;

// M-PESA Daraja Configuration
const consumerKey = process.env.MPESA_CONSUMER_KEY || 'YOUR_CONSUMER_KEY_PLACEHOLDER';
const consumerSecret = process.env.MPESA_CONSUMER_SECRET || 'YOUR_CONSUMER_SECRET_PLACEHOLDER';
const shortcode = process.env.MPESA_SHORTCODE || '174379'; // Test shortcode
const passkey = process.env.MPESA_PASSKEY || 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919';
const callbackURL = process.env.APP_URL + '/api/callback';

// Transaction state (in-memory for demo)
const transactions = new Map<string, { status: string; amount: number; phone: string }>();

// M-PESA OAuth Token
async function getMpesaToken() {
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  try {
    const response = await axios.get(
      'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      { headers: { Authorization: `Basic ${auth}` } }
    );
    return response.data.access_token;
  } catch (error) {
    console.error('M-PESA Auth Error:', error);
    return null;
  }
}

// Initiate STK Push
app.post('/api/stkpush', async (req, res) => {
  const { phone, amount, transactionId } = req.body;
  const token = await getMpesaToken();

  if (!token) {
    return res.status(500).json({ error: 'Failed to authenticate with M-PESA' });
  }

  const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

  try {
    const response = await axios.post(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: callbackURL,
        AccountReference: 'EastCanteen',
        TransactionDesc: 'Payment for East Canteen order'
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    transactions.set(transactionId, { status: 'PENDING', amount, phone });
    res.json(response.data);
  } catch (error: any) {
    console.error('STK Push Error:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to initiate STK push' });
  }
});

// M-PESA Callback
app.post('/api/callback', async (req, res) => {
  const callbackData = req.body.Body.stkCallback;
  console.log('Received M-PESA Callback:', JSON.stringify(callbackData, null, 2));

  const resultCode = callbackData.ResultCode;
  const merchantRequestID = callbackData.MerchantRequestID;

  if (resultCode === 0) {
    // Payment Successful
    const amount = callbackData.CallbackMetadata.Item.find((i: any) => i.Name === 'Amount').Value;
    const phone = callbackData.CallbackMetadata.Item.find((i: any) => i.Name === 'PhoneNumber').Value;
    
    console.log(`Payment of ${amount} confirmed for ${phone}. Sending notification...`);

    // Find local transaction (mapping MerchantRequestID if stored, or just use the phone)
    // For this demo, we'll just send the message to the phone in the callback
    
    try {
      const response = await sms.send({
        to: [`+${phone}`],
        message: `East Canteen: Thank you! Your payment of KSh ${amount} has been received. Your order is being prepared.`,
        from: process.env.AT_SENDER_ID || undefined
      });
      console.log('Africa\'s Talking Response:', response);
    } catch (error) {
      console.error('USSD/SMS Notification Error:', error);
    }
  }

  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
});

// Status Polling
app.get('/api/status/:id', (req, res) => {
  const transaction = transactions.get(req.params.id);
  if (!transaction) return res.status(404).json({ error: 'Transaction not found' });
  res.json(transaction);
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
