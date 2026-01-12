# Production-Ready Payment Gateway (Async)

## Overview
This project implements a production-ready payment gateway with asynchronous
processing, refunds, and webhook delivery using an event-driven architecture.

The system is designed similar to real-world payment providers like Razorpay
and Stripe, focusing on reliability, scalability, and fault tolerance.

## Tech Stack
- Node.js (Express)
- PostgreSQL
- Redis
- Bull (Job Queue)
- Docker & Docker Compose

## Architecture
- API Service: Handles incoming payment and refund requests
- Worker Service: Processes payments, refunds, and webhooks asynchronously
- Redis: Message broker for job queues
- PostgreSQL: Persistent data storage

## Features Implemented
- Asynchronous payment processing
- Background workers for payments, refunds, and webhooks
- Webhook delivery with HMAC-SHA256 signature verification
- Webhook retry logic with exponential backoff
- Partial and full refund support
- Idempotency keys to prevent duplicate payments
- Job queue status monitoring endpoint
- Fully dockerized setup

## Running the Project

```bash
docker compose up --build
