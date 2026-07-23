// server.js
// Backend Express cho website "Quan ly chi tieu ca nhan"
// Chuc nang: dang ky/dang nhap (JWT), CRUD khoan thu/chi, thong ke, xuat CSV.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { readDb, writeDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'nqh-expense-tracker-secret-change-me';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Middleware xac thuc ----------
function authMiddleware(req, res, next) {
  const header = req.headers['authorization'];
  const token = header && header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Chua dang nhap.' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Phien dang nhap khong hop le hoac da het han.' });
  }
}

// ---------- AUTH ----------

// Dang ky tai khoan moi
app.post('/api/auth/register', (req, res) => {
  const { username, password, displayName } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Vui long nhap ten dang nhap va mat khau.' });
  }
  if (String(password).length < 4) {
    return res.status(400).json({ error: 'Mat khau can co it nhat 4 ky tu.' });
  }
  const db = readDb();
  const exists = db.users.find(u => u.username.toLowerCase() === String(username).toLowerCase());
  if (exists) return res.status(409).json({ error: 'Ten dang nhap da ton tai.' });

  const passwordHash = bcrypt.hashSync(String(password), 10);
  const user = {
    id: db.nextUserId++,
    username: String(username).trim(),
    passwordHash,
    displayName: (displayName && String(displayName).trim()) || String(username).trim(),
  };
  db.users.push(user);
  writeDb(db);

  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, user: { id: user.id, username: user.username, displayName: user.displayName } });
});

// Dang nhap
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Vui long nhap ten dang nhap va mat khau.' });
  }
  const db = readDb();
  const user = db.users.find(u => u.username.toLowerCase() === String(username).toLowerCase());
  if (!user || !bcrypt.compareSync(String(password), user.passwordHash)) {
    return res.status(401).json({ error: 'Ten dang nhap hoac mat khau khong dung.' });
  }
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, user: { id: user.id, username: user.username, displayName: user.displayName } });
});

// Lay thong tin user hien tai
app.get('/api/auth/me', authMiddleware, (req, res) => {
  const db = readDb();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: 'Khong tim thay nguoi dung.' });
  res.json({ user: { id: user.id, username: user.username, displayName: user.displayName } });
});

// ---------- TRANSACTIONS ----------

// Lay danh sach giao dich (co the loc theo type=thu|chi va month=YYYY-MM)
app.get('/api/transactions', authMiddleware, (req, res) => {
  const db = readDb();
  const { type, month } = req.query;
  let list = db.transactions.filter(t => t.userId === req.userId);
  if (type) list = list.filter(t => t.type === type);
  if (month) list = list.filter(t => t.date && t.date.startsWith(month));
  list.sort((a, b) => (a.date < b.date ? 1 : -1));
  res.json({ transactions: list });
});

// Them giao dich moi
app.post('/api/transactions', authMiddleware, (req, res) => {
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
    userId: req.userId,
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
app.put('/api/transactions/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const tx = db.transactions.find(t => t.id === id && t.userId === req.userId);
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
app.delete('/api/transactions/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const before = db.transactions.length;
  db.transactions = db.transactions.filter(t => !(t.id === id && t.userId === req.userId));
  if (db.transactions.length === before) {
    return res.status(404).json({ error: 'Khong tim thay giao dich.' });
  }
  writeDb(db);
  res.json({ ok: true });
});

// Thong ke tong quan theo thang (dung cho Dashboard va Tab thong ke)
app.get('/api/stats', authMiddleware, (req, res) => {
  const { month } = req.query; // YYYY-MM
  const db = readDb();
  let list = db.transactions.filter(t => t.userId === req.userId);
  if (month) list = list.filter(t => t.date && t.date.startsWith(month));

  const totalThu = list.filter(t => t.type === 'thu').reduce((s, t) => s + t.amount, 0);
  const totalChi = list.filter(t => t.type === 'chi').reduce((s, t) => s + t.amount, 0);

  // Thong ke theo ngay trong thang duoc chon
  const byDay = {};
  list.forEach(t => {
    const day = t.date;
    if (!byDay[day]) byDay[day] = { thu: 0, chi: 0 };
    byDay[day][t.type] += t.amount;
  });

  // Thong ke theo thang (toan bo lich su cua user)
  const allList = db.transactions.filter(t => t.userId === req.userId);
  const byMonth = {};
  allList.forEach(t => {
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
