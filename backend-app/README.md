# nestjs-neon-prisma

NestJS 11 + Postgres (Neon) + Prisma 6, with CRUD for `transaction`, a `refund`
ledger, and a PortOne payment-link integration.

## Setup

```bash
npm install                 # runs `prisma generate` via postinstall
npx prisma migrate dev --name init
npm run start:dev
```

API is served under the `/api` prefix on `http://localhost:3000`. Swagger docs
are at `http://localhost:3000/api/docs`.

## Endpoints

| Method | Path                                            |
| ------ | ------------------------------------------------ |
| POST   | `/api/transactions`                               |
| GET    | `/api/transactions`                               |
| GET    | `/api/transactions/:id`                           |
| PATCH  | `/api/transactions/:id`                           |
| DELETE | `/api/transactions/:id`                           |
| POST   | `/api/portone/payment-links`                      |
| GET    | `/api/portone/payment-links/:paymentLinkRef/status` |
| POST   | `/api/portone/payment-links/:paymentLinkRef/refund` |

### Sample requests

```bash
curl -X POST http://localhost:3000/api/transactions \
  -H 'Content-Type: application/json' \
  -d '{
        "paymentId": 1,
        "occNo":"OCC-0001",
        "startTrip":"Manila",
        "destinations":"Cebu, Davao",
        "endTrip":"Manila",
        "coverageStart":"2026-09-01",
        "coverageEnd":"2026-09-15",
        "portoneOrderRef":"2U9H9Fax1AtSb9zdyxVpTtGOcwQ_1"
      }'
```

See `/api/docs` for the PortOne payment-link request/response examples.

## Notes on the DBML → Postgres mapping

- `date` maps to `DateTime @db.Date`; `decimal(12,2)` maps to
  `Decimal @db.Decimal(12, 2)` (returned as `Decimal` objects that serialize to
  JSON strings, so no float precision loss).
- Table and column names stay `snake_case` in the database via `@@map` / `@map`,
  while the TypeScript model properties are `camelCase`.
- `transaction.payment_id` and `transaction.portone_order_ref` are plain
  columns with no foreign key — there is no `payment` table. The PortOne
  module resolves a payment link's underlying `order_ref` on the fly via the
  PortOne API rather than through a local relation.
- `refund` is keyed by `portone_order_ref`: the `PortoneService` upserts a row
  there whenever `POST /portone/payment-links/:paymentLinkRef/refund` succeeds.

## Connection strings

`DATABASE_URL` uses the Neon **pooler** host with `pgbouncer=true` for runtime
queries. `DIRECT_URL` uses the non-pooled host and is what `prisma migrate`
uses — pooled connections can't run migrations reliably.

> Rotate the `neondb_owner` password in the Neon console; the one in `.env` has
> been shared in plain text. `.env` is gitignored.
