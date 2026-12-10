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
- JWT for login authentication (Role 2)

## Team and responsibilities

| Member | Assigned role | Main responsibility |
|---|---|---|
| Venkatesh | Role 1 | Server setup, MongoDB connection, environment configuration, User model, registration API and password hashing |
| S Dheeraj Kumar | Role 2 | Login API and JWT token generation |
| Tedla Jeevan Kumar | Role 3 | Authentication middleware and florist-only permission for updating order status |
| Puvvula Hitesh Sai | Role 4 | Bouquet and order CRUD operations, including the same-day noon closing rule |
| Sai Charan Kattempudi | Role 5 | Validation, error handling, Postman testing, README/documentation and delivery-date validation (no past dates) |

## Planned project structure

```text
LG5-Flower-Shop-Orders/
├── .github/
│   └── pull_request_template.md
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   │   ├── registerController.js
│   │   │   ├── loginController.js
│   │   │   ├── bouquetController.js
│   │   │   └── orderController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Bouquet.js
│   │   │   └── Order.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── bouquetRoutes.js
│   │   │   └── orderRoutes.js
│   │   ├── validators/requestValidators.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── .gitignore
├── CONTRIBUTING.md
└── README.md
```

This is the planned structure. Files will be implemented by the assigned members as development progresses.

## Getting started

### Requirements

- Node.js and npm
- A MongoDB database (local MongoDB or MongoDB Atlas)
- Git

### Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/Venkat9757/LG5-Flower-Shop-Orders.git
   cd LG5-Flower-Shop-Orders
   ```

2. Go into the backend folder:
   ```bash
   cd backend
   ```

3. Install dependencies after the backend `package.json` is created:
   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env` and fill in your own local values.

5. Start the server using the script documented in `backend/package.json`.

> The application is currently at its initial setup stage. Run instructions will be updated when the server and package scripts are implemented.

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
