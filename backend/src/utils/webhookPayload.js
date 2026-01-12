function buildPaymentWebhook(event, payment) {
  return {
    event,
    timestamp: Math.floor(Date.now() / 1000),
    data: {
      payment: {
        id: payment.id,
        order_id: payment.order_id,
        amount: payment.amount,
        currency: payment.currency,
        method: payment.method,
        vpa: payment.vpa,
        status: payment.status,
        created_at: payment.created_at,
      },
    },
  };
}

module.exports = { buildPaymentWebhook };
