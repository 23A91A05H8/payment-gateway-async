const Queue = require('bull');

const paymentQueue = new Queue('payment-processing', {
  redis: {
    host: 'redis',
    port: 6379,
  },
});

module.exports = paymentQueue;
