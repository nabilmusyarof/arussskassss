const { makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const qrcode = require('qrcode-terminal');
const prisma = require('./prisma');
const dayjs = require('dayjs');

let waSocket = null;
let qrCodeStr = null;
let isConnected = false;

async function initWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState('baileys_auth_info');
  const { version, isLatest } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: true,
  });

  waSocket = sock;

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    
    if (qr) {
      qrCodeStr = qr;
    }

    if (connection === 'close') {
      isConnected = false;
      const shouldReconnect = lastDisconnect.error?.output?.statusCode !== 401;
      console.log('connection closed due to ', lastDisconnect.error, ', reconnecting ', shouldReconnect);
      if (shouldReconnect) {
        initWhatsApp();
      }
    } else if (connection === 'open') {
      console.log('WhatsApp connection opened');
      isConnected = true;
      qrCodeStr = null;
    }
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async (m) => {
    if (m.type !== 'notify') return;
    const msg = m.messages[0];
    if (!msg.message) return;

    const sender = msg.key.remoteJid;
    const textMsg = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
    
    if (textMsg.startsWith('#')) {
      await handleCommand(sock, sender, textMsg);
    }
  });
}

async function handleCommand(sock, sender, textMsg) {
  try {
    const parts = textMsg.trim().split(' ');
    const command = parts[0].toLowerCase();
    
    // Find Owner User
    const owner = await prisma.user.findFirst({
      where: { role: 'OWNER' }
    });

    if (!owner) {
      await sock.sendMessage(sender, { text: 'Sistem belum siap. Owner tidak ditemukan.' });
      return;
    }

    if (command === '#in') {
      // #in 50000 makan siang
      const amount = parseFloat(parts[1]);
      const note = parts.slice(2).join(' ');
      
      if (isNaN(amount)) {
        await sock.sendMessage(sender, { text: 'Format salah. Contoh: #in 50000 penjualan baju' });
        return;
      }

      const transaction = await prisma.transaction.create({
        data: {
          type: 'INCOME',
          amount,
          category: 'Pemasukan WA',
          note,
          userId: owner.id,
          source: 'WHATSAPP'
        }
      });
      
      await sock.sendMessage(sender, { text: `✅ Pemasukan berhasil dicatat:\nRp ${amount.toLocaleString()}\nKet: ${note}\nID: ${transaction.id}` });
    } 
    else if (command === '#out') {
      // #out 100000 beli stok beras
      const amount = parseFloat(parts[1]);
      const note = parts.slice(2).join(' ');
      
      if (isNaN(amount)) {
        await sock.sendMessage(sender, { text: 'Format salah. Contoh: #out 100000 beli beras' });
        return;
      }

      const transaction = await prisma.transaction.create({
        data: {
          type: 'EXPENSE',
          amount,
          category: 'Pengeluaran WA',
          note,
          userId: owner.id,
          source: 'WHATSAPP'
        }
      });
      
      await sock.sendMessage(sender, { text: `✅ Pengeluaran berhasil dicatat:\nRp ${amount.toLocaleString()}\nKet: ${note}\nID: ${transaction.id}` });
    }
    else if (command === '#stok') {
      // #stok beras 10
      const productName = parts[1];
      const stockVal = parseInt(parts[2]);
      
      if (!productName || isNaN(stockVal)) {
        await sock.sendMessage(sender, { text: 'Format salah. Contoh: #stok beras 10' });
        return;
      }

      let product = await prisma.product.findFirst({
        where: { name: productName }
      });

      if (product) {
        product = await prisma.product.update({
          where: { id: product.id },
          data: { stock: stockVal }
        });
      } else {
        product = await prisma.product.create({
          data: {
            name: productName,
            stock: stockVal
          }
        });
      }

      await sock.sendMessage(sender, { text: `✅ Stok produk '${product.name}' berhasil diupdate menjadi ${product.stock}` });
    }
    else if (command === '#laporan') {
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

      const msg = `📊 *Laporan Hari Ini*\n\nPemasukan: Rp ${totalIncome.toLocaleString()}\nPengeluaran: Rp ${totalExpense.toLocaleString()}\n*Saldo Kas Berjalan: Rp ${(totalIncome - totalExpense).toLocaleString()}*`;
      await sock.sendMessage(sender, { text: msg });
    }
  } catch (error) {
    console.error('WhatsApp Command Error:', error);
    await sock.sendMessage(sender, { text: 'Terjadi kesalahan sistem saat memproses pesan.' });
  }
}

const getWaStatus = () => {
  return { isConnected, qrCode: qrCodeStr };
};

const sendMediaMessage = async (phone, base64Image, caption) => {
  if (!waSocket || !isConnected) {
    throw new Error('WhatsApp Bot is not connected.');
  }

  // format phone
  let formattedPhone = phone.replace(/\D/g, '');
  if (formattedPhone.startsWith('0')) {
    formattedPhone = '62' + formattedPhone.substring(1);
  }
  const jid = `${formattedPhone}@s.whatsapp.net`;

  // remove data:image/png;base64, from string
  const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
  const buffer = Buffer.from(base64Data, 'base64');

  await waSocket.sendMessage(jid, { 
    image: buffer,
    caption: caption
  });
};

module.exports = { initWhatsApp, getWaStatus, sendMediaMessage };
