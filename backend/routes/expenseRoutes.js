const express = require('express');
const router = express.Router({ mergeParams: true }); // to access ledger_id
const expenseController = require('../controllers/expenseController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/', authMiddleware, expenseController.createExpense);
router.get('/', authMiddleware, expenseController.getLedgerExpenses);
router.get('/my-expenses', authMiddleware, expenseController.getMyExpenses);
router.get('/settlements', authMiddleware, expenseController.getSettlements);
router.get('/my-summary', authMiddleware, expenseController.getMySummary);

module.exports = router;
