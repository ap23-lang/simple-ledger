"use strict";

const openingBalance = 100_000;
const dayOne = "2026-12-01";

const initialChecks = [
  { date: dayOne, payee: "Cedar Office Supply", category: "Office supplies", checkNumber: "101", cents: -10_000 },
  { date: dayOne, payee: "Juniper Printing", category: "Printing", checkNumber: "102", cents: -4_000 },
];

const initialBankActivity = [
  { payee: "Cedar Office Supply", category: "Office supplies", checkNumber: "101", cents: -10_000 },
  { payee: "Harbor Market", category: "Office expenses", checkNumber: null, cents: -2_000 },
];

function startingState() {
  return {
    date: dayOne,
    ledger: initialChecks.map((check) => ({ ...check })),
    bankFeed: [],
    pendingBankActivity: initialBankActivity.map((entry) => ({ ...entry })),
  };
}

let state = startingState();

function importNextDay() {
  if (state.pendingBankActivity.length === 0) return 0;

  const nextDate = new Date(state.date);
  nextDate.setUTCDate(nextDate.getUTCDate() + 1);
  state.date = nextDate.toISOString().slice(0, 10);

  const arrivals = state.pendingBankActivity.map((entry) => ({ ...entry, date: state.date }));
  state.pendingBankActivity = [];
  state.bankFeed.push(...arrivals);
  state.ledger.push(...arrivals.map((entry) => ({ ...entry })));
  return arrivals.length;
}

function balance(entries) {
  return entries.reduce((total, entry) => total + entry.cents, openingBalance);
}

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const longDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const money = (cents) => currency.format(cents / 100);
const byId = (id) => document.getElementById(id);

const form = byId("check-form");
const writeButton = byId("write-check");
const importButton = byId("import");
const activity = byId("activity");
const formError = byId("form-error");

function renderRows(body, entries) {
  body.replaceChildren();

  for (const entry of entries) {
    const row = body.insertRow();
    const [year, month, day] = entry.date.split("-");
    const values = [[month, day, year].join("/"), entry.checkNumber ?? "—", entry.payee, entry.category];

    for (const value of values) row.insertCell().textContent = value;

    const amount = row.insertCell();
    amount.className = "amount";
    amount.textContent = money(entry.cents);
  }
}

function render(message) {
  const bankBalance = balance(state.bankFeed);
  const bookBalance = balance(state.ledger);
  byId("bank-balance").textContent = money(bankBalance);
  byId("book-balance").textContent = money(bookBalance);

  const difference = Math.abs(bankBalance - bookBalance);
  const checkNumbers = state.ledger.map((entry) => entry.checkNumber).filter(Boolean);
  const needsReview = new Set(checkNumbers).size < checkNumbers.length;
  const balanceNote = byId("balance-note");
  balanceNote.hidden = difference === 0 && !needsReview;
  balanceNote.classList.toggle("needs-review", needsReview);
  balanceNote.textContent = needsReview
    ? "Review the " + money(difference) + " difference between bank and book balances."
    : "Bank and book balances differ by " + money(difference) + ".";

  renderRows(byId("transaction-rows"), state.ledger);
  importButton.disabled = state.pendingBankActivity.length === 0;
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
  } else if (state.ledger.some((entry) => entry.checkNumber === checkNumber)) {
    error = "Check #" + checkNumber + " already exists. Enter a different check number.";
  }

  if (error) {
    formError.textContent = error;
    formError.hidden = false;
    return;
  }

  const check = { payee, category, checkNumber, cents: -cents };
  state.ledger.push({ ...check, date: state.date });
  state.pendingBankActivity.push(check);
  setFormOpen(false);
  writeButton.focus();
  render("Check #" + checkNumber + " was recorded. Its bank withdrawal will arrive with the next import.");
});

importButton.addEventListener("click", () => {
  const count = importNextDay();
  if (count === 0) return;

  const transaction = count === 1 ? " bank transaction" : " bank transactions";
  render("Imported " + count + transaction + " for " + longDate.format(new Date(state.date)) + ".");
});

byId("reset").addEventListener("click", () => {
  state = startingState();
  setFormOpen(false);
  render("Demo reset to Dec 1, 2026.");
});

render("Activity through Dec 1, 2026.");
