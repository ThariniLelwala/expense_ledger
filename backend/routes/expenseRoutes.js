const express = require('express');
const router = express.Router({ mergeParams: true }); // to access ledger_id
const expenseController = require('../controllers/expenseController');
const authMiddleware = require('../middleware/authMiddleware');

const optionalAuth = (req, res, next) => {
    const authHeader = req.header('Authorization');
    if (authHeader) {
        return authMiddleware(req, res, next);
    }
    next();
};

router.post('/', optionalAuth, expenseController.createExpense);
router.get('/', optionalAuth, expenseController.getLedgerExpenses);
router.get('/my-expenses', authMiddleware, expenseController.getMyExpenses);
router.get('/settlements', expenseController.getSettlements);
router.get('/my-summary', authMiddleware, expenseController.getMySummary);

module.exports = router;
