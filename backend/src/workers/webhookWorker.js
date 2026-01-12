const Queue = require('bull');
const axios = require('axios');
const crypto = require('crypto');
const { Pool } = require('pg');

const webhookQueue = new Queue('webhook-delivery', {
  redis: {
    host: 'redis',
    port: 6379,
  },
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

console.log('📡 Webhook worker started');

webhookQueue.process(async (job) => {
  const { event, payload } = job.data;

  console.log(`📤 Sending webhook: ${event}`);

  // 1️⃣ Get merchant
  const { rows } = await pool.query(
    `SELECT id, webhook_url, webhook_secret
     FROM merchants
     LIMIT 1`
  );

  if (rows.length === 0) {
    console.log('⚠️ No merchant found');
    return;
  }

  const merchant = rows[0];

  // 2️⃣ Create signature
  // 2️⃣ Create payload string ONCE
const payloadString = JSON.stringify(payload);

// 3️⃣ Create signature using SAME string
const signature = crypto
  .createHmac('sha256', merchant.webhook_secret)
  .update(payloadString)
  .digest('hex');

  try {
    // 3️⃣ Send webhook
 const response = await axios.post(
  merchant.webhook_url,
  payload,
  {
    headers: {
      'X-Signature': signature,
      'Content-Type': 'application/json',
    },
  }
);


    // 4️⃣ Log success
    await pool.query(
      `INSERT INTO webhook_logs
       (merchant_id, event, payload, status, attempts, last_attempt_at, response_code)
       VALUES ($1, $2, $3, 'success', 1, NOW(), $4)`,
      [merchant.id, event, payload, response.status]
    );

    console.log(`✅ Webhook delivered: ${event}`);

  } catch (err) {
    // 5️⃣ Log failure
    await pool.query(
      `INSERT INTO webhook_logs
       (merchant_id, event, payload, status, attempts, last_attempt_at)
       VALUES ($1, $2, $3, 'failed', 1, NOW())`,
      [merchant.id, event, payload]
    );

    console.log(`❌ Webhook failed: ${event}`);
  }
});
