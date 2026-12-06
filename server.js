/**
 * Expense Tracker: frontend (public/), Express API and JSON file storage.
 *
 *   GET    /api/expenses?month=YYYY-MM&category=Food   list (newest first)
 *   POST   /api/expenses                                create
 *   PUT    /api/expenses/:id                            update
 *   DELETE /api/expenses/:id                            delete
 *   GET    /api/summary?month=YYYY-MM                   total + per-category totals
 */
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "expenses.json");
const CATEGORIES = ["Food", "Transport", "Shopping", "Bills", "Health", "Entertainment", "Other"];

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const read = () => { try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); } catch (e) { return []; } };
const write = (d) => fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));

function clean(body) {
  const b = body || {};
  const title = typeof b.title === "string" ? b.title.trim() : "";
  const amount = Number(b.amount);
  const date = typeof b.date === "string" ? b.date : "";
  if (!title || title.length > 80) return { error: "Title is required (up to 80 characters)." };
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) return { error: "Amount must be a number greater than 0." };
  if (!CATEGORIES.includes(b.category)) return { error: "Choose a valid category." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { error: "Enter a valid date." };
  return { value: { title, amount: Math.round(amount * 100) / 100, category: b.category, date } };
}
function filtered(query) {
  let list = read();
  if (query.month) list = list.filter((e) => e.date.startsWith(String(query.month)));
  if (query.category) list = list.filter((e) => e.category === query.category);
  return list;
}

app.get("/api/categories", (req, res) => res.json(CATEGORIES));

app.get("/api/expenses", (req, res) => {
  const list = filtered(req.query).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  res.json(list);
});

app.post("/api/expenses", (req, res) => {
  const { value, error } = clean(req.body);
  if (error) return res.status(400).json({ error });
  const list = read();
  const expense = { id: list.reduce((m, e) => Math.max(m, e.id), 0) + 1, ...value };
  list.push(expense);
  write(list);
  res.status(201).json(expense);
});

app.put("/api/expenses/:id", (req, res) => {
  const { value, error } = clean(req.body);
  if (error) return res.status(400).json({ error });
  const list = read();
  const expense = list.find((e) => e.id === Number(req.params.id));
  if (!expense) return res.status(404).json({ error: "Expense not found." });
  Object.assign(expense, value);
  write(list);
  res.json(expense);
});

app.delete("/api/expenses/:id", (req, res) => {
  const list = read();
  const i = list.findIndex((e) => e.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ error: "Expense not found." });
  list.splice(i, 1);
  write(list);
  res.json({ message: "Expense deleted." });
});

app.get("/api/summary", (req, res) => {
  const list = filtered({ month: req.query.month });
  const byCategory = {};
  let total = 0;
  list.forEach((e) => { byCategory[e.category] = (byCategory[e.category] || 0) + e.amount; total += e.amount; });
  const round = (n) => Math.round(n * 100) / 100;
  Object.keys(byCategory).forEach((k) => (byCategory[k] = round(byCategory[k])));
  res.json({ total: round(total), count: list.length, byCategory });
});

app.use("/api", (req, res) => res.status(404).json({ error: "Route not found." }));
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) return res.status(400).json({ error: "Invalid JSON in request body." });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

if (require.main === module) app.listen(PORT, () => console.log(`Expense tracker running at http://localhost:${PORT}`));
module.exports = app;
