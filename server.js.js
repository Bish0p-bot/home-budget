const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'exam-secret-key-19',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));

// ---------- ХРАНИЛИЩЕ (data.json) ----------
function readDB() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = { users: [], expenses: [] };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

function writeDB(db) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

// ---------- АУТЕНТИФИКАЦИЯ ----------
app.post('/api/register', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 6) {
    return res.status(400).json({ error: 'Введите email и пароль (минимум 6 символов)' });
  }
  const db = readDB();
  if (db.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'Пользователь уже существует' });
  }
  const hash = await bcrypt.hash(password, 10);
  const user = {
    id: Date.now().toString(),
    email,
    password: hash,
    role: 'user'  // роль admin назначается вручную в data.json
  };
  db.users.push(user);
  writeDB(db);
  res.json({ ok: true, message: 'Регистрация успешна. Роль: user' });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(400).json({ error: 'Неверный email или пароль' });
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(400).json({ error: 'Неверный email или пароль' });
  req.session.user = { id: user.id, email: user.email, role: user.role };
  res.json({ ok: true, role: user.role });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: 'Не авторизован' });
  res.json(req.session.user);
});

// ---------- РАСХОДЫ (только для admin) ----------
function requireAdmin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Не авторизован' });
  if (req.session.user.role !== 'admin') return res.status(403).json({ error: 'Нет доступа' });
  next();
}

app.get('/api/expenses', requireAdmin, (req, res) => {
  const db = readDB();
  res.json(db.expenses);
});

app.post('/api/expenses', requireAdmin, (req, res) => {
  const { name, category, amount, date } = req.body;
  if (!name || !category || !amount || !date) {
    return res.status(400).json({ error: 'Заполните все поля' });
  }
  const db = readDB();
  const expense = {
    id: Date.now().toString(),
    name,
    category,
    amount: parseFloat(amount),
    date
  };
  db.expenses.push(expense);
  writeDB(db);
  res.json(expense);
});

app.put('/api/expenses/:id', requireAdmin, (req, res) => {
  const db = readDB();
  const idx = db.expenses.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Не найдено' });
  const { name, category, amount, date } = req.body;
  db.expenses[idx] = { ...db.expenses[idx], name, category, amount: parseFloat(amount), date };
  writeDB(db);
  res.json(db.expenses[idx]);
});

app.delete('/api/expenses/:id', requireAdmin, (req, res) => {
  const db = readDB();
  db.expenses = db.expenses.filter(e => e.id !== req.params.id);
  writeDB(db);
  res.json({ ok: true });
});

// ---------- СТРАНИЦЫ ----------
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});