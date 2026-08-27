const express = require('express');
const router = express.Router();
const guestController = require('../controllers/guestController');
const createRateLimiter = require('../middleware/rateLimiter');

// Rate limiters
const guestReadLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 120, // 120 requests per 15 minutes
    message: 'Too many requests to guest workspace. Please slow down.'
});

const guestExpenseLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30, // 30 expense submissions per 15 minutes
    message: 'Too many expense submissions. Please wait a few minutes before trying again.'
});

// Guest trip view endpoint
router.get('/:token', guestReadLimiter, guestController.getGuestLedger);

// Guest expense submission endpoint
router.post('/:token/expenses', guestExpenseLimiter, guestController.createGuestExpense);

module.exports = router;
