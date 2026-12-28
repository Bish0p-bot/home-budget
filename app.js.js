// ---------- ОБЩАЯ ЛОГИКА ----------
const messageEl = document.getElementById('message');

// ---------- СТРАНИЦА ВХОДА ----------
const authForm = document.getElementById('auth-form');
if (authForm) {
  fetch('/api/me').then(r => {
    if (r.ok) {
      r.json().then(user => {
        if (user.role === 'admin') window.location.href = '/admin';
        else {
          messageEl.textContent = 'Нет доступа';
          messageEl.className = 'text-[#dc2626] font-semibold mt-4';
        }
      });
    }
  });

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (res.ok) {
      if (data.role === 'admin') window.location.href = '/admin';
      else {
        messageEl.textContent = 'Нет доступа';
        messageEl.className = 'text-[#dc2626] font-semibold mt-4';
      }
    } else {
      messageEl.textContent = data.error || 'Ошибка входа';
      messageEl.className = 'text-[#dc2626] mt-4';
    }
  });

  document.getElementById('register-btn').addEventListener('click', async () => {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    messageEl.textContent = data.message || data.error || '';
    messageEl.className = res.ok
      ? 'text-[#047857] font-semibold mt-4'
      : 'text-[#dc2626] mt-4';
  });
}

// ---------- СТРАНИЦА АДМИНИСТРАТОРА ----------
const adminPanel = document.getElementById('admin-panel');
if (adminPanel) {
  const noAccessEl = document.getElementById('no-access');
  const logoutBtn = document.getElementById('logout-btn');
  const searchInput = document.getElementById('search');
  const addBtn = document.getElementById('add-btn');
  const expenseTbody = document.getElementById('expense-tbody');
  const modal = document.getElementById('modal');
  const modalForm = document.getElementById('modal-form');
  const modalTitle = document.getElementById('modal-title');
  const nameInput = document.getElementById('name');
  const categoryInput = document.getElementById('category');
  const amountInput = document.getElementById('amount');
  const dateInput = document.getElementById('date');
  const cancelModalBtn = document.getElementById('cancel-modal');

  let expensesCache = [];
  let currentEditId = null;

  async function init() {
    const meRes = await fetch('/api/me');
    if (!meRes.ok) { window.location.href = '/'; return; }
    const me = await meRes.json();
    if (me.role !== 'admin') {
      adminPanel.classList.add('hidden');
      noAccessEl.classList.remove('hidden');
      return;
    }
    adminPanel.classList.remove('hidden');
    await loadExpenses();
  }

  async function loadExpenses() {
    const res = await fetch('/api/expenses');
    expensesCache = await res.json();
    renderTable(expensesCache);
  }

  function renderTable(items) {
    expenseTbody.innerHTML = '';
    if (items.length === 0) {
      expenseTbody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-gray-500">Нет записей</td></tr>`;
      return;
    }
    items.forEach(item => {
      const tr = document.createElement('tr');
      tr.className = 'border-b hover:bg-gray-50';
      tr.innerHTML = `
        <td class="px-4 py-2">${item.name}</td>
        <td class="px-4 py-2">${item.category}</td>
        <td class="px-4 py-2 font-semibold">${Number(item.amount).toFixed(2)} ₽</td>
        <td class="px-4 py-2">${item.date}</td>
        <td class="px-4 py-2 flex gap-2">
          <button data-id="${item.id}" class="edit-btn bg-[#2563eb] hover:bg-blue-700 text-white px-3 py-1 rounded">Изменить</button>
          <button data-id="${item.id}" class="del-btn bg-[#dc2626] hover:bg-red-700 text-white px-3 py-1 rounded">Удалить</button>
        </td>
      `;
      expenseTbody.appendChild(tr);
    });
    document.querySelectorAll('.edit-btn').forEach(b => b.addEventListener('click', () => openModal(b.dataset.id)));
    document.querySelectorAll('.del-btn').forEach(b => b.addEventListener('click', () => deleteExpense(b.dataset.id)));
  }

  function openModal(id = null) {
    currentEditId = id;
    modal.classList.remove('hidden');
    if (id) {
      const item = expensesCache.find(x => x.id === id);
      modalTitle.textContent = 'Изменить запись';
      nameInput.value = item.name;
      categoryInput.value = item.category;
      amountInput.value = item.amount;
      dateInput.value = item.date;
    } else {
      modalTitle.textContent = 'Добавить запись';
      modalForm.reset();
    }
  }

  function closeModal() {
    modal.classList.add('hidden');
    currentEditId = null;
  }

  addBtn.addEventListener('click', () => openModal(null));
  cancelModalBtn.addEventListener('click', closeModal);

  modalForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: nameInput.value.trim(),
      category: categoryInput.value.trim(),
      amount: parseFloat(amountInput.value),
      date: dateInput.value
    };
    if (currentEditId) {
      await fetch(`/api/expenses/${currentEditId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }
    closeModal();
    await loadExpenses();
  });

  async function deleteExpense(id) {
    if (confirm('Удалить запись?')) {
      await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      await loadExpenses();
    }
  }

  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/';
  });

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase();
    renderTable(expensesCache.filter(x =>
      x.name.toLowerCase().includes(q) ||
      x.category.toLowerCase().includes(q)
    ));
  });

  init();
}