# FleetFlow

A full-stack logistics platform for managing delivery requests, dispatching drivers and vehicles, and tracking shipments through verified handoff.

FleetFlow brings customers, drivers and administrators into one delivery workflow. It combines role-specific dashboards, live status and GPS updates, capacity-aware assignment, proof of delivery, and an audit trail. The application uses modern JavaScript throughout, with React on the frontend and an Express modular monolith on the backend.

[Features](#features) · [Getting started](#getting-started) · [Demo accounts](#demo-accounts) · [Documentation](#documentation)

## Preview

### Admin dashboard

![FleetFlow admin dashboard with operational metrics and the delivery manifest](./docs/screenshots/admin-dashboard-desktop.png)

<details>
<summary>Customer delivery view on mobile</summary>

![FleetFlow customer delivery detail at a mobile viewport](./docs/screenshots/customer-delivery-mobile.png)

</details>

Screenshots show synthetic demonstration data. See the [browser acceptance report](./docs/ACCEPTANCE.md) for the recorded verification scope.

## What each role can do

| Role | Workflow |
| --- | --- |
| **Admin** | Manage accounts, drivers and vehicles; assign delivery resources; monitor progress, exceptions, analytics and audit activity. |
| **Driver** | View assigned deliveries, accept assignments, update delivery progress, share location with permission, and submit recipient verification and proof. |
| **Customer** | Create delivery requests, track their own shipments and status history, and cancel eligible pending requests. |

## Features

- **Account security:** password hashing, short-lived JWT access tokens, rotating HTTP-only refresh cookies, session revocation and rate limits on sensitive endpoints.
- **Scoped access:** role checks and delivery ownership checks keep customer and driver data limited to the appropriate account.
- **Safe dispatch:** MongoDB transactions reserve an available driver and a vehicle with sufficient capacity, preventing concurrent double assignment.
- **Delivery lifecycle:** the server enforces valid status transitions and records delivery history and important actions in the audit log.
- **Live tracking:** authenticated Socket.IO updates and permission-based driver GPS, with the last reported position persisted for authorized map views.
- **Proof of delivery:** recipient name, delivery OTP, timestamp and driver notes, with optional private ImageKit images and five-minute signed viewing links.
- **Operational search:** server-side search, status and priority filters, sorting and cursor pagination.
- **Exception handling:** BullMQ delayed-delivery checks with deterministic job IDs and notification keys to prevent duplicate alerts on retries.
- **Analytics:** delivery totals, status counts, delays, resource availability, daily completions and driver workload through MongoDB aggregation.
- **Phone verification:** expiring, single-use codes for new customer and driver accounts. The current integration uses an explicitly labeled test mode; it does not send SMS.
- **Responsive interface:** desktop and mobile layouts, keyboard navigation, accessible forms, and loading, empty and error states.

### Delivery lifecycle

```text
Pending → Assigned → Accepted → Picked Up → In Transit → Delivered
```

Cancellation, failed delivery and rescheduling are controlled transitions with role and status restrictions. Assignment and proof submission are separate backend operations; UI controls reflect those rules.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Axios |
| Visualization and maps | Recharts, MapLibre GL |
| API | Node.js, Express, JavaScript ES modules, Zod, Pino |
| Persistence and authentication | MongoDB, Mongoose, bcrypt, JWT access and refresh sessions |
| Realtime and jobs | Socket.IO, Redis, BullMQ |
| Proof image storage | ImageKit, private files and signed access URLs |
| Testing | Vitest, React Testing Library, Supertest, MongoDB Memory Server |
| Infrastructure | Docker, Docker Compose, Nginx, GitHub Actions |

## Getting started

Clone the repository:

```bash
git clone https://github.com/AnkitKumar61/FleetFlow.git
cd FleetFlow
```

### 1. Configure the environment

Copy the example files:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell, use:

```powershell
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Set distinct access and refresh token secrets in `server/.env`. Each must contain at least 32 characters. Configure both ImageKit variables with real values to enable proof images, or remove both placeholder entries to run without image uploads. Recipient and OTP proof works without ImageKit.

### 2. Choose a run mode

#### Docker Compose

Requires Docker with Compose v2. Compose runs the client, API, worker, MongoDB and Redis, and initializes the MongoDB replica set used by assignment transactions.

Set `CLIENT_ORIGIN=http://localhost:8080` in `server/.env`, then start the application and seed its demo records:

```bash
docker compose up --build -d --wait
docker compose exec server node server/src/scripts/seed.js
```

Open [FleetFlow at localhost:8080](http://localhost:8080).

Useful container commands:

```bash
docker compose ps
docker compose logs -f server worker
docker compose down
```

#### Local Node.js development

Requires Node.js 22+, MongoDB 7+ running as a replica set, and Redis 7+. A standalone MongoDB server cannot execute the assignment transaction.

Set `MONGODB_URI` and `REDIS_URL` to your running services, and keep `CLIENT_ORIGIN=http://localhost:5173` in `server/.env`.

```bash
npm ci
npm run seed
npm run dev
```

Start the background worker in a second terminal:

```bash
npm run worker -w server
```

Open [FleetFlow at localhost:5173](http://localhost:5173). The development command starts the API and client; the worker processes delayed-delivery jobs separately.

### Local endpoints

| Service | URL |
| --- | --- |
| Development client | <http://localhost:5173> |
| Docker client | <http://localhost:8080> |
| API | <http://localhost:4000/api/v1> |
| Liveness | <http://localhost:4000/health> |
| Readiness | <http://localhost:4000/ready> |

## Demo accounts

The seed command creates these accounts with password `Demo1234`:

| Role | Email |
| --- | --- |
| Admin | `admin@fleetflow.demo` |
| Driver | `driver@fleetflow.demo` |
| Customer | `customer@fleetflow.demo` |

The seeded delivery is `FF-DEMO-1001`, assigned to the demo driver, with delivery OTP `2468`. Sign in as the driver to accept it, progress through pickup and transit, and submit proof. Sign in as the customer to inspect its tracking view or create a new request.

Use seeding only in a demo environment: rerunning it resets the demo accounts and assignment records. All seeded names and shipment details are synthetic.

## Configuration reference

The complete templates are [server/.env.example](./server/.env.example) and [client/.env.example](./client/.env.example).

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string for a deployment that supports transactions. |
| `REDIS_URL` | Redis connection used by BullMQ. |
| `CLIENT_ORIGIN` | Allowed client origin; use port `5173` locally or `8080` with Compose. |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | Distinct signing secrets, each at least 32 characters. |
| `ACCESS_TOKEN_TTL`, `REFRESH_TOKEN_DAYS` | Access token lifetime and refresh-session duration. |
| `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` | Optional proof image storage; configure both together. Keep the private key on the server. |
| `PHONE_VERIFICATION_MODE` | Currently `test`; verification codes are shown as test-only codes. |
| `EMBEDDED_WORKER` | Runs the delay worker inside the API when `true`. Leave `false` when running the separate worker. |
| `VITE_API_URL`, `VITE_SOCKET_URL` | Client API and Socket.IO addresses, embedded at build time. |

Keep real environment files and credentials out of Git. Client variables are public configuration and must never contain private keys.

## Development and verification

Run these commands from the repository root after installing dependencies:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development API and Vite client. |
| `npm run worker -w server` | Start the delayed-delivery worker. |
| `npm run seed` | Create or reset the synthetic demo records. |
| `npm run lint` | Run ESLint with zero allowed warnings. |
| `npm test` | Run the server and client test suites. |
| `npm run test:coverage` | Run tests with coverage reporting. |
| `npm run build` | Generate the production client in `client/dist`. |
| `npm start` | Start the API; run the worker and serve the built client separately. |

API tests use a disposable MongoDB replica set through MongoDB Memory Server. The first run may need to download a MongoDB binary. GitHub Actions runs dependency installation, linting, tests and the client build for pushes to `main` and pull requests.

## Architecture and repository layout

FleetFlow is a modular monolith with a separate background worker. Routes handle HTTP concerns, controllers coordinate requests, services enforce business rules, and models define persistence. MongoDB is the source of truth; Socket.IO delivers updates, and BullMQ handles delayed work.

```text
client/                 React application, dashboards, maps and UI tests
server/src/
  routes/               Endpoints and middleware composition
  controllers/          HTTP request and response handling
  services/             Business rules, sessions, storage and jobs
  models/               Mongoose schemas and indexes
  validation/           Zod request schemas
  middleware/           Authentication, authorization and errors
  config/               Environment, database, Redis and logging
  scripts/              Demo seed data
  tests/                API and business-rule tests
docs/                   Deployment guidance, acceptance report and screenshots
.github/workflows/      Continuous integration
```

See the architecture and database guides for transaction boundaries, indexes, authentication, realtime flow and queue behavior.

## Documentation

- [Architecture](./ARCHITECTURE.md) — module responsibilities, request flow and technical trade-offs.
- [Database design](./DATABASE_DESIGN.md) — collections, relationships, indexes and transactions.
- [API reference](./API_DOCUMENTATION.md) — endpoints, permissions and request/response formats.
- [Deployment](./docs/DEPLOYMENT.md) — hosting topology, readiness checks and rollback guidance.
- [Browser acceptance report](./docs/ACCEPTANCE.md) — recorded browser checks and screenshots.
- [Learning plan](./LEARNING_PATH.md) — a guided route through the codebase.

## Deployment considerations

Use MongoDB with replica-set support, Redis and a WebSocket-capable host for the API. Serve `client/dist` from a static host or CDN, configure the client URLs before building, and set the exact allowed client origin on the API. Use HTTPS and configure `TRUST_PROXY` for the actual reverse-proxy setup.

Run a dedicated worker or explicitly enable the embedded worker. Configure ImageKit for private proof attachments. Phone verification currently supports test mode only; a real SMS provider is required before using it to verify ownership of a phone number.

`/health` checks process liveness, while `/ready` checks MongoDB and Redis. If Redis is unavailable, delivery records remain persisted, but delayed-job scheduling can fail; recovery needs an overdue-delivery scan as described in the [architecture guide](./ARCHITECTURE.md).
