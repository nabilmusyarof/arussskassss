const express = require('express');
const router = express.Router();
const transactionController = require('../controllers/transactionController');
const { authenticateToken } = require('../middlewares/auth');

router.post('/income', authenticateToken, transactionController.addIncome);
router.post('/income/bulk', authenticateToken, transactionController.addBulkIncome);
router.post('/expense', authenticateToken, transactionController.addExpense);
router.get('/recent', authenticateToken, transactionController.getRecentTransactions);
router.get('/daily-summary', authenticateToken, transactionController.getDailySummary);
router.post('/reconcile', authenticateToken, transactionController.reconcileDaily);
router.post('/send-receipt-wa', authenticateToken, transactionController.sendReceiptWa);

module.exports = router;
