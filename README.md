# kafka-event-driven-commerce

Event-driven e-commerce backend built with a microservices architecture. The project is split into four domain services:

- `user_service` for authentication and token validation
- `catalog_service` for product management and search indexing
- `order_service` for cart and order workflows
- `payment_service` for Stripe-based payment creation and payment status updates

Kafka is used for asynchronous communication between services, PostgreSQL is used for service-owned data, and Elasticsearch is used by the catalog service for search-oriented reads.

## Architecture

Each service owns its own codebase and database responsibilities:

- `user_service`
  Exposes auth APIs for register, login, refresh, logout, and token validation.
- `catalog_service`
  Manages product CRUD, stock lookup, and Elasticsearch sync.
- `order_service`
  Manages cart items, order creation, order lookup, and checkout payloads for the payment service.
- `payment_service`
  Creates payment intents through Stripe and publishes payment updates back to the order service.

The async flow in the project is centered around Kafka topics:

- `CatalogEvents`
  Used by the order service to inform the catalog service about order-related stock changes.
- `OrderEvents`
  Used by the catalog and payment services to notify the order service about product discontinuation or payment updates.

## Tech Stack

- Node.js services in JavaScript and TypeScript
- Express for HTTP APIs
- PostgreSQL for persistence
- Prisma in `catalog_service`
- Drizzle ORM in `order_service`
- `pg` driver in `user_service`
- Kafka with `kafkajs`
- Elasticsearch for catalog search
- Stripe for payment handling
- Pino for logging

## Repository Structure

```text
.
|-- broker/              # Kafka + Elasticsearch compose setup
|-- catalog_service/     # Product service
|-- db/                  # PostgreSQL compose setup
|-- db-data/             # Local database volumes
|-- order_service/       # Cart and order service
|-- payment_service/     # Payment service
|-- user_service/        # Auth service
|-- docker-compose.yaml  # Root infra compose
```

## Service Ports

By default the services run on:

- `user_service` -> `http://localhost:9000`
- `catalog_service` -> `http://localhost:9001`
- `order_service` -> `http://localhost:9002`
- `payment_service` -> `http://localhost:9003`
- Kafka broker -> `localhost:9092`
- Elasticsearch -> `http://localhost:9200`

PostgreSQL containers exposed by Docker:

- Catalog DB -> `localhost:5432`
- Order DB -> `localhost:5433`
- User DB -> `localhost:5442`

## Prerequisites

Install these before running the project:

- Node.js and npm
- Docker Desktop or Docker Engine with Compose
- A Stripe account and API keys for the payment service

## Environment Setup

Each service includes its own `.env.example`. Copy each example file to `.env` inside the same service directory.

### `catalog_service/.env`

Based on [catalog_service/.env.example](/C:/Users/user/projects/WorkSpace/GitDirectories/kafka-event-driven-commerce/catalog_service/.env.example):

```env
APP_PORT=9001
CATALOG_BASE_URL=http://localhost:9001
DATABASE_URL=postgresql://catalog_db:catalog_db_password@localhost:5432/catalog_service?schema=public
CLIENT_ID=catalog-service
GROUP_ID=catalog-service-group
BROKER_1=localhost:9092
ELASTICSEARCH_URL=http://localhost:9200
```

### `order_service/.env`

Based on [order_service/.env.example](/C:/Users/user/projects/WorkSpace/GitDirectories/kafka-event-driven-commerce/order_service/.env.example):

```env
APP_PORT=9002
CATALOG_BASE_URL=http://localhost:9001
DB_URL=postgresql://order_db:order_db_password@localhost:5433/order_service?schema=public
CLIENT_ID=order-service
GROUP_ID=order-service-group
BROKER_1=localhost:9092
AUTH_SERVICE_BASE_URL=http://localhost:9000
```

### `payment_service/.env`

Based on [payment_service/.env.example](/C:/Users/user/projects/WorkSpace/GitDirectories/kafka-event-driven-commerce/payment_service/.env.example):

```env
APP_PORT=9003
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUB_KEY=your_stripe_publishable_key
BROKER_1=localhost:9092
ORDER_SERVICE_BASE_URL=http://localhost:9002
AUTH_SERVICE_BASE_URL=http://localhost:9000
CLIENT_ID=payment-service
GROUP_ID=payment-service-group
```

### `user_service/.env`

Based on [user_service/.env.example](/C:/Users/user/projects/WorkSpace/GitDirectories/kafka-event-driven-commerce/user_service/.env.example):

```env
DATABASE_URL=postgresql://user_db:user_db_password@localhost:5442/user_service
JWT_SECRET=user_service_secret
JWT_REFRESH_SECRET=user_service_refresh_secret
JWT_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
PORT=9000
```

## Running Infrastructure

Start Kafka, Elasticsearch, and the PostgreSQL instances from the repository root:

```bash
docker compose up -d
```

This uses [docker-compose.yaml](/C:/Users/user/projects/WorkSpace/GitDirectories/kafka-event-driven-commerce/docker-compose.yaml).

To stop the infrastructure:

```bash
docker compose down
```

## Installing Dependencies

Install dependencies inside each service:

```bash
cd catalog_service && npm install
cd order_service && npm install
cd payment_service && npm install
cd user_service && npm install
```

## Database Setup

### Catalog Service

The catalog service uses Prisma with PostgreSQL.

Run the initial migration:

```bash
cd catalog_service
npm run migrate
```

### Order Service

The order service uses Drizzle with PostgreSQL.

Run migrations:

```bash
cd order_service
npm run db:migrate
```

Useful database commands:

- `npm run db:generate`
- `npm run db:push`
- `npm run db:studio`

### User Service

The user service uses PostgreSQL through the `pg` driver. The application expects a `users` table to exist in the `user_service` database. If you are setting this up from scratch, create the database schema before starting the service.

## Running the Services

Start each service in its own terminal:

### User Service

```bash
cd user_service
npm run dev
```

### Catalog Service

```bash
cd catalog_service
npm run dev
```

### Order Service

```bash
cd order_service
npm run dev
```

### Payment Service

```bash
cd payment_service
npm run dev
```

Recommended startup order:

1. `docker compose up -d`
2. Start `user_service`
3. Run catalog and order database migrations
4. Start `catalog_service`
5. Start `order_service`
6. Start `payment_service`

## API Overview

### User Service

Base URL: `http://localhost:9000/auth`

- `POST /register` - create a new user
- `POST /login` - authenticate a user and receive access and refresh tokens
- `POST /refresh` - rotate refresh token and get a new access token
- `POST /logout` - clear the stored refresh token
- `GET /validate` - validate bearer token for internal service authorization

### Catalog Service

Base URL: `http://localhost:9001`

- `POST /products` - create a product
- `PATCH /products/:id` - update a product
- `GET /products` - list products with optional `limit`, `offset`, and `search`
- `GET /products/:id` - fetch one product
- `DELETE /products/:id` - delete a product
- `POST /products/stock` - fetch stock information for a list of product IDs

### Order Service

Base URL: `http://localhost:9002`

Cart endpoints:

- `POST /cart` - add item to cart
- `GET /cart` - get current user cart
- `PATCH /cart/:lineItemid` - update cart quantity
- `DELETE /cart/:lineItemid` - remove cart item

Order endpoints:

- `POST /orders` - create an order from the current user cart
- `GET /orders` - list current user orders
- `GET /orders/:id` - fetch one order
- `PATCH /orders/:id` - internal order status update endpoint
- `DELETE /orders/:id` - delete an order
- `GET /orders/:id/checkout` - retrieve order checkout details for payment processing

### Payment Service

Base URL: `http://localhost:9003`

- `POST /create-payment` - create payment for an order
- `GET /verify-payment/:id` - verify payment and publish status update to the order service

## Authentication Flow

Protected endpoints in the order and payment services require an `Authorization` header:

```http
Authorization: Bearer <access_token>
```

The order and payment services call `user_service` internally to validate the token using `/auth/validate`.

## Example Local Workflow

1. Register a user with `user_service`
2. Log in and copy the returned access token
3. Create products in `catalog_service`
4. Add products to cart through `order_service`
5. Create an order from the cart
6. Create a payment for the order through `payment_service`
7. Verify the payment so the order service receives the payment update event

## Available Scripts

### `catalog_service`

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run test`
- `npm run migrate`

### `order_service`

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run test`
- `npm run db:generate`
- `npm run db:push`
- `npm run db:migrate`
- `npm run db:studio`

### `payment_service`

- `npm run dev`

### `user_service`

- `npm run dev`

## Testing

Current test support in the repository:

- `catalog_service` includes Jest-based tests
- `order_service` includes Jest in the project scripts

Run tests where available:

```bash
cd catalog_service && npm test
cd order_service && npm test
```

## Notes

- CORS in `order_service` and `payment_service` is configured for `http://localhost:5173`
- `payment_service` depends on valid Stripe keys to complete payment creation and verification
- `catalog_service` depends on Elasticsearch to support search indexing
- `order_service` and `payment_service` depend on `user_service` for authorization checks
- Each service can be developed and deployed independently, but local development is easiest when all infrastructure is running together

## Future Improvements

- Add a dedicated API gateway
- Add service-level Dockerfiles and containerized app startup
- Add schema/bootstrap SQL for `user_service`
- Add end-to-end integration tests across services
- Add CI pipelines for linting, test, and migration checks
