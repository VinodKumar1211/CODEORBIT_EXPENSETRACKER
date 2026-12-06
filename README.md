<<<<<<< HEAD
# CodeOrbit_ExpenseTracker

End-to-end web app: frontend UI, Express API and JSON file storage. Amounts are in Indian rupees.

## Features
- Add, edit and delete expenses (title, amount, category, date)
- Month picker and category filter
- Monthly total with a bar for each category
- Validation and error messages on frontend and backend

## Setup
```bash
npm install
npm start          # http://localhost:3000
npm test           # API tests including summary totals
```
Data is saved in `expenses.json` (created automatically).

## Structure
```
server.js         Express API + static file server
public/           index.html, style.css, app.js (frontend)
test.js           automated API test
expenses.json     data (created on first save)
```

## API
| Method | URL | Purpose |
|---|---|---|
| GET | `/api/expenses?month=YYYY-MM&category=Food` | List, newest first |
| POST | `/api/expenses` | Create |
| PUT | `/api/expenses/:id` | Update |
| DELETE | `/api/expenses/:id` | Delete |
| GET | `/api/summary?month=YYYY-MM` | Total and totals per category |
=======
# CODEORBIT_EXPENSETRACKER
>>>>>>> 48fac6d3ac543a478803a13538a1d7f3ca5bc4f3
