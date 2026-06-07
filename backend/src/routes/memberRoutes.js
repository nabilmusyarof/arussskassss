const express = require('express');
const router = express.Router();
const {
  getAllMembers,
  createMember,
  updateMember,
  deleteMember
} = require('../controllers/memberController');
const { authenticateToken, authorizeRole } = require('../middlewares/auth');

router.use(authenticateToken);

// All roles can view and create members
router.get('/', getAllMembers);
router.post('/', createMember);

// All roles can update members (controller handles discount update restriction)
router.put('/:id', updateMember);

// Only OWNER and ADMIN can delete members
router.delete('/:id', authorizeRole(['OWNER', 'ADMIN']), deleteMember);

module.exports = router;
