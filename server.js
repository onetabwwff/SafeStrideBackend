require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const crypto = require('crypto');
const twilio = require('twilio');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// AES encryption key (must match frontend)
const AES_KEY = process.env.AES_KEY || '12345678901234567890123456789012';

// Twilio client
const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);

// Encrypted contacts stored in .env (array of AES-encrypted numbers)
const encryptedContacts = process.env.ENCRYPTED_CONTACTS ? JSON.parse(process.env.ENCRYPTED_CONTACTS) : [];

// AES decryption function
function decrypt(text) {
  const decipher = crypto.createDecipheriv(
    'aes-256-cbc',
    Buffer.from(AES_KEY),
    Buffer.alloc(16, 0) // initialization vector
  );
  let decrypted = decipher.update(text, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// SOS endpoint
app.post('/api/sos', async (req, res) => {
  try {
    const { encryptedMessage } = req.body;
    const message = decrypt(encryptedMessage);

    // send SMS to each contact
    for (let encryptedNum of encryptedContacts) {
      const num = decrypt(encryptedNum);
      await client.messages.create({
        from: process.env.TWILIO_PHONE,
        to: num,
        body: message,
      });
    }

    res.json({ status: 'SOS sent' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: 'Failed to send SOS' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`SafeStride backend running on port ${PORT}`));
