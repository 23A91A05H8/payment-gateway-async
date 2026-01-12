const express = require('express');
const crypto = require('crypto');
const { Pool } = require('pg');
const refundQueue = require('../queues/refundQueue');

const router = express.Router();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

router.post('/', async (req, res) => {
  try {
    const merchant = req.merchant;
    const { payment_id, amount, reason } = req.body;

    if (!payment_id || !amount) {
      return res.status(400).json({
        error: { code: 'INVALID_REQUEST', description: 'Missing fields' },
      });
    }

    // 1️⃣ Get payment
    const paymentRes = await pool.query(
      `SELECT * FROM payments WHERE id = $1 AND merchant_id = $2`,
      [payment_id, merchant.id]
    );

    if (paymentRes.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'PAYMENT_NOT_FOUND', description: 'Payment not found' },
      });
    }

    const payment = paymentRes.rows[0];

    if (payment.status !== 'success') {
      return res.status(400).json({
        error: { code: 'PAYMENT_NOT_SUCCESS', description: 'Payment not successful' },
      });
    }

    // 2️⃣ Calculate already refunded amount
    const refundSum = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM refunds WHERE payment_id = $1`,
      [payment_id]
    );

    const refundedAmount = Number(refundSum.rows[0].total);

    if (refundedAmount + amount > payment.amount) {
      return res.status(400).json({
        error: {
          code: 'AMOUNT_EXCEEDS_PAYMENT',
          description: 'Refund amount exceeds payment amount',
        },
      });
    }

    // 3️⃣ Create refund
    const refundId = `rfnd_${crypto.randomBytes(8).toString('hex')}`;

    await pool.query(
      `INSERT INTO refunds
       (id, payment_id, merchant_id, amount, currency, status, reason)
       VALUES ($1, $2, $3, $4, $5, 'pending', $6)`,
      [refundId, payment_id, merchant.id, amount, payment.currency, reason || null]
    );

    // 4️⃣ Push to queue
    await refundQueue.add({
      refundId,
    });

    return res.json({
      id: refundId,
      payment_id,
      amount,
      currency: payment.currency,
      status: 'pending',
      reason,
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', description: 'Unable to create refund' },
    });
  }
});

module.exports = router;
