const Queue = require('bull');

const webhookQueue = new Queue('webhook-delivery', {
  redis: {
    host: 'redis',
    port: 6379,
  },
});

module.exports = webhookQueue;
