// app.js - Toan bo logic frontend cho website Quan ly chi tieu ca nhan

// ---------- Tien ich ----------
function formatMoney(n) {
  const num = Number(n) || 0;
  return num.toLocaleString('vi-VN') + ' đ';
}
function currentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function formatDateVN(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
function monthLabelVN(ym) {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  return `${m}/${y}`;
}
function $(sel) { return document.querySelector(sel); }
function $$(sel) { return Array.from(document.querySelectorAll(sel)); }

let ringChartInstance = null;
let currentPage = 'home';

// =====================================================
// 1. XU LY MAN HINH DANG NHAP / DANG KY
// =====================================================
function showAuthError(elId, msg) {
  const el = $(elId);
  el.textContent = msg;
  el.classList.add('show');
}
function hideAuthError(elId) {
  $(elId).classList.remove('show');
}

$('#goRegister').addEventListener('click', () => {
  $('#loginScreen').classList.add('hidden');
  $('#registerScreen').classList.remove('hidden');
});
$('#goLogin').addEventListener('click', () => {
  $('#registerScreen').classList.add('hidden');
  $('#loginScreen').classList.remove('hidden');
});

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAuthError('#loginError');
  const username = $('#loginUsername').value.trim();
  const password = $('#loginPassword').value;
  try {
    const data = await Api.login({ username, password });
    setToken(data.token);
    setStoredUser(data.user);
    enterWelcome(data.user);
  } catch (err) {
    showAuthError('#loginError', err.message);
  }
});

$('#registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAuthError('#registerError');
  const displayName = $('#regDisplayName').value.trim();
  const username = $('#regUsername').value.trim();
  const password = $('#regPassword').value;
  try {
    const data = await Api.register({ username, password, displayName });
    setToken(data.token);
    setStoredUser(data.user);
    enterWelcome(data.user);
  } catch (err) {
    showAuthError('#registerError', err.message);
  }
});

// =====================================================
// 2. MAN HINH CHAO (WELCOME) - vuot len / cuon chuot de vao app
// =====================================================
function enterWelcome(user) {
  $('#loginScreen').classList.add('hidden');
  $('#registerScreen').classList.add('hidden');
  $('#welcomeScreen').classList.remove('hidden');
  $('#sidebarName').textContent = user.displayName;
  $('#mobileName').textContent = user.displayName;

  let transitioned = false;
  function goToApp() {
    if (transitioned) return;
    transitioned = true;
    $('#welcomeScreen').classList.add('leaving');
    setTimeout(() => {
      $('#welcomeScreen').classList.add('hidden');
      $('#welcomeScreen').classList.remove('leaving');
      startApp(user);
    }, 480);
  }

  // Cuon chuot (laptop)
  const onWheel = (e) => { if (e.deltaY > 0 || e.deltaY < 0) { goToApp(); window.removeEventListener('wheel', onWheel); } };
  window.addEventListener('wheel', onWheel, { passive: true });

  // Vuot len (mobile)
  let touchStartY = null;
  const onTouchStart = (e) => { touchStartY = e.touches[0].clientY; };
  const onTouchMove = (e) => {
    if (touchStartY === null) return;
    const diff = touchStartY - e.touches[0].clientY;
    if (diff > 40) { goToApp(); window.removeEventListener('touchmove', onTouchMove); }
  };
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });

  // Click / bam phim bat ky cung cho qua (tang trai nghiem, tranh ket)
  const onClick = () => goToApp();
  $('#welcomeScreen').addEventListener('click', onClick);
}

// =====================================================
// 3. KHOI DONG UNG DUNG CHINH (NAV + PAGES)
// =====================================================
function renderNav() {
  const listHtml = NAV_ITEMS.map(item => `
    <button class="nav-item ${item.key === currentPage ? 'active' : ''}" data-page="${item.key}">
      ${ICONS[item.icon]}<span>${item.label}</span>
    </button>
  `).join('');
  $('#navList').innerHTML = listHtml;
  $('#bottomNav').innerHTML = listHtml;

  $$('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });
}

function navigateTo(pageKey) {
  currentPage = pageKey;
  $$('.page').forEach(p => p.classList.remove('active'));
  $(`#page-${pageKey}`).classList.add('active');
  $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === pageKey));

  if (pageKey === 'home') loadDashboard($('#homeMonthPicker').value || currentMonthStr());
  if (pageKey === 'thu') loadRecent('thu');
  if (pageKey === 'chi') loadRecent('chi');
  if (pageKey === 'thongke') loadThongKe($('#statsMonthPicker').value || currentMonthStr());
  if (pageKey === 'lichsu') loadLichSu();
}

function startApp(user) {
  $('#appShell').classList.remove('hidden');
  renderNav();

  $('#logoutBtn').addEventListener('click', logout);
  $('#logoutBtnMobile').addEventListener('click', logout);

  // Gan gia tri mac dinh cho cac o ngay + thang
  $('#thuDate').value = todayStr();
  $('#chiDate').value = todayStr();
  $('#homeMonthPicker').value = currentMonthStr();
  $('#statsMonthPicker').value = currentMonthStr();

  $('#homeMonthPicker').addEventListener('change', (e) => loadDashboard(e.target.value));
  $('#statsMonthPicker').addEventListener('change', (e) => loadThongKe(e.target.value));
  $('#historyMonthFilter').addEventListener('change', loadLichSu);
  $('#historySearch').addEventListener('input', loadLichSu);
  $('#exportCsvBtn').addEventListener('click', exportHistoryCsv);

  $('#formThu').addEventListener('submit', (e) => handleTransactionSubmit(e, 'thu'));
  $('#formChi').addEventListener('submit', (e) => handleTransactionSubmit(e, 'chi'));

  navigateTo('home');
}

function logout() {
  clearToken();
  location.reload();
}

// =====================================================
// 4. DASHBOARD (TRANG CHU)
// =====================================================
async function loadDashboard(month) {
  $('#homeMonthLabel').textContent = monthLabelVN(month);
  try {
    const data = await Api.stats({ month });
    $('#statThu').textContent = formatMoney(data.totalThu);
    $('#statChi').textContent = formatMoney(data.totalChi);
    $('#statBalance').textContent = formatMoney(data.balance);
    $('#legendThu').textContent = formatMoney(data.totalThu);
    $('#legendChi').textContent = formatMoney(data.totalChi);
    const ratio = data.totalThu > 0 ? Math.round((data.totalChi / data.totalThu) * 100) : (data.totalChi > 0 ? 100 : 0);
    $('#legendRatio').textContent = ratio + '%';
    drawRingChart(data.totalThu, data.totalChi);
  } catch (err) {
    console.error(err);
  }
}

function drawRingChart(thu, chi) {
  const ctx = $('#ringChart').getContext('2d');
  const hasData = thu > 0 || chi > 0;
  const chartData = hasData ? [thu, chi] : [1, 0];
  if (ringChartInstance) ringChartInstance.destroy();
  ringChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Khoản thu', 'Khoản chi'],
      datasets: [{
        data: chartData,
        backgroundColor: hasData ? ['#16a34a', '#e1123f'] : ['#e1e8f5'],
        borderWidth: 0,
        cutout: '72%',
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: { legend: { display: false }, tooltip: { enabled: hasData } },
    },
  });
}

// =====================================================
// 5. FORM KHOAN THU / KHOAN CHI
// =====================================================
async function handleTransactionSubmit(e, type) {
  e.preventDefault();
  const prefix = type; // 'thu' hoac 'chi'
  const date = $(`#${prefix}Date`).value;
  const name = $(`#${prefix}Name`).value.trim();
  const amountThousand = Number($(`#${prefix}Amount`).value);
  const note = $(`#${prefix}Note`).value.trim();

  if (!date || !name || !amountThousand) return;

  const amount = amountThousand * 1000; // dv nhap la nghin dong

  try {
    await Api.createTransaction({ type, date, name, amount, note });
    e.target.reset();
    $(`#${prefix}Date`).value = todayStr();
    loadRecent(type);
  } catch (err) {
    alert(err.message);
  }
}

async function loadRecent(type) {
  try {
    const { transactions } = await Api.listTransactions({ type });
    const body = $(`#${type}RecentBody`);
    const recent = transactions.slice(0, 8);
    if (recent.length === 0) {
      body.innerHTML = `<tr><td colspan="5"><div class="empty-state">Chưa có khoản ${type === 'thu' ? 'thu' : 'chi'} nào được ghi nhận.</div></td></tr>`;
      return;
    }
    body.innerHTML = recent.map(t => rowTemplate(t, type)).join('');
    bindRowActions(body, type);
  } catch (err) {
    console.error(err);
  }
}

function rowTemplate(t, type) {
  return `
    <tr class="row-${type}">
      <td>${formatDateVN(t.date)}</td>
      <td>${escapeHtml(t.name)}</td>
      <td class="amount-cell">${type === 'thu' ? '+' : '-'} ${formatMoney(t.amount)}</td>
      <td>${escapeHtml(t.note || '-')}</td>
      <td>
        <div class="row-actions">
          <button class="icon-btn danger" data-id="${t.id}" title="Xóa">${ICONS.trash}</button>
        </div>
      </td>
    </tr>`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

function bindRowActions(container, type) {
  container.querySelectorAll('.icon-btn.danger').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Xóa giao dịch này?')) return;
      try {
        await Api.deleteTransaction(btn.dataset.id);
        if (type) loadRecent(type);
        loadDashboard($('#homeMonthPicker').value || currentMonthStr());
        if (currentPage === 'thongke') loadThongKe($('#statsMonthPicker').value || currentMonthStr());
        if (currentPage === 'lichsu') loadLichSu();
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

// =====================================================
// 6. TAB LUU TRU & THONG KE
// =====================================================
async function loadThongKe(month) {
  try {
    const [statsData, thuData, chiData] = await Promise.all([
      Api.stats({ month }),
      Api.listTransactions({ type: 'thu', month }),
      Api.listTransactions({ type: 'chi', month }),
    ]);

    $('#tkThu').textContent = formatMoney(statsData.totalThu);
    $('#tkChi').textContent = formatMoney(statsData.totalChi);
    $('#tkBalance').textContent = formatMoney(statsData.balance);

    renderSimpleTable('#tkThuBody', thuData.transactions, 'thu-list');
    renderSimpleTable('#tkChiBody', chiData.transactions, 'chi-list');

    // Thong ke theo ngay (trong thang dang chon)
    const days = Object.keys(statsData.byDay).sort((a, b) => (a < b ? 1 : -1));
    const dayBody = $('#tkByDayBody');
    dayBody.innerHTML = days.length ? days.map(d => {
      const v = statsData.byDay[d];
      return `<tr><td>${formatDateVN(d)}</td><td class="amount-cell" style="color:var(--income)">${formatMoney(v.thu)}</td><td class="amount-cell" style="color:var(--expense)">${formatMoney(v.chi)}</td><td>${formatMoney(v.thu - v.chi)}</td></tr>`;
    }).join('') : `<tr><td colspan="4"><div class="empty-state">Chưa có dữ liệu trong tháng này.</div></td></tr>`;

    // Thong ke theo thang (toan bo)
    const months = Object.keys(statsData.byMonth).sort((a, b) => (a < b ? 1 : -1));
    const monthBody = $('#tkByMonthBody');
    monthBody.innerHTML = months.length ? months.map(m => {
      const v = statsData.byMonth[m];
      return `<tr><td>${monthLabelVN(m)}</td><td class="amount-cell" style="color:var(--income)">${formatMoney(v.thu)}</td><td class="amount-cell" style="color:var(--expense)">${formatMoney(v.chi)}</td><td>${formatMoney(v.thu - v.chi)}</td></tr>`;
    }).join('') : `<tr><td colspan="4"><div class="empty-state">Chưa có dữ liệu.</div></td></tr>`;
  } catch (err) {
    console.error(err);
  }
}

function renderSimpleTable(sel, list, keyPrefix) {
  const body = $(sel);
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="4"><div class="empty-state">Không có dữ liệu.</div></td></tr>`;
    return;
  }
  body.innerHTML = list.map(t => `
    <tr>
      <td>${formatDateVN(t.date)}</td>
      <td>${escapeHtml(t.name)}</td>
      <td class="amount-cell">${formatMoney(t.amount)}</td>
      <td>${escapeHtml(t.note || '-')}</td>
    </tr>`).join('');
}

// =====================================================
// 7. TAB LICH SU DU LIEU
// =====================================================
let allTransactionsCache = [];

async function loadLichSu() {
  const month = $('#historyMonthFilter').value;
  const search = $('#historySearch').value.trim().toLowerCase();
  try {
    const { transactions } = await Api.listTransactions(month ? { month } : {});
    allTransactionsCache = transactions;
    const filtered = search
      ? transactions.filter(t => t.name.toLowerCase().includes(search))
      : transactions;

    const body = $('#historyBody');
    if (!filtered.length) {
      body.innerHTML = `<tr><td colspan="6"><div class="empty-state">Không tìm thấy giao dịch phù hợp.</div></td></tr>`;
      return;
    }
    body.innerHTML = filtered.map(t => `
      <tr class="row-${t.type}">
        <td>${formatDateVN(t.date)}</td>
        <td><span class="type-tag ${t.type}">${t.type === 'thu' ? 'Khoản thu' : 'Khoản chi'}</span></td>
        <td>${escapeHtml(t.name)}</td>
        <td class="amount-cell">${t.type === 'thu' ? '+' : '-'} ${formatMoney(t.amount)}</td>
        <td>${escapeHtml(t.note || '-')}</td>
        <td><div class="row-actions"><button class="icon-btn danger" data-id="${t.id}" title="Xóa">${ICONS.trash}</button></div></td>
      </tr>`).join('');
    bindRowActions(body, null);
  } catch (err) {
    console.error(err);
  }
}

function exportHistoryCsv() {
  if (!allTransactionsCache.length) { alert('Không có dữ liệu để xuất.'); return; }
  const header = ['Ngày', 'Loại', 'Tên khoản', 'Số tiền (đ)', 'Ghi chú'];
  const rows = allTransactionsCache.map(t => [
    formatDateVN(t.date),
    t.type === 'thu' ? 'Khoản thu' : 'Khoản chi',
    t.name,
    t.amount,
    (t.note || '').replace(/\n/g, ' '),
  ]);
  const csvContent = [header, ...rows]
    .map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lich-su-giao-dich-${currentMonthStr()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// =====================================================
// 8. KHOI TAO KHI TAI TRANG (kiem tra dang nhap san co)
// =====================================================
(async function init() {
  const token = getToken();
  if (!token) return; // giu man hinh dang nhap mac dinh
  try {
    const { user } = await Api.me();
    setStoredUser(user);
    $('#loginScreen').classList.add('hidden');
    $('#appShell').classList.remove('hidden');
    $('#sidebarName').textContent = user.displayName;
    $('#mobileName').textContent = user.displayName;
    renderNav();
    $('#logoutBtn').addEventListener('click', logout);
    $('#logoutBtnMobile').addEventListener('click', logout);
    $('#thuDate').value = todayStr();
    $('#chiDate').value = todayStr();
    $('#homeMonthPicker').value = currentMonthStr();
    $('#statsMonthPicker').value = currentMonthStr();
    $('#homeMonthPicker').addEventListener('change', (e) => loadDashboard(e.target.value));
    $('#statsMonthPicker').addEventListener('change', (e) => loadThongKe(e.target.value));
    $('#historyMonthFilter').addEventListener('change', loadLichSu);
    $('#historySearch').addEventListener('input', loadLichSu);
    $('#exportCsvBtn').addEventListener('click', exportHistoryCsv);
    $('#formThu').addEventListener('submit', (e) => handleTransactionSubmit(e, 'thu'));
    $('#formChi').addEventListener('submit', (e) => handleTransactionSubmit(e, 'chi'));
    navigateTo('home');
  } catch (err) {
    clearToken(); // token het han / khong hop le
  }
})();
