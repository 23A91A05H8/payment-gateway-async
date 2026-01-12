const crypto = require('crypto');

function generateSignature(payload, secret) {
  const payloadString = JSON.stringify(payload);

  return crypto
    .createHmac('sha256', secret)
    .update(payloadString)
    .digest('hex');
}

module.exports = { generateSignature };
