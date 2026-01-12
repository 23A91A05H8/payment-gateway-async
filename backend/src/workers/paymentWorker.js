const Queue = require('bull');
const { Pool } = require('pg');
const webhookQueue = require('../queues/webhookQueue');
const { buildPaymentWebhook } = require('../utils/webhookPayload');
require('./webhookWorker');

const paymentQueue = new Queue('payment-processing', {
  redis: {
    host: 'redis',
    port: 6379,
  },
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

console.log('💼 Payment worker started');

paymentQueue.process(async (job) => {
  const { paymentId } = job.data;
  console.log(`⚙️ Processing payment: ${paymentId}`);

  // Simulate delay
  await new Promise((resolve) => setTimeout(resolve, 5000));

  // Random success (90%)
  const success = Math.random() < 0.9;

  if (success) {
    // ✅ Update DB
    await pool.query(
      `UPDATE payments SET status = 'success', updated_at = NOW() WHERE id = $1`,
      [paymentId]
    );

    console.log(`✅ Payment success: ${paymentId}`);

    // ✅ Build success webhook
    const webhookPayload = buildPaymentWebhook('payment.success', {
      id: paymentId,
      order_id: null,
      amount: 50000,
      currency: 'INR',
      method: 'upi',
      vpa: null,
      status: 'success',
      created_at: new Date(),
    });

    // ✅ Enqueue success webhook
    await webhookQueue.add({
      event: 'payment.success',
      payload: webhookPayload,
    });

  } else {
    // ❌ Update DB
    await pool.query(
      `UPDATE payments
       SET status = 'failed',
           error_code = 'PAYMENT_FAILED',
           error_description = 'Payment failed'
       WHERE id = $1`,
      [paymentId]
    );

    console.log(`❌ Payment failed: ${paymentId}`);

    // ❌ Build failure webhook
    const webhookPayload = buildPaymentWebhook('payment.failed', {
      id: paymentId,
      status: 'failed',
      created_at: new Date(),
    });

    // ❌ Enqueue failure webhook
    await webhookQueue.add({
      event: 'payment.failed',
      payload: webhookPayload,
    });
  }
});
