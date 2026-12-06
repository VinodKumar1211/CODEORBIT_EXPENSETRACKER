const $ = (id) => document.getElementById(id);
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
let editingId = null;

async function api(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  } catch (e) {
    throw new Error("Cannot reach the server. Is it running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); // local date, not UTC
  return d.toISOString().slice(0, 10);
}

async function init() {
  $("month").value = todayISO().slice(0, 7);
  $("date").value = todayISO();
  try {
    const cats = await api("/api/categories");
    cats.forEach((c) => {
      $("category").add(new Option(c, c));
      $("filterCat").add(new Option(c, c));
    });
  } catch (err) {
    $("listMsg").textContent = err.message;
  }
  refresh();
}

async function refresh() {
  const month = $("month").value;
  const cat = $("filterCat").value;
  try {
    const qs = new URLSearchParams();
    if (month) qs.set("month", month);
    if (cat) qs.set("category", cat);
    const [list, summary] = await Promise.all([
      api("/api/expenses?" + qs),
      api("/api/summary" + (month ? "?month=" + month : "")),
    ]);
    $("listMsg").textContent = "";
    renderList(list, Boolean(cat));
    renderSummary(summary);
  } catch (err) {
    $("listMsg").textContent = err.message;
  }
}

function renderSummary(s) {
  $("total").textContent = money.format(s.total);
  $("countText").textContent = s.count ? `${s.count} expense${s.count === 1 ? "" : "s"}` : "No expenses in this month";
  const bars = $("bars");
  bars.innerHTML = "";
  Object.entries(s.byCategory).sort((a, b) => b[1] - a[1]).forEach(([cat, amount]) => {
    const li = document.createElement("li");
    const line = document.createElement("div");
    line.className = "line";
    const name = document.createElement("span"); name.textContent = cat;
    const val = document.createElement("span"); val.textContent = money.format(amount);
    line.append(name, val);
    const track = document.createElement("div");
    track.className = "track";
    const fill = document.createElement("i");
    fill.style.width = (amount / s.total) * 100 + "%";
    track.appendChild(fill);
    li.append(line, track);
    bars.appendChild(li);
  });
}

function renderList(list, filtered) {
  const body = $("rows");
  body.innerHTML = "";
  list.forEach((e) => {
    const tr = document.createElement("tr");
    const cells = [e.date, e.title, e.category];
    cells.forEach((text) => { const td = document.createElement("td"); td.textContent = text; tr.appendChild(td); });
    const amt = document.createElement("td"); amt.className = "num"; amt.textContent = money.format(e.amount); tr.appendChild(amt);
    const actions = document.createElement("td"); actions.className = "actions";
    actions.append(btn("Edit", "act", () => startEdit(e)), btn("Delete", "act del", () => remove(e)));
    tr.appendChild(actions);
    body.appendChild(tr);
  });
  $("empty").hidden = list.length > 0;
  $("empty").textContent = filtered ? "No expenses in this category for the month." : "No expenses this month. Add one using the form.";
}
function btn(label, cls, fn) {
  const b = document.createElement("button");
  b.type = "button"; b.className = cls; b.textContent = label; b.addEventListener("click", fn);
  return b;
}

$("form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  $("formMsg").textContent = "";
  const payload = { title: $("title").value, amount: $("amount").value, category: $("category").value, date: $("date").value };
  $("saveBtn").disabled = true;
  try {
    if (editingId) await api("/api/expenses/" + editingId, { method: "PUT", body: JSON.stringify(payload) });
    else await api("/api/expenses", { method: "POST", body: JSON.stringify(payload) });
    // Jump to the month of the saved expense so the person sees it right away.
    $("month").value = payload.date.slice(0, 7);
    resetForm();
    refresh();
  } catch (err) {
    $("formMsg").textContent = err.message;
  } finally {
    $("saveBtn").disabled = false;
  }
});

function startEdit(e) {
  editingId = e.id;
  $("title").value = e.title; $("amount").value = e.amount; $("category").value = e.category; $("date").value = e.date;
  $("formTitle").textContent = "Edit expense";
  $("saveBtn").textContent = "Save changes";
  $("cancelBtn").hidden = false;
  $("title").focus();
}
function resetForm() {
  editingId = null;
  $("form").reset();
  $("date").value = todayISO();
  $("formTitle").textContent = "Add expense";
  $("saveBtn").textContent = "Add expense";
  $("cancelBtn").hidden = true;
}
$("cancelBtn").addEventListener("click", () => { resetForm(); $("formMsg").textContent = ""; });

async function remove(e) {
  if (!confirm(`Delete "${e.title}"? This cannot be undone.`)) return;
  try {
    await api("/api/expenses/" + e.id, { method: "DELETE" });
    if (editingId === e.id) resetForm();
    refresh();
  } catch (err) {
    $("listMsg").textContent = err.message;
  }
}

$("month").addEventListener("change", refresh);
$("filterCat").addEventListener("change", refresh);
init();
