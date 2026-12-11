'use strict';

const http = require('node:http');
const { formatCents } = require('./currency');
const { ValidationError } = require('./orders');
const { InsufficientStockError } = require('./inventory');
const { PricingError } = require('./pricing');

const MAX_BODY_BYTES = 64 * 1024;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'request body too large');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw new HttpError(400, 'request body is not valid JSON');
  }
}

function present(order) {
  return { ...order, totalDisplay: formatCents(order.totalCents) };
}

function statusFor(err) {
  if (err instanceof HttpError) return err.status;
  if (err instanceof ValidationError || err instanceof PricingError) return 400;
  if (err instanceof InsufficientStockError) return 409;
  return 500;
}

function createApp(orderService, { logger = console } = {}) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (req.method === 'GET' && url.pathname === '/health') {
        return sendJson(res, 200, { status: 'ok' });
      }
      if (req.method === 'POST' && url.pathname === '/orders') {
        const body = await readJson(req);
        const order = orderService.createOrder(body);
        res.setHeader('location', `/orders/${order.id}`);
        return sendJson(res, 201, present(order));
      }
      const match = /^\/orders\/([\w-]+)$/.exec(url.pathname);
      if (req.method === 'GET' && match) {
        const order = orderService.getOrder(match[1]);
        if (!order) throw new HttpError(404, `order ${match[1]} not found`);
        return sendJson(res, 200, present(order));
      }
      throw new HttpError(404, `no route for ${req.method} ${url.pathname}`);
    } catch (err) {
      const status = statusFor(err);
      if (status === 500) logger.error(err);
      return sendJson(res, status, { error: status === 500 ? 'internal error' : err.message });
    }
  });
}

module.exports = { createApp };
