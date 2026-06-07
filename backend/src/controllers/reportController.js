const prisma = require('../services/prisma');
const dayjs = require('dayjs');

const getMonthlyReport = async (req, res) => {
  try {
    const monthParam = req.query.month || dayjs().format('YYYY-MM');
    const startOfMonth = dayjs(`${monthParam}-01`).startOf('month').toDate();
    const endOfMonth = dayjs(`${monthParam}-01`).endOf('month').toDate();

    const transactions = await prisma.transaction.findMany({
      where: {
        date: {
          gte: startOfMonth,
          lte: endOfMonth
        }
      },
      orderBy: { date: 'asc' }
    });

    let totalIncome = 0;
    let totalExpense = 0;
    let totalHpp = 0;
    
    // Group by category
    const incomeByCategory = {};
    const expenseByCategory = {};

    transactions.forEach(t => {
      if (t.type === 'INCOME') {
        totalIncome += t.amount;
        incomeByCategory[t.category] = (incomeByCategory[t.category] || 0) + t.amount;
        
        if (t.hpp && t.qty) {
          totalHpp += (t.hpp * t.qty);
        }
      } else {
        totalExpense += t.amount;
        expenseByCategory[t.category] = (expenseByCategory[t.category] || 0) + t.amount;
      }
    });

    res.json({
      month: monthParam,
      totalIncome,
      totalExpense,
      totalHpp,
      grossProfit: totalIncome - totalHpp,
      netProfit: totalIncome - totalExpense,
      incomeByCategory,
      expenseByCategory,
      transactions
    });
  } catch (error) {
    console.error('Get monthly report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getDashboardMetrics = async (req, res) => {
  try {
    const today = dayjs().startOf('day');
    const yesterday = today.subtract(1, 'day');
    
    const thisWeekStart = dayjs().startOf('week');
    const lastWeekStart = thisWeekStart.subtract(1, 'week');
    
    const thisMonthStart = dayjs().startOf('month');
    const lastMonthStart = thisMonthStart.subtract(1, 'month');

    const thisYearStart = dayjs().startOf('year');
    const lastYearStart = thisYearStart.subtract(1, 'year');

    const transactions = await prisma.transaction.findMany({
      where: {
        type: 'INCOME',
        date: { gte: lastYearStart.toDate() }
      },
      select: { amount: true, date: true }
    });

    let todayOmset = 0; let yesterdayOmset = 0;
    let thisWeekOmset = 0; let lastWeekOmset = 0;
    let thisMonthOmset = 0; let lastMonthOmset = 0;
    let thisYearOmset = 0; let lastYearOmset = 0;

    transactions.forEach(t => {
      const d = dayjs(t.date);
      // Daily
      if (d.isAfter(today) || d.isSame(today)) todayOmset += t.amount;
      else if (d.isAfter(yesterday) || d.isSame(yesterday)) yesterdayOmset += t.amount;

      // Weekly
      if (d.isAfter(thisWeekStart) || d.isSame(thisWeekStart)) thisWeekOmset += t.amount;
      else if (d.isAfter(lastWeekStart) || d.isSame(lastWeekStart)) lastWeekOmset += t.amount;

      // Monthly
      if (d.isAfter(thisMonthStart) || d.isSame(thisMonthStart)) thisMonthOmset += t.amount;
      else if (d.isAfter(lastMonthStart) || d.isSame(lastMonthStart)) lastMonthOmset += t.amount;

      // Yearly
      if (d.isAfter(thisYearStart) || d.isSame(thisYearStart)) thisYearOmset += t.amount;
      else if (d.isAfter(lastYearStart) || d.isSame(lastYearStart)) lastYearOmset += t.amount;
    });

    const calculateGrowth = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return ((current - previous) / previous) * 100;
    };

    res.json({
      daily: { omset: todayOmset, growth: calculateGrowth(todayOmset, yesterdayOmset) },
      weekly: { omset: thisWeekOmset, growth: calculateGrowth(thisWeekOmset, lastWeekOmset) },
      monthly: { omset: thisMonthOmset, growth: calculateGrowth(thisMonthOmset, lastMonthOmset) },
      yearly: { omset: thisYearOmset, growth: calculateGrowth(thisYearOmset, lastYearOmset) }
    });
  } catch (error) {
    console.error('Get dashboard metrics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getMonthlyReport, getDashboardMetrics };
