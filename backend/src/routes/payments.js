const express = require('express');
const { Pool } = require('pg');
const authenticateMerchant = require('../middleware/auth');
const paymentQueue = require('../queues/paymentQueue');

const router = express.Router();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Generate payment ID
function generatePaymentId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let id = 'pay_';
  for (let i = 0; i < 16; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

router.post('/payments', authenticateMerchant, async (req, res) => {
  const idempotencyKey = req.header('Idempotency-Key');
  const { order_id, method, vpa } = req.body;

  if (!order_id || !method) {
    return res.status(400).json({
      error: {
        code: 'BAD_REQUEST_ERROR',
        description: 'Missing required fields',
      },
    });
  }

  try {
    // ✅ STEP 1: Check idempotency FIRST
    if (idempotencyKey) {
      const existing = await pool.query(
        `SELECT response, expires_at
         FROM idempotency_keys
         WHERE key = $1 AND merchant_id = $2`,
        [idempotencyKey, req.merchant.id]
      );

      if (existing.rows.length > 0) {
        const record = existing.rows[0];

        if (new Date(record.expires_at) > new Date()) {
          return res.status(201).json(record.response);
        } else {
          await pool.query(
            `DELETE FROM idempotency_keys WHERE key = $1 AND merchant_id = $2`,
            [idempotencyKey, req.merchant.id]
          );
        }
      }
    }

    // ✅ STEP 2: Create payment
    const paymentId = generatePaymentId();

    const result = await pool.query(
      `INSERT INTO payments
       (id, order_id, merchant_id, amount, method, vpa, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')
       RETURNING *`,
      [
        paymentId,
        order_id,
        req.merchant.id,
        50000,
        method,
        vpa || null,
      ]
    );

    const payment = result.rows[0];

    const responsePayload = {
      id: payment.id,
      order_id: payment.order_id,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.method,
      vpa: payment.vpa,
      status: payment.status,
      created_at: payment.created_at,
    };

    // ✅ STEP 3: Store idempotency AFTER creation
    if (idempotencyKey) {
      await pool.query(
        `INSERT INTO idempotency_keys
         (key, merchant_id, response, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '24 hours')`,
        [idempotencyKey, req.merchant.id, responsePayload]
      );
    }
await paymentQueue.add({
  paymentId: payment.id,
});

    return res.status(201).json(responsePayload);

  } catch (err) {
    console.error('Create payment error:', err);
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        description: 'Unable to create payment',
      },
    });
  }
});

module.exports = router;
