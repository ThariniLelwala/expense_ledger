const express = require('express');
const router = express.Router({ mergeParams: true }); // to access ledger_id
const expenseController = require('../controllers/expenseController');

router.post('/', expenseController.createExpense);
router.get('/', expenseController.getLedgerExpenses);
router.get('/settlements', expenseController.getSettlements);

module.exports = router;
