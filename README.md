# orders-api

Order intake service for the storefront. It prices carts, reserves stock and
exposes a small JSON API. No runtime dependencies: everything is built on the
Node.js standard library.

## Requirements

- Node.js 22 (see `.nvmrc`)

## Getting started

```sh
npm ci
npm run lint
npm test
npm start          # listens on PORT (default 3000)
```

## API

| Method | Path          | Description                          |
|--------|---------------|--------------------------------------|
| GET    | `/health`     | Liveness probe                       |
| POST   | `/orders`     | Create an order, reserves stock      |
| GET    | `/orders/:id` | Fetch an order by id                 |

Example request:

```sh
curl -s localhost:3000/orders \
  -H 'content-type: application/json' \
  -d '{"customerId":"c-1001","loyaltyTier":"gold","items":[{"sku":"MUG-01","quantity":12}]}'
```

`loyaltyTier` is optional (`standard`, `silver` or `gold`; defaults to
`standard`).

## Layout

- `src/money.js` – integer-cent arithmetic and formatting
- `src/pricing.js` – line pricing, bulk discounts, tax
- `src/inventory.js` – stock levels and reservations
- `src/orders.js` – order creation and lookup
- `src/http.js` – HTTP routing on `node:http`
- `docs/pricing-rules.md` – the business rules pricing must follow

## CI

`Jenkinsfile` runs Install (`npm ci`), Lint (`node --check` over all sources)
and Test (`node --test`).
