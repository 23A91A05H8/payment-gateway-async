const express = require('express');
const router = express.Router();

const paymentQueue = require('../queues/paymentQueue');
const refundQueue = require('../queues/refundQueue');
const webhookQueue = require('../queues/webhookQueue');

router.get('/api/v1/test/jobs/status', async (req, res) => {
  try {
    const paymentCounts = await paymentQueue.getJobCounts();
    const refundCounts = await refundQueue.getJobCounts();
    const webhookCounts = await webhookQueue.getJobCounts();

    const pending =
      paymentCounts.waiting +
      refundCounts.waiting +
      webhookCounts.waiting;

    const processing =
      paymentCounts.active +
      refundCounts.active +
      webhookCounts.active;

    const completed =
      paymentCounts.completed +
      refundCounts.completed +
      webhookCounts.completed;

    const failed =
      paymentCounts.failed +
      refundCounts.failed +
      webhookCounts.failed;

    res.json({
      pending,
      processing,
      completed,
      failed,
      worker_status: 'running',
    });
  } catch (err) {
    console.error('Job status error:', err);
    res.status(500).json({
      error: 'Unable to fetch job status',
    });
  }
});

module.exports = router;
