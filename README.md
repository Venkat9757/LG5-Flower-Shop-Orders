# LG5 - Flower Shop Orders

This is our group project for Backend Development Fundamentals (BDF).
We are Learning Group 5 and our brief is **Brief 47 - Flower Shop Orders**.

The project is a backend API for a small flower shop. Customers can register, log in, look at bouquets and place orders for delivery. The florist can see all orders and change their status (for example from pending to delivered). There is no frontend, we tested everything with Postman.

## Team

| Member | Role | What they built |
|---|---|---|
| Venkatesh Kattempudi | Role 1 | Server setup, MongoDB connection, `.env`, User model, register and password hashing |
| S Dheeraj Kumar | Role 2 | Login and JWT token |
| Tedla Jeevan Kumar | Role 3 | Auth middleware and the Access rule (only florist updates status) |
| Puvvula Hitesh Sai | Role 4 | Bouquet and order CRUD, and the Limit rule (same-day orders close at noon) |
| Sai Charan Kattempudi | Role 5 | Validation, error handling, Postman tests, this README, and the Data rule (delivery date cannot be in the past) |

Each role depends on the one before it. For example orders need a logged in user, and login needs a registered user.

## Who did what

**Venkatesh Kattempudi (Role 1) - PR #1**
Set up the repository, the folder structure, `.gitignore`, `.env.example`, the PR template and `CONTRIBUTING.md`. Wrote `server.js` and `config/db.js` to start Express and connect to MongoDB. Made the `User` model (name, email, password, role) and the register endpoint, which hashes the password with bcrypt and rejects an email that is already used. This is Checkpoint 1.

**S Dheeraj Kumar (Role 2) - PR #2**
Wrote `loginController.js`. Login finds the user by email, compares the password with the bcrypt hash and, if it matches, signs a JWT with the user id and role that lasts 1 day. He also added the first version of `authMiddleware.js` and the `GET /api/auth/me` route so the token could be checked. This is Checkpoint 2.

**Tedla Jeevan Kumar (Role 3) - PR #3**
Built the Access rule. Wrote `roleMiddleware.js` with `floristOnly`, which gives 403 to anyone who is not a florist, and added the protected `PATCH /api/orders/:id/status` route that uses the auth middleware plus `floristOnly`. This is Checkpoint 3 (401 without a token, works with one, and only the florist can change status).

**Puvvula Hitesh Sai (Role 4) - PR #4**
Made the `Bouquet` and `Order` models and full CRUD for both, all behind the auth middleware. Orders work out the total price, customers only see their own orders and the florist sees all. Saved the status change for the florist route, blocked `status` in the normal order update, and wrote the Limit rule so same-day orders close at 12 noon. This is Checkpoint 4.

**Sai Charan Kattempudi (Role 5) - this PR**
Wrote `validators/requestValidators.js`, which checks the body of every request before it reaches the controllers, and the Data rule so a delivery date in the past is rejected on create and update. Wrote `middleware/errorHandler.js` for 404s and clean JSON errors. Made the Postman collection that tests everyone's endpoints (auth, CRUD, Access rule, Limit rule, Data rule, errors), added `npm run test:api`, and wrote this README. This is Checkpoint 5.

## Tech used

- Node.js and Express
- MongoDB (we used MongoDB Atlas) with Mongoose
- bcryptjs to hash passwords
- jsonwebtoken (JWT) for login tokens
- dotenv for the config values
- Postman and Newman for testing

## Rules from our brief

Our brief has three rules and we put each one in a different place in the code.

**Access rule - only the florist updates status.**
`PATCH /api/orders/:id/status` goes through `floristOnly` in `middleware/roleMiddleware.js`. If the token belongs to a customer, the API answers 403. A customer also cannot sneak a `status` field into `PUT /api/orders/:id`, that also gives 403.

**Limit rule - same-day orders close at noon.**
In `controllers/orderController.js` there is a check called `isSameDayAfterNoon`. If the delivery date is today and the server time is 12:00 or later, the order is rejected with 400. It runs when creating an order and when changing the delivery date of an order.

**Data rule - delivery date cannot be in the past.**
This is in `validators/requestValidators.js` in the function `checkDeliveryDate`. It compares the delivery date with the start of today. Anything before today gets 400 with the message "Delivery date cannot be in the past". Today itself is allowed here, and then the noon rule decides if it is still ok.

## Folder structure

```text
backend/
  postman/
    LG5-Flower-Shop-Orders.postman_collection.json   Postman tests
  src/
    config/db.js                  connects to MongoDB
    controllers/
      authController.js           register
      loginController.js          login and token
      bouquetController.js        bouquet CRUD
      orderController.js          order CRUD, status, noon rule
    middleware/
      authMiddleware.js           checks the token
      roleMiddleware.js           florist only check
      errorHandler.js             404 and error responses
    models/                       User, Bouquet, Order
    routes/                       authRoutes, bouquetRoutes, orderRoutes
    validators/
      requestValidators.js        request checks and the Data rule
    server.js                     starts the app
  .env.example
  package.json
```

## How a request goes through the app

For a protected route the order is:

1. `authMiddleware` checks the `Authorization: Bearer <token>` header. No token or a bad token means 401.
2. The validator for that route checks the body. If something is wrong it stops here with 400.
3. The controller does the real work with MongoDB.
4. If anything throws an error, `errorHandler` sends back a JSON error instead of crashing.

For example creating an order runs `authMiddleware`, then `validateOrderCreate`, then `createOrder`.

## Setting it up

You need Node.js (version 18 or newer), npm, and a MongoDB database. A local MongoDB works too, it does not have to be Atlas.

```bash
git clone https://github.com/Venkat9757/LG5-Flower-Shop-Orders.git
cd LG5-Flower-Shop-Orders/backend
npm install
```

Then copy `.env.example` to `.env` (on Windows: `copy .env.example .env`) and fill it in:

```
PORT=5000
MONGODB_URI=<your MongoDB connection string>
JWT_SECRET=<any long random text>
BCRYPT_SALT_ROUNDS=10
FLORIST_REGISTRATION_KEY=<a separate long random secret>
```

The key has to be `MONGODB_URI` because that is what `config/db.js` reads. Please don't commit your `.env`, it is already in `.gitignore`.

Start the server:

```bash
npm start
```

or `npm run dev` if you want it to restart when you save a file. If it worked you will see:

```
MongoDB connected successfully
Server running on port 5000
```

**Problem we hit:** on some Wi-Fi networks Atlas fails with `querySrv ECONNREFUSED`. That is a DNS problem, not the code. Changing the DNS to 8.8.8.8 or using a mobile hotspot fixed it for us. Also check that your IP is added in Atlas under Network Access.

## API endpoints

Base URL is `http://localhost:5000`. Send bodies as JSON. Routes marked "token" need the header `Authorization: Bearer <token>`, which you get from login.

### Auth

| Method | URL | Token | What it does |
|---|---|---|---|
| POST | `/api/auth/register` | no (florist requires setup key) | Create a customer account, or provision a florist with the private registration key |
| POST | `/api/auth/login` | no | Returns a token that lasts 1 day |
| GET | `/api/auth/me` | yes | Shows who the token belongs to |

Register example:

```json
{ "name": "Ravi", "email": "ravi@example.com", "password": "secret123" }
```

Login example:

```json
{ "email": "ravi@example.com", "password": "secret123" }
```

The password is saved as a bcrypt hash and is never sent back in any response. Public registration always creates a customer. To provision a florist, send `role: "florist"` and the `x-florist-registration-key` header matching `FLORIST_REGISTRATION_KEY` in the server environment. Keep this key private and do not commit it.

### Bouquets (all need a token)

| Method | URL | What it does |
|---|---|---|
| POST | `/api/bouquets` | Add a bouquet. `name` and `price` are required |
| GET | `/api/bouquets` | List bouquets. You can add `?available=true` |
| GET | `/api/bouquets/:id` | Get one bouquet |
| PUT | `/api/bouquets/:id` | Update a bouquet |
| DELETE | `/api/bouquets/:id` | Delete a bouquet |

```json
{ "name": "Red Roses", "description": "12 red roses", "price": 799, "flowers": ["rose"], "available": true }
```

### Orders (all need a token)

A customer only sees their own orders. The florist sees all of them.

| Method | URL | What it does |
|---|---|---|
| POST | `/api/orders` | Place an order |
| GET | `/api/orders` | List orders |
| GET | `/api/orders/:id` | Get one order |
| PUT | `/api/orders/:id` | Change the order (not the status) |
| DELETE | `/api/orders/:id` | Delete the order |
| PATCH | `/api/orders/:id/status` | Change status, **florist only** |

Order example:

```json
{ "bouquetId": "<id of a bouquet>", "quantity": 2, "deliveryDate": "2026-12-20", "deliveryAddress": "12 MG Road, Hyderabad", "note": "Happy birthday" }
```

`bouquetId`, `deliveryDate` and `deliveryAddress` are required. The date should be in `YYYY-MM-DD` format. The server works out `totalPrice` itself (price x quantity) and every new order starts as `pending`.

Status example (florist token):

```json
{ "status": "preparing" }
```

Allowed statuses are `pending`, `preparing`, `out_for_delivery`, `delivered` and `cancelled`.

## Errors

When the body fails validation we send back 400 with every problem in a list, so the user can fix all of them at once:

```json
{
  "message": "Validation failed",
  "errors": [
    { "field": "deliveryDate", "message": "Delivery date cannot be in the past" }
  ]
}
```

Other errors just have a `message`.

| Code | When |
|---|---|
| 400 | Bad body, bad id, broken JSON, noon rule, past date |
| 401 | No token, wrong token, or wrong login details |
| 403 | Customer trying to change status, or opening someone else's order |
| 404 | Record not found or the URL does not exist |
| 409 | Email already registered |
| 500 | Something unexpected on the server |

## Testing

All our tests are in one Postman collection: `backend/postman/LG5-Flower-Shop-Orders.postman_collection.json`. It has 46 requests and 89 checks (including a check that public florist registration is blocked).

### Running it in Postman

1. Start the server first (`npm start`).
2. In Postman click **Import** and choose the collection file.
3. Open the collection, go to the **Variables** tab and check `baseUrl` is `http://localhost:5000`.
4. In the collection Variables tab, set `floristRegistrationKey` to the same secret configured as `FLORIST_REGISTRATION_KEY` in the backend `.env` file.
5. Click the three dots next to the collection and choose **Run collection**, then **Run**.

Run it in the given order. The login requests save the tokens, and the create requests save the bouquet and order ids, so the later requests use them. You don't need to set up an environment.

### Running it from the terminal

With the server running, open another terminal:

```bash
cd backend
npm run test:api
```

This uses Newman, which is the command line version of Postman.

### What the tests check

| Folder | What we test |
|---|---|
| 1. Auth | Register works, password is not returned, duplicate email gives 409, bad input gives 400, login gives a token, wrong password gives 401, `/me` needs a valid token |
| 2. Bouquets CRUD | 401 without token, then create, list, get, update. Bad id gives 400 and an id that doesn't exist gives 404 |
| 3. Orders CRUD | 401 without token, missing fields give 400, then create, list, get, update |
| 4. Access rule | Customer changing status gets 403, florist gets 200, a wrong status value gets 400 |
| 5. Limit rule | Order for today: 400 after 12 noon, 201 before noon |
| 6. Data rule | Yesterday's date and an old date give 400 on create, a past date on update gives 400, a date like `2026-02-30` gives 400, and the order is not changed |
| 7. Error handling | Broken JSON gives a 400 JSON error and an unknown URL gives 404 |
| 8. Cleanup | Deletes the orders and bouquet the run created |

Some notes:

- The noon test looks at the clock, so it passes at any time of day. Postman and the server should be on the same machine (or at least the same time zone) for it to be right.
- Every run makes two new test users with emails like `customer_<number>@example.com`, so you can run it again without getting "email already registered". These users stay in the database.
- The collection includes automated assertions, but the current run must be executed against your configured MongoDB database before claiming a passing result.

## Git workflow we followed

- `main` is the stable branch, nobody pushes to it directly.
- Each of us worked on our own branch, for example `feature/role-5-validation-testing`.
- We opened a pull request into `main` and someone else in the group checked it before merging.
- `.env` and real passwords are never committed. Only `.env.example` with placeholder values.
