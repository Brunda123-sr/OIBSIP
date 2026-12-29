# What changed, in simple English

This guide compares the first version of the project (register, login, a protected dashboard and logout) with the app as it is now.

## What was kept

React, Express, MongoDB, Mongoose, JWT and bcrypt are all still used. The register, login and profile addresses, the token in `sessionStorage` and the `protect` middleware still do the same jobs.

## Files that were edited

| File | What changed and why |
|---|---|
| `backend/server.js` | It now only starts things. The routes moved to `app.js`, so tests can load them without starting the real server. |
| `backend/controllers/authController.js` | The checks and password hashing are the same. Verification, password reset and admin login were added. Registering no longer logs you in, because the email must be verified first. |
| `backend/models/User.js` | New fields for the email links, and a number that ends old logins after a password reset. |
| `backend/middleware/authMiddleware.js` | `protect` also checks that number. `requireRole` is new and keeps customers out of admin pages. |
| `frontend/src/pages/Login.jsx`, `Register.jsx` | Shorter, because shared form code moved to `useForm.js` and `FormField.jsx`. The form now asks for 8 characters, like the server. It used to accept 6. |
| `frontend/src/pages/Dashboard.jsx` | Now shows pizzas and orders. Your profile details moved to their own page, `Profile.jsx`. |
| `frontend/src/App.css`, `index.css` | New colours and layout for a pizza shop. |

The folders also moved into `WebDev-L3-PizzaDelivery`, as the task list asks.

Accounts made with the first version still work, but must verify their email once. The login page offers to send the link.

## New features

### Email verification
When you register, the server makes a long random code and emails it to you inside a link. Opening the link proves the email is yours. The database stores only a hash of the code, which is a scrambled copy that cannot be turned back.
Look at: `authController.js`, `emailService.js`, `VerifyEmail.jsx`

### Forgot password
This works the same way, but the link lasts 30 minutes and lets you choose a new password. The page gives the same answer for every email, so strangers cannot find out who has an account.
Look at: `authController.js`, `ForgotPassword.jsx`, `ResetPassword.jsx`

### Menu and pizza builder
Every ingredient is one record in the database with a price and a stock number. A ready-made pizza is a list of ingredients. The builder asks for a base, a sauce, a cheese and then vegetables, and keeps your choices in React state.
Look at: `InventoryItem.js`, `Pizza.js`, `PizzaBuilder.jsx`, `PizzaArt.jsx`

### Order summary
The cart remembers ingredient ids and quantities. The page shows the total, but the server works it out again, because anyone can change numbers in their own browser.
Look at: `CartContext.jsx`, `OrderSummary.jsx`, `orderController.js`

### Razorpay payment
1. The server saves an unpaid order and asks Razorpay for a payment order.
2. The browser opens the Razorpay window.
3. After payment, Razorpay gives the browser a signature.
4. The server checks the signature with the secret key. Only then is the order marked as paid.

Look at: `paymentService.js`, `razorpay.js`, `PaymentContext.jsx`

### Stock
When an order is paid, each ingredient goes down by the number of pizzas. Paying twice by accident cannot reduce it twice. If something runs out while a customer is paying, the admin sees a warning on that order.
Look at: `stockService.js`, `AdminInventory.jsx`

### Low-stock emails
`node-cron` runs a check every 5 minutes. If an item is below its threshold, the admin gets an email. Each item is reported once until it is restocked.
Look at: `stockAlertJob.js`, `stockService.js`

### Live order status
Socket.IO keeps a connection open between the browser and the server. When the admin changes a status, the server sends it straight to that customer, so nobody has to refresh.
Look at: `socketService.js`, `useLiveUpdates.js`, `AdminOrders.jsx`

### Admin login
Admins log in at `/admin/login`. Registration always makes a customer. An admin account is made only by `npm run seed`, using the email and password in `.env`.
Look at: `scripts/seed.js`, `adminRoutes.js`, `AdminLogin.jsx`

## Secrets

Passwords and keys live in `backend/.env`. `.gitignore` tells Git to skip that file. `.env.example` lists the names of the settings without real values.
