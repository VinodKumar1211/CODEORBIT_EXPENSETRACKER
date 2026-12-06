// End-to-end API test: node test.js
const assert = require("assert");
const os = require("os");
const path = require("path");
process.env.DATA_FILE = path.join(os.tmpdir(), `expenses-test-${Date.now()}.json`);
const app = require("./server");

const server = app.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const call = async (method, url, body) => {
    const res = await fetch(base + url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, body: await res.json() };
  };
  try {
    let r = await call("POST", "/api/expenses", { title: "Lunch", amount: "250.50", category: "Food", date: "2026-11-03" });
    assert.strictEqual(r.status, 201); const id = r.body.id; assert.strictEqual(r.body.amount, 250.5);
    await call("POST", "/api/expenses", { title: "Metro", amount: 60, category: "Transport", date: "2026-11-04" });
    await call("POST", "/api/expenses", { title: "Dinner", amount: 400, category: "Food", date: "2026-10-30" });
    r = await call("POST", "/api/expenses", { title: "", amount: 5, category: "Food", date: "2026-11-03" }); assert.strictEqual(r.status, 400);
    r = await call("POST", "/api/expenses", { title: "x", amount: -5, category: "Food", date: "2026-11-03" }); assert.strictEqual(r.status, 400);
    r = await call("POST", "/api/expenses", { title: "x", amount: 5, category: "Nope", date: "2026-11-03" }); assert.strictEqual(r.status, 400);
    r = await call("POST", "/api/expenses", { title: "x", amount: 5, category: "Food", date: "tomorrow" }); assert.strictEqual(r.status, 400);
    r = await call("GET", "/api/expenses"); assert.strictEqual(r.body.length, 3); assert.strictEqual(r.body[0].title, "Metro");
    r = await call("GET", "/api/expenses?month=2026-11"); assert.strictEqual(r.body.length, 2);
    r = await call("GET", "/api/expenses?month=2026-11&category=Food"); assert.strictEqual(r.body.length, 1);
    r = await call("GET", "/api/summary?month=2026-11");
    assert.strictEqual(r.body.total, 310.5); assert.strictEqual(r.body.byCategory.Food, 250.5);
    r = await call("PUT", `/api/expenses/${id}`, { title: "Lunch", amount: 300, category: "Food", date: "2026-11-03" }); assert.strictEqual(r.body.amount, 300);
    r = await call("DELETE", `/api/expenses/${id}`); assert.strictEqual(r.status, 200);
    r = await call("DELETE", `/api/expenses/${id}`); assert.strictEqual(r.status, 404);
    console.log("All Expense Tracker tests passed.");
  } catch (e) { console.error("TEST FAILED:", e.message); process.exitCode = 1; }
  finally { server.close(); }
});
