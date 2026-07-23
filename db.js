// db.js
// Lop luu tru du lieu don gian bang file JSON (khong can database rieng).
// Phu hop de deploy nhanh len Render (free tier) ma khong can cau hinh them.
// Luu y: Render free tier co disk tam thoi (ephemeral) -> du lieu se mat khi redeploy.
// Neu muon luu vinh vien, doi sang PostgreSQL (Render co Postgres free) sau nay.

const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Khoi tao file du lieu neu chua ton tai
function ensureDb() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const initial = { users: [], transactions: [], nextUserId: 1, nextTxId: 1 };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  }
}

function readDb() {
  ensureDb();
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (e) {
    // File loi -> tao lai tu dau de tranh crash server
    const initial = { users: [], transactions: [], nextUserId: 1, nextTxId: 1 };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

module.exports = { readDb, writeDb };
