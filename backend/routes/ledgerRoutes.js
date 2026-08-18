const express = require('express');
const router = express.Router();
const ledgerController = require('../controllers/ledgerController');
const authMiddleware = require('../middleware/authMiddleware');

const optionalAuth = (req, res, next) => {
    const authHeader = req.header('Authorization');
    if (authHeader) {
        return authMiddleware(req, res, next);
    }
    next();
};

router.post('/', optionalAuth, ledgerController.createLedger);
router.get('/', ledgerController.getAllLedgers);
router.get('/my-ledgers', optionalAuth, ledgerController.getUserLedgers);
router.get('/:id', ledgerController.getLedger);
router.get('/:id/search-users', optionalAuth, ledgerController.searchLedgerUsers);
router.post('/:id/members', optionalAuth, ledgerController.addMember);

module.exports = router;
