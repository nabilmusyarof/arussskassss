require('dotenv').config();
const express = require('express');
const cors = require('cors');

const path = require('path');

const authRoutes = require('./src/routes/authRoutes');
const transactionRoutes = require('./src/routes/transactionRoutes');
const stockRoutes = require('./src/routes/stockRoutes');
const reportRoutes = require('./src/routes/reportRoutes');
const waRoutes = require('./src/routes/waRoutes');
const memberRoutes = require('./src/routes/memberRoutes');
const userRoutes = require('./src/routes/userRoutes');

const { initWhatsApp } = require('./src/services/whatsappService');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/transaction', transactionRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/report', reportRoutes);
app.use('/api/wa', waRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/users', userRoutes);

// SPA Support
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

const PORT = process.env.PORT || 3000;

const { execSync } = require('child_process');

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  
  // Auto-run migrations in production
  try {
    console.log('Running database migrations...');
    execSync('npx prisma migrate deploy', { stdio: 'inherit' });
    console.log('Migrations completed successfully.');
  } catch (error) {
    console.error('Migration failed:', error.message);
  }

  // Initialize WhatsApp connection
  initWhatsApp().catch(err => console.error('Failed to init WhatsApp:', err));
});
