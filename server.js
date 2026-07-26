// server.js
// Backend Express cho website "Quan ly chi tieu ca nhan"
// Khong yeu cau dang nhap - du lieu dung chung cho nguoi dung tren thiet bi nay.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { readDb, writeDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- TRANSACTIONS ----------

// Lay danh sach giao dich (co the loc theo type=thu|chi va month=YYYY-MM)
app.get('/api/transactions', (req, res) => {
  const db = readDb();
  const { type, month } = req.query;
  let list = db.transactions;
  if (type) list = list.filter(t => t.type === type);
  if (month) list = list.filter(t => t.date && t.date.startsWith(month));
  list = [...list].sort((a, b) => (a.date < b.date ? 1 : -1));
  res.json({ transactions: list });
});

// Them giao dich moi
app.post('/api/transactions', (req, res) => {
  const { type, date, name, amount, note } = req.body || {};
  if (!type || !['thu', 'chi'].includes(type)) {
    return res.status(400).json({ error: 'Loai giao dich khong hop le (thu/chi).' });
  }
  if (!date || !name || amount === undefined || amount === null || isNaN(Number(amount))) {
    return res.status(400).json({ error: 'Vui long nhap day du: ngay, ten khoan, so tien.' });
  }
  const db = readDb();
  const tx = {
    id: db.nextTxId++,
    type,
    date: String(date),
    name: String(name).trim(),
    amount: Number(amount),
    note: note ? String(note).trim() : '',
    createdAt: new Date().toISOString(),
  };
  db.transactions.push(tx);
  writeDb(db);
  res.status(201).json({ transaction: tx });
});

// Sua giao dich
app.put('/api/transactions/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const tx = db.transactions.find(t => t.id === id);
  if (!tx) return res.status(404).json({ error: 'Khong tim thay giao dich.' });

  const { date, name, amount, note } = req.body || {};
  if (date) tx.date = String(date);
  if (name) tx.name = String(name).trim();
  if (amount !== undefined && !isNaN(Number(amount))) tx.amount = Number(amount);
  if (note !== undefined) tx.note = String(note).trim();
  writeDb(db);
  res.json({ transaction: tx });
});

// Xoa giao dich
app.delete('/api/transactions/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const before = db.transactions.length;
  db.transactions = db.transactions.filter(t => t.id !== id);
  if (db.transactions.length === before) {
    return res.status(404).json({ error: 'Khong tim thay giao dich.' });
  }
  writeDb(db);
  res.json({ ok: true });
});

// Thong ke tong quan theo thang (dung cho Dashboard va Tab thong ke)
app.get('/api/stats', (req, res) => {
  const { month } = req.query; // YYYY-MM
  const db = readDb();
  let list = db.transactions;
  if (month) list = list.filter(t => t.date && t.date.startsWith(month));

  const totalThu = list.filter(t => t.type === 'thu').reduce((s, t) => s + t.amount, 0);
  const totalChi = list.filter(t => t.type === 'chi').reduce((s, t) => s + t.amount, 0);

  const byDay = {};
  list.forEach(t => {
    const day = t.date;
    if (!byDay[day]) byDay[day] = { thu: 0, chi: 0 };
    byDay[day][t.type] += t.amount;
  });

  const byMonth = {};
  db.transactions.forEach(t => {
    const m = t.date ? t.date.slice(0, 7) : 'khong-xac-dinh';
    if (!byMonth[m]) byMonth[m] = { thu: 0, chi: 0 };
    byMonth[m][t.type] += t.amount;
  });

  res.json({
    totalThu,
    totalChi,
    balance: totalThu - totalChi,
    byDay,
    byMonth,
  });
});

// Fallback: tra ve index.html cho moi route khac (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server dang chay tai http://localhost:${PORT}`);
});
