const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');
const { authenticateToken, authorizeRole } = require('../middlewares/auth');

router.get('/', authenticateToken, stockController.getAllProducts);
router.post('/', authenticateToken, authorizeRole(['OWNER', 'ADMIN']), stockController.createProduct);
router.put('/:id', authenticateToken, authorizeRole(['OWNER', 'ADMIN']), stockController.updateProduct);
router.delete('/:id', authenticateToken, authorizeRole(['OWNER', 'ADMIN']), stockController.deleteProduct);

module.exports = router;
