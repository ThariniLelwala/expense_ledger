const express = require('express');
const router = express.Router();
const ledgerController = require('../controllers/ledgerController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/', authMiddleware, ledgerController.createLedger);
router.get('/my-ledgers', authMiddleware, ledgerController.getUserLedgers);
router.get('/:id', authMiddleware, ledgerController.getLedger);
router.get('/:id/search-users', authMiddleware, ledgerController.searchLedgerUsers);
router.post('/:id/members', authMiddleware, ledgerController.addMember);

module.exports = router;
