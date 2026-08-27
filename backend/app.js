const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const ledgerRoutes = require('./routes/ledgerRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const guestRoutes = require('./routes/guestRoutes');
const errorHandler = require('./middleware/errorMiddleware');

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ledgers', ledgerRoutes);
app.use('/api/ledgers/:ledger_id/expenses', expenseRoutes);
app.use('/api/guest', guestRoutes);

// Centralized error handler middleware (must be registered last)
app.use(errorHandler);

module.exports = app;
