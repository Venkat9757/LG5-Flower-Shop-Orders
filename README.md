# LG5 – Flower Shop Orders

Backend Development Fundamentals (BDF) group project  
**Learning Group:** LG5 (Group 5)  
**Project Brief:** 47 – Flower Shop Orders

## Project overview

This project develops the backend for a flower shop ordering system. It is intended to support customer accounts, authentication, bouquet and order management, and order-status updates.

## Technology stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- bcryptjs for password hashing
- dotenv for environment configuration
- jsonwebtoken (JWT) for login tokens
- Postman / Newman for API tests

## Team and responsibilities

| Member | Assigned role | Main responsibility |
|---|---|---|
| Venkatesh | Role 1 | Server setup, MongoDB connection, environment configuration, User model, registration API and password hashing |
| S Dheeraj Kumar | Role 2 | Login API and JWT token generation |
| Tedla Jeevan Kumar | Role 3 | Authentication middleware and florist-only permission for updating order status |
| Puvvula Hitesh Sai | Role 4 | Bouquet and order CRUD operations, including the same-day noon closing rule |
| Sai Charan Kattempudi | Role 5 | Validation, error handling, Postman testing, README/documentation and delivery-date validation (no past dates) |

## Business rules (Brief 47)

| Rule | What it means | Where it is enforced | Owner |
|---|---|---|---|
| Access rule | Only the florist updates order status | `middleware/roleMiddleware.js` (`floristOnly`) on `PATCH /api/orders/:id/status`; `PUT /api/orders/:id` refuses a `status` field with 403 | Role 3 |
| Limit rule | Same-day orders close at 12:00 noon (server local time) | `isSameDayAfterNoon` in `controllers/orderController.js`, on order create and when an update changes `deliveryDate` | Role 4 |
| Data rule | Delivery date cannot be in the past | `checkDeliveryDate` in `validators/requestValidators.js`, used by `validateOrderCreate` and `validateOrderUpdate` | Role 5 |

Today's date passes the Data rule. The Limit rule then decides: before noon it is accepted, from 12:00 it is rejected.

## Project structure

```text
LG5-Flower-Shop-Orders/
├── .github/pull_request_template.md
├── backend/
│   ├── postman/
│   │   └── LG5-Flower-Shop-Orders.postman_collection.json   # Role 5 tests
│   ├── src/
│   │   ├── config/db.js                  # MongoDB connection (Role 1)
│   │   ├── controllers/
│   │   │   ├── authController.js         # register + hashing (Role 1)
│   │   │   ├── loginController.js        # login + JWT (Role 2)
│   │   │   ├── bouquetController.js      # bouquet CRUD (Role 4)
│   │   │   └── orderController.js        # order CRUD, status, Limit rule (Role 4)
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js         # checks the JWT (Roles 2-3)
│   │   │   ├── roleMiddleware.js         # florist-only Access rule (Role 3)
│   │   │   └── errorHandler.js           # 404 + central error handler (Role 5)
│   │   ├── models/                       # User (Role 1), Bouquet and Order (Role 4)
│   │   ├── routes/                       # authRoutes, bouquetRoutes, orderRoutes
│   │   ├── validators/
│   │   │   └── requestValidators.js      # request validation + Data rule (Role 5)
│   │   └── server.js                     # Express app (Role 1)
│   ├── .env.example
│   └── package.json
├── CONTRIBUTING.md
└── README.md
```

## Running the project

### Requirements

- Node.js 18 or newer and npm
- MongoDB: a local server or a MongoDB Atlas cluster
- Postman (optional, to run the tests in the app)

### Setup

```bash
git clone https://github.com/Venkat9757/LG5-Flower-Shop-Orders.git
cd LG5-Flower-Shop-Orders/backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Fill in `backend/.env` with your own values:

| Variable | Example | Meaning |
|---|---|---|
| `PORT` | `5000` | Port the API listens on |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/lg5_flower_shop` | MongoDB connection string. For Atlas, paste your own `mongodb+srv://...` string here |
| `JWT_SECRET` | a long random string | Secret used to sign login tokens |
| `BCRYPT_SALT_ROUNDS` | `10` | bcrypt cost for password hashing |

The variable must be called `MONGODB_URI` (not `MONGO_URI`), because that is the name `config/db.js` reads. Never commit `.env`.

### Start the server

```bash
npm start        # node src/server.js
npm run dev      # restarts on file changes (nodemon)
```

You should see `MongoDB connected successfully` and `Server running on port 5000`. Opening http://localhost:5000/ shows `Flower Shop API is running!`.

### Run the Postman tests (Checkpoint 5)

With the server running, in a second terminal:

```bash
cd backend
npm run test:api
```

Or in the Postman app: **Import** → `backend/postman/LG5-Flower-Shop-Orders.postman_collection.json` → open the collection → **Run**. Run the folders in order, because later requests use the tokens and IDs saved by earlier ones.

The collection creates fresh users with unique emails each run, so it can be run many times. It deletes the bouquet and orders it made at the end. If your server is not on port 5000, change the `baseUrl` collection variable.

| Folder | What it proves |
|---|---|
| 1. Auth | Register (201, password never returned), duplicate email (409), validation (400), login returns a token, wrong password (401), `/me` 401 without or with a bad token and 200 with one |
| 2. Bouquets CRUD | 401 without a token; create, list, get, update; invalid ID (400); unknown ID (404) |
| 3. Orders CRUD | 401 without a token; create, list, get, update; missing fields (400) |
| 4. Access rule | Customer gets 403 on status change; florist gets 200; bad status gets 400 |
| 5. Limit rule | Same-day order: 400 after noon, 201 before noon. The test checks the time, so it passes at any hour as long as Postman and the server use the same time zone |
| 6. Data rule | Past date on create and on update gives 400 `Delivery date cannot be in the past`; an impossible date such as `2026-02-30` gives 400 |
| 7. Error handling | Broken JSON gives 400 JSON, unknown route gives 404 JSON |
| 8. Cleanup | Deletes the test order(s) and bouquet |

## API documentation

Base URL: `http://localhost:5000`. All bodies are JSON (`Content-Type: application/json`).

Protected routes need the header `Authorization: Bearer <token>`, where `<token>` comes from `POST /api/auth/login`. Without it they answer `401 { "message": "Access denied. No token provided." }`.

### Error format

Validation errors (Role 5) answer 400 and list every problem at once:

```json
{
  "message": "Validation failed",
  "errors": [
    { "field": "deliveryDate", "message": "Delivery date cannot be in the past" }
  ]
}
```

Other errors answer `{ "message": "..." }`.

| Status | When |
|---|---|
| 400 | Validation failed, invalid ID, broken JSON, Limit rule, Data rule |
| 401 | No token, bad token, expired token, wrong login |
| 403 | Not allowed (Access rule, or someone else's order) |
| 404 | Record or route not found |
| 409 | Email already registered |
| 500 | Unexpected server error (details are hidden unless `NODE_ENV=development`) |

### Auth

#### `POST /api/auth/register`

| Field | Rules |
|---|---|
| `name` | required, text |
| `email` | required, valid email, unique |
| `password` | required, at least 6 characters (stored as a bcrypt hash) |
| `role` | optional, `customer` (default) or `florist` |

```json
{ "name": "Asha", "email": "asha@example.com", "password": "secret123", "role": "customer" }
```

`201` → `{ "message": "Registration successful", "user": { "id", "name", "email", "role" } }`. `409` if the email is taken.

#### `POST /api/auth/login`

```json
{ "email": "asha@example.com", "password": "secret123" }
```

`200` → `{ "message": "Login successful", "token": "<JWT>", "user": { ... } }`. The token lasts 1 day and holds the user `id` and `role`. `401` on a wrong email or password.

#### `GET /api/auth/me` (token)

`200` → `{ "message": "Authentication successful", "user": { "id", "role", "iat", "exp" } }`.

### Bouquets (all need a token)

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/api/bouquets` | `name` (required), `price` (required, ≥ 0), `description`, `flowers` (list of names), `available` (true/false) | 201 `{ message, bouquet }` |
| GET | `/api/bouquets` | optional query `?available=true` or `false` | 200 `{ count, bouquets }` |
| GET | `/api/bouquets/:id` | | 200 `{ bouquet }` |
| PUT | `/api/bouquets/:id` | any of the create fields, at least one | 200 `{ message, bouquet }` |
| DELETE | `/api/bouquets/:id` | | 200 `{ message, bouquet }` |

```json
{ "name": "Red Roses", "description": "A dozen red roses", "price": 799, "flowers": ["rose"], "available": true }
```

### Orders (all need a token)

A customer sees and changes only their own orders. The florist sees all orders.

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/api/orders` | `bouquetId` (required), `deliveryDate` (required, `YYYY-MM-DD`), `deliveryAddress` (required), `quantity` (whole number ≥ 1, default 1), `note` | 201 `{ message, order }` |
| GET | `/api/orders` | | 200 `{ count, orders }` |
| GET | `/api/orders/:id` | | 200 `{ order }` |
| PUT | `/api/orders/:id` | any of the create fields, at least one. `status` is not allowed here (403) | 200 `{ message, order }` |
| DELETE | `/api/orders/:id` | | 200 `{ message, order }` |
| PATCH | `/api/orders/:id/status` | `status`: `pending`, `preparing`, `out_for_delivery`, `delivered` or `cancelled`. **Florist only** | 200 `{ message, order, updatedBy }` |

```json
{ "bouquetId": "<bouquet _id>", "quantity": 2, "deliveryDate": "2026-12-20", "deliveryAddress": "12 Park Street", "note": "Happy birthday" }
```

`totalPrice` is worked out by the server as bouquet price × quantity. New orders start as `pending`.

Rule errors on orders:

| Case | Response |
|---|---|
| `deliveryDate` before today (create or update) | 400 `Validation failed`, `deliveryDate: Delivery date cannot be in the past` |
| `deliveryDate` is today and it is 12:00 or later | 400 `Same-day orders close at 12:00 PM (noon). Please select a future delivery date.` |
| Customer calls `PATCH /:id/status` | 403 `Access denied. Only the florist can update order status.` |
| Bouquet is unavailable | 400 `Selected bouquet is currently unavailable` |

## Team workflow

- Keep `main` as the shared stable branch.
- Each member should work on a separate feature branch.
- Do not commit directly to `main`.
- Push your branch and open a Pull Request into `main`.
- Ask another group member to review the changes before merging.
- Pull the latest `main` before starting new work.

Suggested branch names:

| Member | Branch |
|---|---|
| Venkatesh | `feature/role-1-registration` |
| S Dheeraj Kumar | `feature/role-2-login` |
| Tedla Jeevan Kumar | `feature/role-3-auth-middleware` |
| Puvvula Hitesh Sai | `feature/role-4-bouquet-orders` |
| Sai Charan Kattempudi | `feature/role-5-validation-testing` |

## Important security rules

- Never commit the real `.env` file, database passwords, JWT secrets or API keys.
- Commit only `.env.example` with placeholder values.
- Never store plain-text passwords. Store password hashes.
- Do not put real customer information in test data.

## Academic project

This repository is maintained by LG5 for the BDF group project, Brief 47 – Flower Shop Orders.
