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
    ledger: initialChecks.map((check) => ({ ...check, status: "Outstanding" })),
    bankFeed: [],
    reconciliationExceptions: [],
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
  for (const entry of arrivals) {
    if (entry.checkNumber == null) {
      state.ledger.push({ ...entry });
      continue;
    }

    const check = state.ledger.find((item) => item.checkNumber === entry.checkNumber);
    if (!check) {
      state.reconciliationExceptions.push(`Check #${entry.checkNumber}: unmatched bank check (${money(entry.cents)}).`);
    } else if (check.status === "Cleared" || check.status === "Needs Review") {
      check.status = "Needs Review";
      state.reconciliationExceptions.push(`Check #${entry.checkNumber}: additional bank activity (${money(entry.cents)}); review required.`);
    } else if (check.cents === entry.cents) {
      check.status = "Cleared";
    } else {
      check.status = "Needs Review";
      state.reconciliationExceptions.push(`Check #${entry.checkNumber}: ledger ${money(check.cents)}, bank ${money(entry.cents)}, difference ${money(Math.abs(entry.cents - check.cents))}.`);
    }
  }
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
const nextStep = byId("next-step");
const formError = byId("form-error");

function renderRows(body, entries) {
  body.replaceChildren();

  for (const entry of entries) {
    const row = body.insertRow();
    const [year, month, day] = entry.date.split("-");
    const values = [[month, day, year].join("/"), entry.checkNumber ?? "—", entry.payee, entry.category, entry.status ?? "—"];

    for (const value of values) row.insertCell().textContent = value;

    const amount = row.insertCell();
    amount.className = "amount";
    amount.textContent = money(entry.cents);
  }
}

function renderNextStep() {
  if (!form.hidden) {
    nextStep.textContent = "Enter the check details, then select Save check.";
  } else if (state.pendingBankActivity.length > 0) {
    nextStep.textContent = "Select Import next day to bring in the next day's bank activity.";
  } else {
    nextStep.textContent = "Select Write check to add a check for the next import.";
  }
}

function render(message) {
  const bankBalance = balance(state.bankFeed);
  const bookBalance = balance(state.ledger);
  byId("bank-balance").textContent = money(bankBalance);
  byId("book-balance").textContent = money(bookBalance);

  renderRows(byId("transaction-rows"), state.ledger);
  importButton.disabled = state.pendingBankActivity.length === 0;
  activity.textContent = message;
  byId("reconciliation-notice").textContent = state.reconciliationExceptions.length
    ? "Reconciliation review: " + state.reconciliationExceptions.join(" ")
    : "";
  renderNextStep();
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

  renderNextStep();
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
  } else if ([...state.ledger, ...state.bankFeed].some((entry) => entry.checkNumber === checkNumber)) {
    error = "Check #" + checkNumber + " already exists. Enter a different check number.";
  }

  if (error) {
    formError.textContent = error;
    formError.hidden = false;
    return;
  }

  const check = { payee, category, checkNumber, cents: -cents };
  state.ledger.push({ ...check, date: state.date, status: "Outstanding" });
  state.pendingBankActivity.push(check);
  setFormOpen(false);
  writeButton.focus();
  render("Check #" + checkNumber + " was recorded.");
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
