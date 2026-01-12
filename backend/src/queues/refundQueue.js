const Queue = require('bull');

const refundQueue = new Queue('refund-processing', {
  redis: {
    host: 'redis',
    port: 6379,
  },
});

module.exports = refundQueue;
