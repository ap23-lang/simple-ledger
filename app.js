"use strict";

const openingBalance = 100_000;
const dayOne = "2026-12-01";
const dayTwo = "2026-12-02";

const initialChecks = [
  { date: dayOne, payee: "Cedar Office Supply", category: "Office supplies", checkNumber: "101", cents: -10_000, source: "Check" },
  { date: dayOne, payee: "Juniper Printing", category: "Printing", checkNumber: "102", cents: -4_000, source: "Check" },
];

const nextDayFeed = [
  { date: dayTwo, payee: "Cedar Office Supply", category: "Office supplies", checkNumber: "101", cents: -10_000, source: "Bank feed" },
  { date: dayTwo, payee: "Harbor Market", category: "Office expenses", checkNumber: null, cents: -2_000, source: "Bank feed" },
];

function startingState() {
  return { ledger: initialChecks.map((check) => ({ ...check })), bankFeed: [] };
}

let state = startingState();

function importNextDay() {
  if (state.bankFeed.length > 0) return;

  state.bankFeed = nextDayFeed.map((entry) => ({ ...entry }));
  state.ledger.push(...state.bankFeed.map((entry) => ({ ...entry })));
}

function balance(entries) {
  return entries.reduce((total, entry) => total + entry.cents, openingBalance);
}

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (cents) => currency.format(cents / 100);
const byId = (id) => document.getElementById(id);

const form = byId("check-form");
const writeButton = byId("write-check");
const importButton = byId("import");
const activity = byId("activity");
const formError = byId("form-error");

function renderRows(body, entries, showSource) {
  body.replaceChildren();

  for (const entry of entries) {
    const row = body.insertRow();
    const [year, month, day] = entry.date.split("-");
    const reference = entry.checkNumber ? "#" + entry.checkNumber : "Card purchase";
    const values = [[month, day, year].join("/"), entry.payee, entry.category, reference];

    if (showSource) values.push(entry.source);
    for (const value of values) row.insertCell().textContent = value;

    const amount = row.insertCell();
    amount.className = "amount";
    amount.textContent = money(entry.cents);
  }
}

function render(message) {
  const imported = state.bankFeed.length > 0;
  byId("bank-balance").textContent = money(balance(state.bankFeed));
  byId("book-balance").textContent = money(balance(state.ledger));
  renderRows(byId("ledger-rows"), state.ledger, true);
  renderRows(byId("feed-rows"), state.bankFeed, false);

  importButton.disabled = imported;
  byId("feed-table").hidden = !imported;
  byId("feed-empty").hidden = imported;
  activity.textContent = message;
}

function setFormOpen(open) {
  form.hidden = !open;
  writeButton.setAttribute("aria-expanded", String(open));
  formError.hidden = true;

  if (open) {
    form.elements.checkNumber.focus();
  } else {
    form.reset();
  }
}

writeButton.addEventListener("click", () => setFormOpen(form.hidden));
byId("cancel-check").addEventListener("click", () => {
  setFormOpen(false);
  writeButton.focus();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const fields = new FormData(form);
  const checkNumber = fields.get("checkNumber");
  const payee = fields.get("payee").trim();
  const category = fields.get("category").trim();
  const [dollars, fraction = ""] = fields.get("amount").split(".");
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));

  let error = "";
  if (!payee || !category || cents <= 0) {
    error = "Enter a payee, a category, and an amount greater than zero.";
  } else if (state.ledger.some((entry) => entry.source === "Check" && entry.checkNumber === checkNumber)) {
    error = "Check #" + checkNumber + " already exists. Enter a different check number.";
  }

  if (error) {
    formError.textContent = error;
    formError.hidden = false;
    return;
  }

  const date = state.bankFeed.length > 0 ? dayTwo : dayOne;
  state.ledger.push({ date, payee, category, checkNumber, cents: -cents, source: "Check" });
  setFormOpen(false);
  writeButton.focus();
  render("Check #" + checkNumber + " was recorded.");
});

importButton.addEventListener("click", () => {
  importNextDay();
  render("Imported " + state.bankFeed.length + " bank transactions for Dec 2, 2026.");
});

byId("reset").addEventListener("click", () => {
  state = startingState();
  setFormOpen(false);
  render("Demo reset to Dec 1, 2026.");
});

render("Activity through Dec 1, 2026.");
