const express = require('express');
const router = express.Router();
const { getWaStatus } = require('../services/whatsappService');
const { authenticateToken, authorizeRole } = require('../middlewares/auth');

router.get('/status', authenticateToken, authorizeRole(['OWNER']), (req, res) => {
  res.json(getWaStatus());
});

module.exports = router;
