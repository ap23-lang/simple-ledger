# Simple Ledger

A short Customer Support exercise for a single checking account. Budget about 60 minutes for the take-home portion.

## Customer ticket

> We write checks to vendors and import our bank activity every morning. After the latest import, the same payment seems to show up twice in our books. How can I tell which checks have cleared and which are still outstanding? Which balance should I use?

## Open the starter

Clone or download this repository and open `index.html` in a browser. The app uses plain HTML, CSS, and JavaScript and works offline. Changes take effect when you reload. **Reset demo** restores the starting scenario.

## Reproduce the issue

1. Open the ledger. The account started with $1,000.00. Two checks have already been written, so the bank balance is $1,000.00 and the book balance is $860.00.
2. Click **Import next day**. The simulated bank feed contains the $100.00 withdrawal for check #101 and a separate $20.00 card purchase. Payees and categories are already filled in.
3. In **Transactions**, check #101 appears twice. The bank balance is now $880.00 and the starter's book balance is $740.00. Check #102 for $40.00 has yet to clear.

You can also write your own check. It appears in **Transactions** as soon as you save it. The next import includes its bank withdrawal with the same check number, payee, category, and amount.

## Your task

Update the starter so the customer can tell which checks have cleared and trust the book balance. The workflow can match a check automatically or let the user confirm a match.

- Keep check #101 as one $100.00 payment in the ledger and show it as **Cleared** once matched to the bank withdrawal.
- Keep check #102 visible as **Outstanding** and record the $20.00 card purchase once.
- After the import and any matching step, show a bank balance of **$880.00** and a book balance of **$840.00**. A newly written check affects the book balance immediately and the bank balance when the withdrawal posts at the bank.

Use the starting scenario to verify the balances, and try the same workflow with a new check. The starter keeps state in the current page, so you can use **Reset demo** to repeat the scenario. `app.js` holds the sample data, import, balances, and rendering.

## Submit and demo

Send your code changes and a short English reply to the customer. In the reply, explain the duplicate payment, what your change does, and why the balances still differ by $40.00 after the fix. At the interview, walk through the same import in your updated app and show how you verified the two check statuses and balances.
