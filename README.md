# Event-Based Expense Ledger & Custom Cash Contribution Splitter

A highly modular full-stack application that manages multi-day group ledgers, participants, custom out-of-pocket cash payments, and partial/sub-group itemized expenses with an automated debt-simplification engine.

## Prerequisites

- Node.js (v18+)
- PostgreSQL

## Setup & Installation

1. **Install dependencies:**
   In the root directory, run:
   ```bash
   npm run install:all
   ```

2. **Database Setup:**
   - Ensure PostgreSQL is running.
   - Create a database named `expense_ledger`.
   - Run the schema file:
     ```bash
     psql -U postgres -d expense_ledger -f backend/models/schema.sql
     ```
   - Update `backend/.env` if your database credentials differ from the defaults.

3. **Start the Application:**
   From the root directory, run:
   ```bash
   npm run dev
   ```
   This will start both the Express backend (on port 5000) and the Vite/React frontend (usually on port 5173).

## Features

- **Ledger Hub**: Create events and add members.
- **Selective Expense Splits**: Add an expense and select a specific sub-group of members who are responsible for it.
- **Debt Simplification**: Automatically calculates net balances and provides instructions on who pays whom.
- **Member Specific Detail View**: View all transactions involving a specific member.
