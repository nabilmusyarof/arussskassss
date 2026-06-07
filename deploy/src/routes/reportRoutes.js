const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticateToken, authorizeRole } = require('../middlewares/auth');

router.get('/monthly', authenticateToken, authorizeRole(['OWNER', 'ADMIN', 'INVESTOR']), reportController.getMonthlyReport);
router.get('/dashboard', authenticateToken, authorizeRole(['OWNER', 'ADMIN', 'INVESTOR']), reportController.getDashboardMetrics);
module.exports = router;
