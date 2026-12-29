# Slicebox: Pizza Delivery App

Oasis Infobyte internship (OIBSIP), Web Development and Designing, Level 3, Task 1.

A full-stack pizza ordering app. Customers choose a ready-made pizza or build their own, pay through Razorpay test mode and follow the order live. Admins manage stock and orders from a separate login.

## Features

**Customer**
- Registration with an email verification link
- Login with JWT, and password reset by email link
- Dashboard of available pizzas
- Pizza builder: base, sauce, cheese, then any number of vegetables, with a live drawing of the pizza
- Order summary with quantities and delivery details before payment
- Razorpay checkout in test mode
- Live order status: Order Received, In Kitchen, Sent to Delivery

**Admin**
- Separate login at `/admin/login`. Admin accounts cannot be made through registration.
- Inventory of bases, sauces, cheeses and vegetables
- Stock reduced automatically after each paid order, and editable by hand
- Scheduled low-stock email, with a threshold for each item
- Order panel where new orders appear live and each status can be changed

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React, React Router, Axios, Vite |
| Backend | Node.js, Express, Socket.IO, node-cron, Nodemailer |
| Database | MongoDB with Mongoose |
| Payment | Razorpay (test mode) |

## Run it

You need Node.js 22 or newer and a MongoDB database (Atlas or local).

**1. Backend**

```
cd backend
npm install
```

Copy `.env.example` to `.env` and fill it in. Then add the menu, stock and admin account, and start the server:

```
npm run seed
npm run dev
```

**2. Frontend**, in a second terminal

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 for customers and http://localhost:5173/admin/login for the admin.

### Settings in `backend/.env`

| Setting | Meaning |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random text that signs login tokens |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin account made by `npm run seed` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Test keys from the Razorpay dashboard. Turn on automatic capture there. |
| `PAYMENT_MODE` | `razorpay`, or `mock` for a simulated payment window while developing |
| `SMTP_*`, `EMAIL_FROM` | Email account. While `SMTP_HOST` is empty, emails are printed in the backend terminal. |
| `STOCK_CHECK_CRON`, `STOCK_ALERT_EMAIL` | How often stock is checked, and who is told |

## Tests

The API tests need a MongoDB they can empty. The default is `mongodb://127.0.0.1:27017/pizza_delivery_test`. Set `TEST_MONGO_URI` to use another one. Its name must end in `_test`.

```
cd backend
npm test
```

## How it works

- **Payment:** the server works out the price, creates the Razorpay order and checks the payment signature. Only then does the order reach the kitchen.
- **Stock:** each ingredient is reduced in one atomic update and never goes below zero. If something runs out while a customer is paying, the order is flagged for the admin.
- **Live status:** the server sends changes over Socket.IO, only to the customer who owns the order and to admins.
- **Low stock:** a scheduled job emails about each item once, and again only after it has been restocked and runs low again.

## Screenshots

| | |
|---|---|
| ![Menu](screenshots/05-pizza-menu.png) | ![Pizza builder](screenshots/06-pizza-builder.png) |
| ![Order summary](screenshots/07-order-summary.png) | ![Live order status](screenshots/10-live-order-status.png) |
| ![Admin orders](screenshots/09-admin-orders.png) | ![Admin inventory](screenshots/11-admin-inventory.png) |

More are in the [screenshots](screenshots) folder.

### Taking your own screenshots

Run the app, open it in the browser at 100% zoom and press `Windows + Shift + S`. Save each picture in `screenshots` under the same name as the one it replaces, so the links above keep working. Use a test account, and never show `.env`, passwords or API keys. A picture of the Razorpay test window is worth adding, because the ones here do not include it.

New to the code? Start with [CHANGES.md](CHANGES.md), which explains each part in simple English.
