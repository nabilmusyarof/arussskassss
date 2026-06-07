const prisma = require('../services/prisma');
const dayjs = require('dayjs');

const createTransaction = async (req, res, type) => {
  try {
    const { amount, category, note, photoUrl, productId, qty, memberId, discount } = req.body;
    const userId = req.user.id;

    if (amount === undefined || amount === null || !category) {
      return res.status(400).json({ error: 'Amount and category are required' });
    }

    // Check if daily cash is already closed
    const today = dayjs().startOf('day').toDate();
    const dailyCash = await prisma.cashDaily.findUnique({
      where: { date: today }
    });

    if (dailyCash && dailyCash.status === 'CLOSED') {
      return res.status(400).json({ error: 'Buku kas hari ini sudah ditutup. Tidak bisa menambah transaksi baru.' });
    }

    let hppValue = null;
    const receiptNumber = `INV-${dayjs().format('YYYYMMDDHHmmss')}${Math.floor(Math.random() * 1000)}`;

    // If this is an income from product sale, deduct stock
    if (type === 'INCOME' && productId && qty) {
      const product = await prisma.product.findUnique({ where: { id: parseInt(productId) } });
      if (!product) {
        return res.status(404).json({ error: 'Produk tidak ditemukan' });
      }
      if (product.stock < parseInt(qty)) {
        return res.status(400).json({ error: `Stok ${product.name} tidak mencukupi (Tersisa: ${product.stock})` });
      }
      
      hppValue = product.hpp;

      await prisma.product.update({
        where: { id: product.id },
        data: { stock: product.stock - parseInt(qty) }
      });
    }

    const transaction = await prisma.transaction.create({
      data: {
        receiptNumber,
        type,
        amount: parseFloat(amount),
        category,
        note,
        photoUrl,
        qty: qty ? parseInt(qty) : null,
        hpp: hppValue,
        productId: productId ? parseInt(productId) : null,
        memberId: memberId ? parseInt(memberId) : null,
        discount: discount ? parseFloat(discount) : 0,
        userId,
        source: 'WEB'
      }
    });

    res.status(201).json({ message: `${type} added successfully`, transaction });
  } catch (error) {
    console.error(`Create ${type} error:`, error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const addIncome = (req, res) => createTransaction(req, res, 'INCOME');
const addExpense = (req, res) => createTransaction(req, res, 'EXPENSE');

const addBulkIncome = async (req, res) => {
  try {
    const { items, memberId, note, discount } = req.body;
    const userId = req.user.id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Items are required' });
    }

    const today = dayjs().startOf('day').toDate();
    const dailyCash = await prisma.cashDaily.findUnique({
      where: { date: today }
    });

    if (dailyCash && dailyCash.status === 'CLOSED') {
      return res.status(400).json({ error: 'Buku kas hari ini sudah ditutup. Tidak bisa menambah transaksi baru.' });
    }

    const receiptNumber = `INV-${dayjs().format('YYYYMMDDHHmmss')}${Math.floor(Math.random() * 1000)}`;
    const createdTransactions = [];

    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: parseInt(item.productId) } });
        if (!product) {
          throw new Error(`Produk dengan ID ${item.productId} tidak ditemukan`);
        }
        if (product.stock < parseInt(item.qty)) {
          throw new Error(`Stok ${product.name} tidak mencukupi (Tersisa: ${product.stock})`);
        }

        const hppValue = product.hpp;

        await tx.product.update({
          where: { id: product.id },
          data: { stock: product.stock - parseInt(item.qty) }
        });

        const transaction = await tx.transaction.create({
          data: {
            receiptNumber,
            type: 'INCOME',
            amount: parseFloat(item.amount),
            category: item.category,
            note,
            qty: parseInt(item.qty),
            hpp: hppValue,
            productId: parseInt(item.productId),
            memberId: memberId ? parseInt(memberId) : null,
            discount: discount ? parseFloat(discount) : 0,
            userId,
            source: 'WEB'
          }
        });
        createdTransactions.push({ ...transaction, productName: product.name, basePrice: product.price });
      }
      
      if (memberId) {
        const member = await tx.member.findUnique({ where: { id: parseInt(memberId) } });
        if (member) {
          const totalTransactionAmount = createdTransactions.reduce((sum, t) => sum + t.amount, 0);
          const newTotalSpent = member.totalSpent + totalTransactionAmount;
          
          const oldIncrements = Math.floor(member.totalSpent / 100000);
          const newIncrements = Math.floor(newTotalSpent / 100000);
          
          let newDiscount = member.discount;
          if (newIncrements > oldIncrements) {
            const addedDiscount = (newIncrements - oldIncrements) * 0.001;
            newDiscount = Math.min(10, member.discount + addedDiscount);
          }
          
          await tx.member.update({
            where: { id: member.id },
            data: {
              totalSpent: newTotalSpent,
              discount: newDiscount
            }
          });
        }
      }
    });

    res.status(201).json({ message: 'Bulk income added successfully', transactions: createdTransactions, receiptNumber });
  } catch (error) {
    console.error('Create bulk income error:', error);
    res.status(400).json({ error: error.message || 'Internal server error' });
  }
};

const getRecentTransactions = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const transactions = await prisma.transaction.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true } },
        member: { select: { name: true } }
      }
    });
    res.json({ transactions });
  } catch (error) {
    console.error('Get recent transactions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const reconcileDaily = async (req, res) => {
  try {
    const { physicalBalance } = req.body;
    
    if (physicalBalance === undefined) {
      return res.status(400).json({ error: 'Physical balance is required' });
    }

    const todayDate = dayjs().startOf('day').toDate();
    
    // Check if already closed
    let dailyCash = await prisma.cashDaily.findUnique({
      where: { date: todayDate }
    });

    if (dailyCash && dailyCash.status === 'CLOSED') {
      return res.status(400).json({ error: 'Buku kas hari ini sudah ditutup.' });
    }

    // Calculate totals for today
    const transactions = await prisma.transaction.findMany({
      where: {
        date: {
          gte: todayDate,
          lt: dayjs(todayDate).add(1, 'day').toDate()
        }
      }
    });

    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(t => {
      if (t.type === 'INCOME') totalIncome += t.amount;
      else if (t.type === 'EXPENSE') totalExpense += t.amount;
    });

    // Get opening balance from yesterday's closing
    const yesterday = dayjs(todayDate).subtract(1, 'day').toDate();
    const yesterdayCash = await prisma.cashDaily.findUnique({
      where: { date: yesterday }
    });

    const openingBalance = yesterdayCash ? yesterdayCash.closingBalance : 0;
    const systemBalance = openingBalance + totalIncome - totalExpense;
    const difference = parseFloat(physicalBalance) - systemBalance;
    const isMatched = difference === 0;

    dailyCash = await prisma.cashDaily.upsert({
      where: { date: todayDate },
      update: {
        openingBalance,
        totalIncome,
        totalExpense,
        closingBalance: parseFloat(physicalBalance),
        difference,
        isMatched,
        status: 'CLOSED'
      },
      create: {
        date: todayDate,
        openingBalance,
        totalIncome,
        totalExpense,
        closingBalance: parseFloat(physicalBalance),
        difference,
        isMatched,
        status: 'CLOSED'
      }
    });

    res.json({ 
      message: 'Rekonsiliasi berhasil disimpan. Buku kas ditutup.', 
      data: dailyCash,
      systemBalance
    });

  } catch (error) {
    console.error('Reconcile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getDailySummary = async (req, res) => {
  try {
    const todayDate = dayjs().startOf('day').toDate();
    
    const transactions = await prisma.transaction.findMany({
      where: {
        date: {
          gte: todayDate,
          lt: dayjs(todayDate).add(1, 'day').toDate()
        }
      }
    });

    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(t => {
      if (t.type === 'INCOME') totalIncome += t.amount;
      else if (t.type === 'EXPENSE') totalExpense += t.amount;
    });

    // Get yesterday's closing for opening balance
    const yesterday = dayjs(todayDate).subtract(1, 'day').toDate();
    const yesterdayCash = await prisma.cashDaily.findUnique({
      where: { date: yesterday }
    });

    const openingBalance = yesterdayCash ? yesterdayCash.closingBalance : 0;
    const currentSystemBalance = openingBalance + totalIncome - totalExpense;

    const dailyCash = await prisma.cashDaily.findUnique({
      where: { date: todayDate }
    });

    res.json({
      openingBalance,
      totalIncome,
      totalExpense,
      currentSystemBalance,
      status: dailyCash ? dailyCash.status : 'OPEN'
    });
  } catch (error) {
    console.error('Daily summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const sendReceiptWa = async (req, res) => {
  try {
    const { phone, image, caption } = req.body;
    if (!phone || !image) {
      return res.status(400).json({ error: 'Phone and image are required' });
    }

    const whatsappService = require('../services/whatsappService');
    await whatsappService.sendMediaMessage(phone, image, caption);

    res.json({ message: 'Receipt sent successfully to WhatsApp' });
  } catch (error) {
    console.error('Send receipt WA error:', error);
    res.status(500).json({ error: error.message || 'Failed to send receipt' });
  }
};

module.exports = { addIncome, addExpense, addBulkIncome, getRecentTransactions, reconcileDaily, getDailySummary, sendReceiptWa };
