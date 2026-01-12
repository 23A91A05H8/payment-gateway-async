const Queue = require('bull');
const { Pool } = require('pg');

const refundQueue = new Queue('refund-processing', {
  redis: {
    host: 'redis',
    port: 6379,
  },
});

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

console.log('💸 Refund worker started');

refundQueue.process(async (job) => {
  const { refundId } = job.data;

  console.log(`🔄 Processing refund: ${refundId}`);

  // Simulate async delay
  await new Promise((resolve) => setTimeout(resolve, 5000));

  // Update refund status
  await pool.query(
    `UPDATE refunds
     SET status = 'processed',
         updated_at = NOW()
     WHERE id = $1`,
    [refundId]
  );

  console.log(`✅ Refund processed: ${refundId}`);
});
