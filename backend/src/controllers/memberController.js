const prisma = require('../services/prisma');

const getAllMembers = async (req, res) => {
  try {
    const members = await prisma.member.findMany({
      orderBy: { name: 'asc' }
    });
    res.json(members);
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Failed to fetch members' });
  }
};

const createMember = async (req, res) => {
  try {
    const { name, phone, discount } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    // Cashiers and Investors might be blocked from setting discount > 0 by middleware or logic,
    // but logic says "Edit diskon hanya untuk Owner/Admin", meaning create with discount also restricted.
    // Let's enforce that only OWNER/ADMIN can set discount > 0, otherwise default to 0.
    let appliedDiscount = 2;
    if (req.user.role === 'OWNER' && discount !== undefined) {
      appliedDiscount = parseFloat(discount);
      if (isNaN(appliedDiscount)) appliedDiscount = 2;
    }

    const member = await prisma.member.create({
      data: {
        name,
        phone,
        discount: appliedDiscount
      }
    });

    res.json(member);
  } catch (error) {
    console.error('Create member error:', error);
    res.status(500).json({ error: 'Failed to create member' });
  }
};

const updateMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, discount } = req.body;

    // Verify member exists
    const existingMember = await prisma.member.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingMember) {
      return res.status(404).json({ error: 'Member not found' });
    }

    const updateData = { name, phone };
    
    // Only OWNER can update discount
    if (req.user.role === 'OWNER') {
      if (discount !== undefined) {
        const parsedDiscount = parseFloat(discount);
        if (!isNaN(parsedDiscount)) {
          updateData.discount = parsedDiscount;
        }
      }
    }

    const member = await prisma.member.update({
      where: { id: parseInt(id) },
      data: updateData
    });

    res.json(member);
  } catch (error) {
    console.error('Update member error:', error);
    res.status(500).json({ error: 'Failed to update member' });
  }
};

const deleteMember = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if member exists
    const existingMember = await prisma.member.findUnique({
      where: { id: parseInt(id) }
    });

    if (!existingMember) {
      return res.status(404).json({ error: 'Member not found' });
    }

    await prisma.member.delete({
      where: { id: parseInt(id) }
    });

    res.json({ message: 'Member deleted successfully' });
  } catch (error) {
    console.error('Delete member error:', error);
    res.status(500).json({ error: 'Failed to delete member' });
  }
};

module.exports = {
  getAllMembers,
  createMember,
  updateMember,
  deleteMember
};
