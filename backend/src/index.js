const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();

const authenticateMerchant = require('./middleware/auth');
const paymentRoutes = require('./routes/payments');
const refundRoutes = require('./routes/refunds');
const jobStatusRoutes = require('./routes/jobStatus');

const app = express();
app.use(express.json());

// ✅ Correct mounting
app.use('/api/v1',  paymentRoutes);
app.use('/api/v1/refunds', authenticateMerchant, refundRoutes);
app.use(jobStatusRoutes);

// DB check
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.query('SELECT 1')
  .then(() => console.log('✅ Database connected'))
  .catch(err => console.error('❌ DB connection error', err));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`🚀 API running on port ${PORT}`);
});
