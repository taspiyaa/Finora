/* =============================================================
   FINORA — ADVANCED STUDENT PERSONAL FINANCE TRACKER
   Frontend: HTML + CSS + JavaScript + Chart.js
   Storage: Browser localStorage
============================================================= */

const STORAGE_KEY = 'finora_advanced_student_finance_v2';

const CATEGORIES = {
  expense: ['Food', 'Transport', 'Education', 'Shopping', 'Entertainment', 'Health', 'Bills', 'Housing', 'Subscriptions', 'Debt repayment', 'Other'],
  income: ['Allowance', 'Salary', 'Freelancing', 'Scholarship', 'Tutoring', 'Gift', 'Loan received', 'Other income']
};

const CATEGORY_META = {
  Food: { icon: 'utensils', emoji: '🍜', color: '#ff8a65' },
  Transport: { icon: 'bus-front', emoji: '🚌', color: '#4e9cf5' },
  Education: { icon: 'graduation-cap', emoji: '📚', color: '#8b70f7' },
  Shopping: { icon: 'shopping-bag', emoji: '🛍️', color: '#e879b3' },
  Entertainment: { icon: 'gamepad-2', emoji: '🎮', color: '#f1b546' },
  Health: { icon: 'heart-pulse', emoji: '💊', color: '#18b99a' },
  Bills: { icon: 'receipt', emoji: '🧾', color: '#8190b5' },
  Housing: { icon: 'house', emoji: '🏠', color: '#d58a5d' },
  Subscriptions: { icon: 'play-circle', emoji: '▶️', color: '#b27bea' },
  'Debt repayment': { icon: 'hand-coins', emoji: '🤝', color: '#3db7b2' },
  Other: { icon: 'package', emoji: '📦', color: '#a2a7b9' },
  Allowance: { icon: 'wallet', emoji: '💰', color: '#13b99a' },
  Salary: { icon: 'briefcase-business', emoji: '💼', color: '#4e9cf5' },
  Freelancing: { icon: 'laptop', emoji: '💻', color: '#8b70f7' },
  Scholarship: { icon: 'award', emoji: '🎓', color: '#e879b3' },
  Tutoring: { icon: 'book-open', emoji: '📖', color: '#20a8bd' },
  Gift: { icon: 'gift', emoji: '🎁', color: '#f1b546' },
  'Loan received': { icon: 'hand-coins', emoji: '🤝', color: '#13b99a' },
  'Other income': { icon: 'circle-dollar-sign', emoji: '💵', color: '#9aa0b8' }
};

const ACCOUNT_META = {
  cash: { icon: 'banknote', color: '#13b99a', pale: '#dff8f1', label: 'Cash wallet' },
  bank: { icon: 'landmark', color: '#4e83ed', pale: '#e5efff', label: 'Bank account' },
  mobile: { icon: 'smartphone', color: '#8b6bf2', pale: '#eee9ff', label: 'Mobile wallet' },
  savings: { icon: 'piggy-bank', color: '#e7a841', pale: '#fff3d9', label: 'Savings account' }
};

const CHART_COLORS = ['#705cf3', '#ff806f', '#19b99a', '#4f9bf4', '#e778b1', '#f3b64e', '#8f78dc', '#2aafc1', '#d28d62', '#9ea4b8'];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

let state;
let currency = '৳';
let charts = {};
let toastTimeout;
let calendarCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let selectedCalendarDate = null;
let activeForecastHorizon = 7;


/* ------------------------------ DATE / ID HELPERS ------------------------------ */

function localISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  return `${y}-${m}-${d}`;
}

function daysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);

  return localISO(date);
}

function monthKey(date) {
  return String(date).slice(0, 7);
}

function parseISO(value) {
  return new Date(`${value}T12:00:00`);
}

function addMonthsISO(value, months) {
  const date = parseISO(value);
  const day = date.getDate();

  date.setDate(1);
  date.setMonth(date.getMonth() + months);

  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

  date.setDate(Math.min(day, lastDay));

  return localISO(date);
}

function addFrequency(value, frequency) {
  if (frequency === 'weekly') {
    const date = parseISO(value);
    date.setDate(date.getDate() + 7);

    return localISO(date);
  }

  if (frequency === 'quarterly') {
    return addMonthsISO(value, 3);
  }

  return addMonthsISO(value, 1);
}

function makeId() {
  return Date.now() + Math.floor(Math.random() * 100000);
}

function formatDate(value, options = {
  day: '2-digit',
  month: 'short',
  year: 'numeric'
}) {
  if (!value) return 'Not set';

  return parseISO(value).toLocaleDateString('en-GB', options);
}

function daysBetween(a, b) {
  return Math.round((parseISO(b) - parseISO(a)) / 86400000);
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

function money(value, decimals = 0) {
  const number = Number(value) || 0;

  return `${currency} ${number.toLocaleString('en-BD', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
}

function icon(name, size = 15) {
  return `<i data-lucide="${name}" width="${size}" height="${size}"></i>`;
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}


/* ------------------------------ DEMO DATA ------------------------------ */

function seedData() {

  const accounts = [
    {
      id: 'acc-cash',
      name: 'Campus cash',
      type: 'cash',
      openingBalance: 3200,
      note: 'Daily spending wallet'
    },
    {
      id: 'acc-bank',
      name: 'Student bank',
      type: 'bank',
      openingBalance: 18500,
      note: 'Personal savings account'
    },
    {
      id: 'acc-bkash',
      name: 'bKash wallet',
      type: 'mobile',
      openingBalance: 2400,
      note: 'Mobile financial service'
    }
  ];

  const tx = [];

  const pushTx = (
    title,
    type,
    amount,
    category,
    daysAgo,
    accountId,
    note = '',
    status = 'posted',
    merchant = ''
  ) => {
    tx.push({
      id: makeId(),
      title,
      type,
      amount,
      category,
      date: daysFromNow(-daysAgo),
      accountId,
      toAccountId: null,
      status,
      note,
      merchant,
      tags: '',
      createdAt: new Date().toISOString()
    });
  };

  pushTx('Monthly allowance', 'income', 12500, 'Allowance', 3, 'acc-bank', 'Monthly support from family', 'posted', 'Family');
  pushTx('Campus lunch', 'expense', 280, 'Food', 1, 'acc-cash', 'Lunch between classes', 'posted', 'Campus cafe');
  pushTx('University commute', 'expense', 140, 'Transport', 1, 'acc-bkash', 'Bus and rickshaw', 'posted', 'Transport');
  pushTx('UIU course materials', 'expense', 1250, 'Education', 4, 'acc-bank', 'Reference books and printouts', 'posted', 'University store');
  pushTx('Freelance landing page', 'income', 4500, 'Freelancing', 8, 'acc-bkash', 'Website design project', 'posted', 'Client');
  pushTx('Coffee with friends', 'expense', 220, 'Food', 5, 'acc-cash', 'Weekend coffee', 'posted', 'Coffee shop');
  pushTx('Mobile recharge', 'expense', 199, 'Bills', 7, 'acc-bkash', '', 'posted', 'Mobile operator');
  pushTx('New notebook', 'expense', 180, 'Education', 10, 'acc-cash', '', 'posted', 'Stationery');
  pushTx('Tutoring payment', 'income', 3000, 'Tutoring', 13, 'acc-bank', 'Weekly tutoring', 'posted', 'Student');
  pushTx('Movie night', 'expense', 480, 'Entertainment', 15, 'acc-bkash', '', 'posted', 'Cinema');
  pushTx('Groceries', 'expense', 950, 'Food', 18, 'acc-cash', 'Shared groceries', 'posted', 'Super shop');
  pushTx('Emergency fund transfer', 'transfer', 1000, 'Transfer', 20, 'acc-bank', 'Move to cash wallet', 'posted', '');
  tx[tx.length - 1].toAccountId = 'acc-cash';
  pushTx('Scholarship stipend', 'income', 8000, 'Scholarship', 34, 'acc-bank', '', 'posted', 'University');
  pushTx('Monthly room rent', 'expense', 4500, 'Housing', 36, 'acc-bank', 'Shared accommodation', 'posted', 'Landlord');
  pushTx('Food and groceries', 'expense', 1350, 'Food', 40, 'acc-cash', '', 'posted', 'Super shop');
  pushTx('Online learning plan', 'expense', 599, 'Subscriptions', 44, 'acc-bkash', '', 'posted', 'Learning platform');
  pushTx('Freelance logo design', 'income', 2200, 'Freelancing', 49, 'acc-bank', '', 'posted', 'Client');
  pushTx('Transport pass', 'expense', 800, 'Transport', 51, 'acc-cash', '', 'posted', 'Transit');
  pushTx('Medical supplies', 'expense', 420, 'Health', 56, 'acc-bkash', '', 'posted', 'Pharmacy');
  pushTx('Allowance', 'income', 11500, 'Allowance', 65, 'acc-bank', '', 'posted', 'Family');
  pushTx('Semester books', 'expense', 2100, 'Education', 68, 'acc-bank', '', 'posted', 'Bookshop');
  pushTx('Clothes', 'expense', 1850, 'Shopping', 73, 'acc-bkash', '', 'posted', 'Retail');
  pushTx('Tutoring payment', 'income', 2800, 'Tutoring', 80, 'acc-bank', '', 'posted', 'Student');
  pushTx('Food delivery', 'expense', 620, 'Food', 84, 'acc-cash', '', 'posted', 'Food delivery');
  pushTx('Monthly allowance', 'income', 12000, 'Allowance', 96, 'acc-bank', '', 'posted', 'Family');
  pushTx('Transport expenses', 'expense', 730, 'Transport', 98, 'acc-cash', '', 'posted', 'Transport');

  return {
    version: 2,
    profileName: 'Alex Rahman',
    currency: '৳',
    accounts,
    transactions: tx,

    budgets: [
      { id: makeId(), category: 'Food', limit: 3500, period: 'monthly' },
      { id: makeId(), category: 'Transport', limit: 1600, period: 'monthly' },
      { id: makeId(), category: 'Education', limit: 3000, period: 'monthly' },
      { id: makeId(), category: 'Shopping', limit: 2000, period: 'monthly' },
      { id: makeId(), category: 'Entertainment', limit: 1200, period: 'monthly' }
    ],

    goals: [
      { id: makeId(), name: 'New laptop', target: 65000, saved: 24500, date: daysFromNow(120), type: 'education' },
      { id: makeId(), name: 'Emergency fund', target: 30000, saved: 12500, date: daysFromNow(180), type: 'emergency' },
      { id: makeId(), name: 'Cox’s Bazar trip', target: 18000, saved: 7200, date: daysFromNow(95), type: 'travel' }
    ],

    recurring: [
      { id: makeId(), title: 'Monthly room rent', type: 'expense', amount: 4500, category: 'Housing', accountId: 'acc-bank', frequency: 'monthly', nextDate: daysFromNow(6), active: true, lastProcessedDate: null },
      { id: makeId(), title: 'Family allowance', type: 'income', amount: 12000, category: 'Allowance', accountId: 'acc-bank', frequency: 'monthly', nextDate: daysFromNow(10), active: true, lastProcessedDate: null },
      { id: makeId(), title: 'Weekly transport pass', type: 'expense', amount: 350, category: 'Transport', accountId: 'acc-bkash', frequency: 'weekly', nextDate: daysFromNow(2), active: true, lastProcessedDate: null }
    ],

    subscriptions: [
      { id: makeId(), name: 'Spotify Student', amount: 149, cycle: 'monthly', nextDate: daysFromNow(5), accountId: 'acc-bkash', status: 'active' },
      { id: makeId(), name: 'Learning platform', amount: 599, cycle: 'monthly', nextDate: daysFromNow(11), accountId: 'acc-bank', status: 'active' },
      { id: makeId(), name: 'Cloud storage', amount: 250, cycle: 'monthly', nextDate: daysFromNow(18), accountId: 'acc-bkash', status: 'active' }
    ],

    loans: [
      { id: makeId(), party: 'Roommate — shared utilities', direction: 'lent', principal: 2400, paid: 1000, dueDate: daysFromNow(14), note: 'Shared electricity and internet' },
      { id: makeId(), party: 'Personal borrowing', direction: 'borrowed', principal: 5000, paid: 1800, dueDate: daysFromNow(25), note: 'Short-term personal loan' }
    ],

    activity: [
      {
        id: makeId(),
        action: 'Demo workspace created',
        detail: 'Sample financial records loaded for the project demonstration.',
        date: new Date().toISOString(),
        kind: 'system'
      }
    ]
  };
}


/* ------------------------------ LOAD / SAVE DATA ------------------------------ */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (raw) {
      const parsed = JSON.parse(raw);

      const required = [
        'accounts',
        'transactions',
        'budgets',
        'goals',
        'recurring',
        'subscriptions',
        'loans',
        'activity'
      ];

      if (parsed && required.every(key => Array.isArray(parsed[key]))) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn('Finora local data could not be read:', error);
  }

  const fresh = seedData();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));

  return fresh;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error('Finora could not save local data:', error);
    showToast('Storage is full. Export your data before continuing.');
  }
}

function logActivity(action, detail, kind = 'record') {
  state.activity.unshift({
    id: makeId(),
    action,
    detail,
    date: new Date().toISOString(),
    kind
  });

  state.activity = state.activity.slice(0, 150);
}

function commit(action, detail, kind = 'record') {
  logActivity(action, detail, kind);
  saveState();
  renderAll();
}


/* ------------------------------ FINANCIAL CALCULATIONS ------------------------------ */

function isPosted(t) {
  return t.status !== 'pending' && t.status !== 'cancelled';
}

function currentMonthTx() {
  const key = monthKey(localISO());

  return state.transactions.filter(
    t => monthKey(t.date) === key && isPosted(t)
  );
}

function totalType(list, type) {
  return list
    .filter(t => t.type === type)
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
}

function accountBalance(accountId) {
  const account = state.accounts.find(a => a.id === accountId);

  if (!account) return 0;

  let balance = Number(account.openingBalance || 0);

  state.transactions.filter(isPosted).forEach(t => {
    const amount = Number(t.amount || 0);

    if (t.type === 'income' && t.accountId === accountId) {
      balance += amount;
    }

    if (t.type === 'expense' && t.accountId === accountId) {
      balance -= amount;
    }

    if (t.type === 'transfer') {
      if (t.accountId === accountId) balance -= amount;
      if (t.toAccountId === accountId) balance += amount;
    }
  });

  return balance;
}

function totalBalance() {
  return state.accounts.reduce((sum, a) => sum + accountBalance(a.id), 0);
}

function accountName(id) {
  return state.accounts.find(a => a.id === id)?.name || 'Unknown account';
}

function monthlyStats(date = new Date()) {
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

  const list = state.transactions.filter(
    t => monthKey(t.date) === key && isPosted(t)
  );

  const income = totalType(list, 'income');
  const expense = totalType(list, 'expense');

  return {
    list,
    income,
    expense,
    net: income - expense,
    savingsRate: income > 0 ? ((income - expense) / income) * 100 : 0
  };
}

function budgetSpent(category) {
  return currentMonthTx()
    .filter(t => t.type === 'expense' && t.category === category)
    .reduce((sum, t) => sum + Number(t.amount), 0);
}

function budgetMetrics() {
  const totalLimit = state.budgets.reduce((s, b) => s + Number(b.limit), 0);
  const totalSpent = state.budgets.reduce((s, b) => s + budgetSpent(b.category), 0);

  return {
    totalLimit,
    totalSpent,
    remaining: totalLimit - totalSpent,
    utilisation: totalLimit > 0 ? totalSpent / totalLimit * 100 : 0
  };
}

function loanOutstanding(loan) {
  return Math.max(0, Number(loan.principal) - Number(loan.paid));
}

function recurringLabel(frequency) {
  return ({
    weekly: 'Weekly',
    monthly: 'Monthly',
    quarterly: 'Quarterly'
  })[frequency] || frequency;
}

function accountMeta(account) {
  return ACCOUNT_META[account?.type] || ACCOUNT_META.cash;
}

function categoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}

function expenseForLastDays(days) {
  const start = daysFromNow(-days + 1);

  return state.transactions
    .filter(t =>
      t.type === 'expense' &&
      isPosted(t) &&
      t.date >= start &&
      t.date <= localISO()
    )
    .reduce((sum, t) => sum + Number(t.amount), 0);
}


/* ------------------------------ NAVIGATION + MODALS ------------------------------ */

const PAGE_NAMES = {
  dashboard: 'Overview',
  transactions: 'Transactions',
  accounts: 'My accounts',
  analytics: 'Analytics & forecast',
  budgets: 'Smart budgets',
  goals: 'Savings goals',
  recurring: 'Recurring payments',
  subscriptions: 'Subscriptions',
  debts: 'Loans & debts',
  calendar: 'Financial calendar',
  reports: 'Reports',
  activity: 'Activity log',
  settings: 'Settings'
};

function navigate(page) {
  if (!PAGE_NAMES[page]) return;

  $$('.page-section').forEach(section => {
    section.classList.toggle('active', section.id === `page-${page}`);
  });

  $$('.nav-link[data-page]').forEach(button => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  $('#breadcrumbCurrent').textContent = PAGE_NAMES[page];

  $('#sidebar').classList.remove('open');

  if (page === 'analytics') renderAnalytics();
  if (page === 'calendar') renderCalendar();

  if (page === 'reports' && !$('#reportOutput').innerHTML.trim()) {
    generateReport();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });

  refreshIcons();
}

function openModal(id) {
  const el = document.getElementById(id);

  if (el) el.classList.add('show');

  refreshIcons();
}

function closeModal(id) {
  const el = document.getElementById(id);

  if (el) el.classList.remove('show');
}

function showToast(message) {
  const toast = $('#toast');

  toast.textContent = message;
  toast.classList.add('show');

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2700);
}

function bindModalClosers() {
  $$('[data-close]').forEach(button => {
    button.addEventListener('click', () => {
      closeModal(button.dataset.close);
    });
  });

  $$('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) {
        backdrop.classList.remove('show');
      }
    });
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $$('.modal-backdrop.show').forEach(m => m.classList.remove('show'));
    }
  });
}


/* ------------------------------ FORM OPTION HELPERS ------------------------------ */

function fillSelect(select, options, selected = '') {
  if (!select) return;

  select.innerHTML = options.map(o => `
    <option value="${escapeHTML(o.value)}"
      ${String(o.value) === String(selected) ? 'selected' : ''}>
      ${escapeHTML(o.label)}
    </option>
  `).join('');
}

function accountOptions(selected = '') {
  return state.accounts.map(a => ({
    value: a.id,
    label: a.name
  }));
}

function categoryOptions(type) {
  const list = type === 'income' ? CATEGORIES.income : CATEGORIES.expense;

  return list.map(c => ({
    value: c,
    label: c
  }));
}

function populateFormOptions() {
  fillSelect($('#transactionAccount'), accountOptions(state.accounts[0]?.id));

  fillSelect(
    $('#transferToAccount'),
    accountOptions(state.accounts[1]?.id || state.accounts[0]?.id)
  );

  fillSelect($('#budgetCategory'), categoryOptions('expense'));
  fillSelect($('#recurringAccount'), accountOptions(state.accounts[0]?.id));
  fillSelect($('#subscriptionAccount'), accountOptions(state.accounts[0]?.id));
  fillSelect($('#recurringCategory'), categoryOptions('expense'));
  fillSelect($('#transactionCategory'), categoryOptions('expense'));

  fillSelect(
    $('#transactionCategoryFilter'),
    [
      { value: 'all', label: 'All categories' },
      ...[...CATEGORIES.expense, ...CATEGORIES.income].map(c => ({
        value: c,
        label: c
      }))
    ]
  );

  fillSelect(
    $('#transactionAccountFilter'),
    [
      { value: 'all', label: 'All accounts' },
      ...accountOptions()
    ]
  );
}

function setTransactionType(type) {
  $('#transactionType').value = type;

  $$('#transactionTypeSegment button').forEach(button => {
    button.classList.toggle('active', button.dataset.type === type);
  });

  const transfer = type === 'transfer';

  $('#transactionCategoryWrap').classList.toggle('hidden', transfer);
  $('#transferToWrap').classList.toggle('hidden', !transfer);
  $('#transactionCategory').required = !transfer;

  if (!transfer) {
    fillSelect($('#transactionCategory'), categoryOptions(type));
  }
}

function openTransactionModal() {
  $('#transactionForm').reset();
  $('#transactionDate').value = localISO();

  populateFormOptions();
  setTransactionType('expense');

  openModal('transactionModal');
}


/* ------------------------------ PROFILE + TOPBAR ------------------------------ */

function renderProfile() {
  const name = state.profileName || 'Student';

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(x => x[0]?.toUpperCase() || '')
    .join('') || 'ST';

  $('#welcomeName').textContent = name.trim().split(/\s+/)[0];
  $('#sidebarName').textContent = name;
  $('#sidebarAvatar').textContent = initials;
  $('#topAvatar').textContent = initials;

  $('#todayDate').textContent = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  $('#profileName').value = name;
  $('#currencySelect').value = currency;
  $('#navTransactionCount').textContent = state.transactions.length;
}


/* ------------------------------ DASHBOARD RENDERERS ------------------------------ */


function renderDashboardStats() {
  const stats = monthlyStats();
  const balance = totalBalance();

  // Calculate actual savings amount
  const savings = stats.income - stats.expense;

  // Calculate savings percentage
  const savingsRate = stats.income > 0
    ? (savings / stats.income) * 100
    : 0;

  // Total balance across all accounts
  $('#totalBalance').textContent = money(balance);

  // Current month's income and expenses
  $('#monthlyIncome').textContent = money(stats.income);
  $('#monthlyExpenses').textContent = money(stats.expense);

  // Savings percentage and amount
  $('#savingsRate').textContent =
    `${savingsRate.toFixed(1)}%`;

  $('#savingsAmount').textContent =
    `Saved ${money(savings)}`;

  // Monthly cash flow
  $('#netCashflow').textContent =
    `Net ${savings < 0 ? '−' : '+'}${money(Math.abs(savings))}`;

  // Progress bars
  const scale = Math.max(stats.income, stats.expense, 1);

  $('#incomeProgress').style.width =
    `${stats.income / scale * 100}%`;

  $('#expenseProgress').style.width =
    `${stats.expense / scale * 100}%`;

  $('#savingsProgress').style.width =
    `${Math.max(0, Math.min(100, savingsRate))}%`;
}


function renderRecentTransactions() {
  const list = [...state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
    .slice(0, 5);

  $('#recentTransactions').innerHTML = list.length ? list.map(t => {
    const meta = categoryMeta(t.category);

    const symbol = t.type === 'transfer'
      ? icon('arrow-left-right')
      : icon(meta.icon);

    const amountText = t.type === 'transfer'
      ? `↔ ${money(t.amount)}`
      : `${t.type === 'income' ? '+' : '−'}${money(t.amount)}`;

    return `
      <div class="transaction-line">
        <div class="transaction-symbol ${
          t.type === 'income'
            ? 'income'
            : (
                t.category === 'Food' ? 'food' :
                t.category === 'Education' ? 'education' :
                t.category === 'Transport' ? 'transport' :
                t.category === 'Shopping' ? 'shopping' : 'other'
              )
        }">
          ${symbol}
        </div>

        <div class="transaction-line-copy">
          <strong>${escapeHTML(t.title)}</strong>
          <span>
            ${escapeHTML(t.category || 'Transfer')} ·
            ${formatDate(t.date, { day: '2-digit', month: 'short' })}
          </span>
        </div>

        <div class="transaction-line-amount ${
          t.type === 'income' ? 'amount-income' :
          t.type === 'expense' ? 'amount-expense' : ''
        }">
          ${amountText}
        </div>
      </div>
    `;
  }).join('') : '<div class="empty-state">No transactions recorded yet.</div>';
}

function renderSpendingLegend() {
  const expenses = currentMonthTx().filter(t => t.type === 'expense');

  const totals = {};

  expenses.forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
  });

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  $('#donutTotal').textContent = money(
    entries.reduce((s, e) => s + e[1], 0)
  );

  $('#categoryLegend').innerHTML = entries.length
    ? entries.slice(0, 6).map(([cat, amount]) => `
        <div class="category-legend-item">
          <i class="legend-swatch" style="background:${categoryMeta(cat).color}"></i>
          <span>${escapeHTML(cat)}</span>
          <strong>${money(amount)}</strong>
        </div>
      `).join('')
    : '<div class="empty-state">No expense data yet.</div>';

  makeCategoryChart(entries);
}

function renderDashboardAccounts() {
  $('#dashboardAccounts').innerHTML = state.accounts.slice(0, 3).map(a => {
    const meta = accountMeta(a);

    return `
      <div class="account-mini">
        <div class="account-mini-icon" style="color:${meta.color};background:${meta.pale}">
          ${icon(meta.icon)}
        </div>
        <span>${escapeHTML(a.name)}</span>
        <strong>${money(accountBalance(a.id))}</strong>
      </div>
    `;
  }).join('') || '<div class="empty-state">Create an account to get started.</div>';
}

function renderDashboardBudgets() {
  const budgets = state.budgets.slice(0, 4);

  $('#dashboardBudgets').innerHTML = budgets.length
    ? budgets.map(b => {
        const spent = budgetSpent(b.category);
        const percent = b.limit > 0 ? spent / b.limit * 100 : 0;

        const cls = percent >= 100
          ? 'over'
          : percent >= 75 ? 'warning' : '';

        return `
          <div class="budget-mini-row">
            <div class="budget-mini-top">
              <strong>${escapeHTML(b.category)}</strong>
              <span>${money(spent)} / ${money(b.limit)}</span>
            </div>
            <div class="progress-track">
              <i class="progress-fill ${cls}" style="width:${Math.min(100, percent)}%"></i>
            </div>
          </div>
        `;
      }).join('')
    : '<div class="empty-state">No budgets set up yet.</div>';
}

function buildInsights() {
  const insights = [];
  const stats = monthlyStats();

  if (stats.income > 0) {
    const rate = stats.savingsRate;

    insights.push({
      icon: rate >= 15 ? 'badge-check' : 'lightbulb',
      cls: rate >= 15 ? 'good' : '',
      title: rate >= 15
        ? 'Positive savings momentum'
        : 'Make room for savings',
      text: rate >= 15
        ? `You have retained ${rate.toFixed(1)}% of this month's income so far.`
        : 'Try setting aside a fixed amount as soon as income arrives.'
    });
  }

  const over = state.budgets.filter(b => budgetSpent(b.category) > b.limit);

  if (over.length) {
    insights.push({
      icon: 'alert-triangle',
      cls: 'warn',
      title: 'Budget limit crossed',
      text: `${over.map(b => b.category).join(', ')} ${over.length === 1 ? 'is' : 'are'} above the planned limit.`
    });
  }

  const soon = upcomingEvents(7).length;

  if (soon) {
    insights.push({
      icon: 'calendar-clock',
      cls: '',
      title: `${soon} upcoming commitment${soon === 1 ? '' : 's'}`,
      text: 'Review renewals and recurring payments due in the next seven days.'
    });
  }

  const largest = Object.entries(
    currentMonthTx()
      .filter(t => t.type === 'expense')
      .reduce((o, t) => {
        o[t.category] = (o[t.category] || 0) + Number(t.amount);
        return o;
      }, {})
  ).sort((a, b) => b[1] - a[1])[0];

  if (largest) {
    insights.push({
      icon: 'chart-no-axes-combined',
      cls: '',
      title: `${largest[0]} is your top category`,
      text: `You have spent ${money(largest[1])} in this category this month.`
    });
  }

  return insights.slice(0, 3);
}

function renderInsights() {
  const insights = buildInsights();

  $('#dashboardInsights').innerHTML = insights.length
    ? insights.map(item => `
        <div class="insight-row">
          <div class="insight-icon ${item.cls}">${icon(item.icon)}</div>
          <div class="insight-copy">
            <strong>${escapeHTML(item.title)}</strong>
            <p>${escapeHTML(item.text)}</p>
          </div>
        </div>
      `).join('')
    : '<div class="empty-state">Your financial insights will appear as you add records.</div>';
}

function renderDashboard() {
  renderDashboardStats();
  renderRecentTransactions();
  renderSpendingLegend();
  renderDashboardAccounts();
  renderDashboardBudgets();
  renderInsights();

  makeCashflowChart();
}


/* ------------------------------ CHARTS ------------------------------ */

function destroyChart(key) {
  if (charts[key]) {
    charts[key].destroy();
    delete charts[key];
  }
}


function makeCashflowChart() {
  if (!window.Chart || !$('#cashflowChart')) return;

  const months = Number($('#cashflowRange')?.value || 6);
  const now = new Date();

  const labels = [];
  const incomes = [];
  const expenses = [];

  for (let offset = months - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    labels.push(
      months === 12
        ? d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
        : d.toLocaleDateString('en-US', { month: 'short' })
    );

    const items = state.transactions.filter(
      t => monthKey(t.date) === key && isPosted(t)
    );

    incomes.push(totalType(items, 'income'));
    expenses.push(totalType(items, 'expense'));
  }

  // Calculate net cashflow for the selected range.
  const rangeIncome = incomes.reduce((sum, amount) => sum + amount, 0);
  const rangeExpenses = expenses.reduce((sum, amount) => sum + amount, 0);
  const rangeNet = rangeIncome - rangeExpenses;

  const netCashflow = $('#netCashflow');

  if (netCashflow) {
    netCashflow.textContent =
      `Net ${rangeNet < 0 ? '−' : '+'}${money(Math.abs(rangeNet))}`;
  }

  destroyChart('cashflow');

  const ctx = $('#cashflowChart').getContext('2d');

  // Income gradient
  const incomeGradient = ctx.createLinearGradient(0, 0, 0, 230);
  incomeGradient.addColorStop(0, 'rgba(249,115,22,.22)');
  incomeGradient.addColorStop(1, 'rgba(249,115,22,0)');

  // Expense gradient
  const expenseGradient = ctx.createLinearGradient(0, 0, 0, 230);
  expenseGradient.addColorStop(0, 'rgba(24,24,27,.12)');
  expenseGradient.addColorStop(1, 'rgba(24,24,27,0)');

  charts.cashflow = new Chart(ctx, {
    type: 'line',

    data: {
      labels,

      datasets: [
        {
          label: 'Income',
          data: incomes,
          borderColor: '#f97316',
          backgroundColor: incomeGradient,
          pointBackgroundColor: '#f97316',
          pointBorderColor: '#ffffff',
          fill: true,
          tension: .38,
          borderWidth: 2.5,
          pointRadius: 3,
          pointHoverRadius: 5
        },
        {
          label: 'Expenses',
          data: expenses,
          borderColor: '#18181b',
          backgroundColor: expenseGradient,
          pointBackgroundColor: '#18181b',
          pointBorderColor: '#ffffff',
          fill: true,
          tension: .38,
          borderWidth: 2.5,
          pointRadius: 3,
          pointHoverRadius: 5
        }
      ]
    },

    options: chartOptions('BDT')
  });
}

function makeCategoryChart(entries) {
  if (!window.Chart || !$('#categoryChart')) return;

  destroyChart('category');

  const canvas = $('#categoryChart');
  const hasExpenses = entries.length > 0;

  charts.category = new Chart(canvas, {
    type: 'doughnut',

    data: {
      labels: hasExpenses
        ? entries.map(x => x[0])
        : ['No expenses yet'],

      datasets: [{
        data: hasExpenses
          ? entries.map(x => x[1])
          : [1],

        backgroundColor: hasExpenses
          ? entries.map(x => categoryMeta(x[0]).color)
          : ['#e5e7eb'],

        borderWidth: 3,
        borderColor: '#ffffff',
        hoverOffset: hasExpenses ? 5 : 0
      }]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '75%',

      plugins: {
        legend: { display: false },

        tooltip: {
          enabled: hasExpenses,
          backgroundColor: '#242747',
          padding: 10,
          titleFont: { family: 'DM Sans', size: 10 },
          bodyFont: { family: 'DM Sans', size: 9 },

          callbacks: {
            label: c => ` ${c.label}: ${money(c.raw)}`
          }
        }
      }
    }
  });
}


function chartOptions(axisLabel = '') {
  return {
    responsive: true,
    maintainAspectRatio: false,

    interaction: {
      intersect: false,
      mode: 'index'
    },

    plugins: {
      legend: { display: false },

      tooltip: {
        backgroundColor: '#242747',
        padding: 10,
        titleFont: { family: 'DM Sans', size: 10 },
        bodyFont: { family: 'DM Sans', size: 9 },

        callbacks: {
          label: c => `${c.dataset.label}: ${money(c.raw)}`
        }
      }
    },

    scales: {
      x: {
        grid: { display: false },
        border: { display: false },

        ticks: {
          color: '#a1a4b9',
          font: { family: 'DM Sans', size: 8 }
        }
      },

      y: {
        beginAtZero: true,

        grid: {
          color: '#f0f1f7',
          drawTicks: false
        },

        border: {
          display: false,
          dash: [3, 4]
        },

        ticks: {
          color: '#a1a4b9',
          font: { family: 'DM Sans', size: 8 },
          maxTicksLimit: 5,

          callback: v =>
            `${currency}${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`
        }
      }
    }
  };
}


/* ------------------------------ TRANSACTIONS ------------------------------ */


function getFilteredTransactions() {
  const search = ($('#transactionSearch')?.value || '').trim().toLowerCase();
  const type = $('#transactionTypeFilter')?.value || 'all';
  const category = $('#transactionCategoryFilter')?.value || 'all';
  const account = $('#transactionAccountFilter')?.value || 'all';
  const from = $('#transactionFromDate')?.value || '';
  const to = $('#transactionToDate')?.value || '';

  return [...state.transactions].filter(t => {
    const haystack = [
      t.title,
      t.category,
      t.merchant,
      t.note,
      t.tags,
      t.type,
      accountName(t.accountId),
      accountName(t.toAccountId)
    ].join(' ').toLowerCase();

    return (
      (!search || haystack.includes(search)) &&
      (type === 'all' || t.type === type) &&
      (category === 'all' || t.category === category) &&
      (
        account === 'all' ||
        t.accountId === account ||
        t.toAccountId === account
      ) &&
      (!from || t.date >= from) &&
      (!to || t.date <= to)
    );
  }).sort((a, b) =>
    b.date.localeCompare(a.date) || b.id - a.id
  );
}

function renderTransactionTable() {
  const list = getFilteredTransactions();

  $('#transactionCount').textContent =
    `${list.length} matching record${list.length === 1 ? '' : 's'} · ${state.transactions.length} total`;

  $('#navTransactionCount').textContent = state.transactions.length;

  const income = totalType(list, 'income');
  const expense = totalType(list, 'expense');
  const transfers = list.filter(t => t.type === 'transfer').length;

  $('#transactionSummary').innerHTML =
    stripCard(
      'Income in result',
      money(income),
      `${list.filter(t => t.type === 'income').length} records`
    ) +
    stripCard(
      'Expenses in result',
      money(expense),
      `${list.filter(t => t.type === 'expense').length} records`
    ) +
    stripCard(
      'Transfers',
      String(transfers),
      'Between your own accounts'
    );

  if (!list.length) {
    $('#transactionTable').innerHTML = '';
    $('#transactionEmpty').classList.remove('hidden');
    return;
  }

  $('#transactionEmpty').classList.add('hidden');

  $('#transactionTable').innerHTML = list.map(t => {
    const meta = categoryMeta(t.category);

    const typeLabel = t.type === 'transfer'
      ? 'Transfer'
      : t.type[0].toUpperCase() + t.type.slice(1);

    const amountPrefix = t.type === 'income'
      ? '+'
      : t.type === 'expense' ? '−' : '↔';

    const destination = t.type === 'transfer'
      ? ` → ${escapeHTML(accountName(t.toAccountId))}`
      : '';

    return `
      <tr>
        <td>
          ${escapeHTML(t.title)}
          ${t.merchant ? `<small style="display:block;color:#a4a7b9;font-size:7px;margin-top:3px">${escapeHTML(t.merchant)}</small>` : ''}
        </td>

        <td>
          <span style="color:${meta.color};font-weight:800">${typeLabel}</span>
          <small style="display:block;color:#a0a3b7;font-size:7px;margin-top:3px">
            ${escapeHTML(t.category || 'Internal movement')}
          </small>
        </td>

        <td>
          ${escapeHTML(accountName(t.accountId))}${destination}
        </td>

        <td>
          ${formatDate(t.date, {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          })}
        </td>

        <td>
          <span class="status-pill ${
            t.status === 'pending' ? 'status-pending' : 'status-posted'
          }">${escapeHTML(t.status || 'posted')}</span>
        </td>

        <td class="table-amount ${
          t.type === 'income'
            ? 'amount-income'
            : t.type === 'expense' ? 'amount-expense' : ''
        }">
          ${amountPrefix} ${money(t.amount)}
        </td>

        <td>
          <button class="table-action"
            data-delete-transaction="${t.id}"
            title="Delete record">
            ${icon('trash-2', 13)}
          </button>
        </td>
      </tr>
    `;
  }).join('');
}


function stripCard(label, value, note) {
  return `
    <div class="strip-card">
      <span>${label}</span>
      <strong>${value}</strong>
      <small class="strip-note">${note}</small>
    </div>
  `;
}


function submitTransaction(event) {
  event.preventDefault();

  const type = $('#transactionType').value;
  const title = $('#transactionTitle').value.trim();
  const amount = Number($('#transactionAmount').value);
  const date = $('#transactionDate').value;
  const accountId = $('#transactionAccount').value;
  const toAccountId = $('#transferToAccount').value;

  const sourceExists = state.accounts.some(
    a => a.id === accountId
  );

  if (
    !title ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !date ||
    !sourceExists
  ) {
    return showToast(
      'Enter a valid title, amount, date and account.'
    );
  }

  if (type === 'transfer') {
    const destinationExists = state.accounts.some(
      a => a.id === toAccountId
    );

    if (
      !destinationExists ||
      toAccountId === accountId
    ) {
      return showToast(
        'Choose two different valid accounts for a transfer.'
      );
    }
  }

  const category = type === 'transfer'
    ? 'Transfer'
    : $('#transactionCategory').value;

  const record = {
    id: makeId(),
    title,
    type,
    amount,
    category,
    date,
    accountId,
    toAccountId: type === 'transfer' ? toAccountId : null,
    status: $('#transactionStatus').value,
    merchant: $('#transactionMerchant').value.trim(),
    tags: $('#transactionTags').value.trim(),
    note: $('#transactionNote').value.trim(),
    createdAt: new Date().toISOString()
  };

  state.transactions.push(record);

  closeModal('transactionModal');
  event.target.reset();

  commit(
    'Transaction created',
    `${title} · ${money(amount)} · ${type}`,
    'transaction'
  );

  showToast('Transaction saved successfully.');
}


function deleteTransaction(id) {
  const t = state.transactions.find(x => x.id === id);

  if (!t || !confirm(`Delete “${t.title}”? This action will be recorded in the activity log.`)) {
    return;
  }

  state.transactions = state.transactions.filter(x => x.id !== id);

  commit(
    'Transaction deleted',
    `${t.title} · ${money(t.amount)}`,
    'transaction'
  );

  showToast('Transaction deleted.');
}
function deleteAllTransactions() {
  if (!state.transactions.length) {
    return showToast('There are no transactions to delete.');
  }

  if (!confirm(`Delete all ${state.transactions.length} transactions? This cannot be undone.`)) {
    return;
  }

  const count = state.transactions.length;
  state.transactions = [];

  commit(
    'All transactions deleted',
    `${count} transaction records were cleared.`,
    'transaction'
  );

  showToast('All transactions deleted.');
}


function exportCSV(rows, filename, headers) {
  if (!rows.length) {
    return showToast('There are no records to export.');
  }

  const quote = value => {
    let text = String(value ?? '');

    // Protect spreadsheet cells from formula injection.
    if (/^[=+\-@\t\r]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  const csv = [headers, ...rows]
    .map(row => row.map(quote).join(','))
    .join('\r\n');

  const blob = new Blob(['\uFEFF' + csv], {
    type: 'text/csv;charset=utf-8;'
  });

  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  // Give the browser time to start downloading.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}



function exportTransactions() {
  const transactions = getFilteredTransactions();

  if (!transactions.length) {
    return showToast('There are no matching transactions to export.');
  }

  const rows = transactions.map(t => [
    t.title,
    t.type,
    t.category,
    t.amount,
    t.date,
    accountName(t.accountId),
    t.type === 'transfer'
      ? accountName(t.toAccountId)
      : '',
    t.status || 'posted',
    t.merchant || '',
    t.tags || '',
    t.note || ''
  ]);

  exportCSV(
    rows,
    'finora-transactions.csv',
    [
      'Title',
      'Type',
      'Category',
      'Amount BDT',
      'Date',
      'From Account',
      'To Account',
      'Status',
      'Merchant',
      'Tags',
      'Note'
    ]
  );

  logActivity(
    'Transaction data exported',
    `${rows.length} filtered records exported as CSV.`,
    'report'
  );

  saveState();
  renderActivity();

  showToast(
    `${rows.length} transactions exported successfully.`
  );
}



/* ------------------------------ ACCOUNTS ------------------------------ */


function renderAccounts() {
  $('#accountTotalBalance').textContent =
    money(totalBalance());

  $('#accountGrid').innerHTML = state.accounts.map(a => {
    const meta = accountMeta(a);
    const balance = accountBalance(a.id);
    const opening = Number(a.openingBalance || 0);

    return `
      <article class="account-card"
        style="--account-color:${meta.color};--account-pale:${meta.pale}">

        <div class="account-card-top">
          <div class="account-card-icon">
            ${icon(meta.icon)}
          </div>

          <div class="account-card-actions">
            <button class="table-action"
              data-delete-account="${a.id}"
              title="Delete account">
              ${icon('trash-2', 13)}
            </button>
          </div>
        </div>

        <div class="account-card-name">
          ${escapeHTML(a.name)}
        </div>

        <div class="account-card-balance">
          ${money(balance)}
        </div>

        <div class="account-card-opening">
          Opening balance: ${money(opening)}
        </div>

        <div class="account-card-type">
          ${meta.label}
          ${a.note ? ` · ${escapeHTML(a.note)}` : ''}
        </div>

      </article>
    `;
  }).join('') ||
  '<div class="empty-state">No accounts found. Add an account to begin.</div>';
}



function submitAccount(event) {
  event.preventDefault();

  const name = $('#accountName').value.trim();
  const type = $('#accountType').value;
  const openingValue = $('#accountOpening').value;
  const opening = Number(openingValue);
  const note = $('#accountNote').value.trim();

  const validTypes = [
    'cash',
    'bank',
    'mobile',
    'savings'
  ];

  // Check account name
  if (!name || name.length > 50) {
    return showToast('Enter a valid account name.');
  }

  // Check account type
  if (!validTypes.includes(type)) {
    return showToast('Choose a valid account type.');
  }

  // Check opening balance
  if (
    openingValue.trim() === '' ||
    !Number.isFinite(opening) ||
    opening < 0
  ) {
    return showToast('Enter a valid opening balance.');
  }

  // Prevent duplicate account names
  const duplicate = state.accounts.some(
    a => a.name.trim().toLowerCase() === name.toLowerCase()
  );

  if (duplicate) {
    return showToast('An account with this name already exists.');
  }

  // Create new account
  const newAccount = {
    id: `acc-${makeId()}`,
    name,
    type,
    openingBalance: opening,
    note
  };

  state.accounts.push(newAccount);

  closeModal('accountModal');
  event.target.reset();

  commit(
    'Account created',
    `${name} · Opening balance ${money(opening)}`,
    'account'
  );

  showToast('Account created successfully.');
}


function deleteAccount(id) {
  const account = state.accounts.find(a => a.id === id);

  if (!account) return;

  const used =
    state.transactions.some(t => t.accountId === id || t.toAccountId === id) ||
    state.recurring.some(r => r.accountId === id) ||
    state.subscriptions.some(s => s.accountId === id);

  if (used) {
    return showToast('This account is linked to records. Reassign or remove those records first.');
  }

  if (state.accounts.length <= 1) {
    return showToast('Keep at least one account in Finora.');
  }

  if (!confirm(`Delete account “${account.name}”?`)) return;

  state.accounts = state.accounts.filter(a => a.id !== id);

  commit('Account deleted', account.name, 'account');

  showToast('Account deleted.');
}


/* ------------------------------ BUDGETS ------------------------------ */

function renderBudgets() {
  const m = budgetMetrics();

  $('#budgetSummary').innerHTML =
    stripCard('Total planned budget', money(m.totalLimit), 'Monthly limits across categories') +
    stripCard('Actual spending', money(m.totalSpent), `${m.utilisation.toFixed(1)}% of total budget used`) +
    stripCard('Remaining amount', money(m.remaining), m.remaining < 0 ? 'You are over the combined budget' : 'Available within your planned limits');

  $('#budgetGrid').innerHTML = state.budgets.map(b => {
    const spent = budgetSpent(b.category);
    const percent = b.limit > 0 ? spent / b.limit * 100 : 0;

    const meta = categoryMeta(b.category);
    const cls = percent >= 100 ? 'over' : percent >= 75 ? 'warning' : '';

    const alert = percent >= 100
      ? `<div class="budget-alert over">Over budget by ${money(spent - b.limit)}. Review this category.</div>`
      : percent >= 75
        ? `<div class="budget-alert">${money(b.limit - spent)} left. You are close to this limit.</div>`
        : `<div class="budget-alert" style="color:#168d77;background:#eaf9f4">${money(b.limit - spent)} available for the rest of the month.</div>`;

    return `
      <article class="budget-card">
        <div class="budget-card-top">
          <div class="budget-category-icon"
            style="--budget-color:${meta.color};background:${meta.color}">
            ${icon(meta.icon)}
          </div>
          <button class="table-action"
            data-delete-budget="${b.id}"
            title="Delete budget">
            ${icon('trash-2', 13)}
          </button>
        </div>

        <h3>${escapeHTML(b.category)}</h3>
        <p>${money(spent)} spent of ${money(b.limit)}</p>

        <div class="progress-track">
          <i class="progress-fill ${cls}"
            style="width:${Math.min(100, percent)}%">
          </i>
        </div>

        <div class="budget-card-foot">
          <span>${percent.toFixed(1)}% used</span>
          <span>Monthly budget</span>
        </div>

        ${alert}
      </article>
    `;
  }).join('') || '<div class="empty-state">No budgets yet. Create category limits to monitor spending.</div>';
}

function submitBudget(event) {
  event.preventDefault();

  const category = $('#budgetCategory').value;
  const limit = Number($('#budgetLimit').value);

  if (!category || !Number.isFinite(limit) || limit <= 0) {
    return showToast('Enter a valid category and budget amount.');
  }

  const existing = state.budgets.find(b => b.category === category);

  if (existing) {
    existing.limit = limit;
  } else {
    state.budgets.push({
      id: makeId(),
      category,
      limit,
      period: 'monthly'
    });
  }

  closeModal('budgetModal');
  event.target.reset();

  commit(
    existing ? 'Budget updated' : 'Budget created',
    `${category} · ${money(limit)}`,
    'budget'
  );

  showToast('Budget saved successfully.');
}

function deleteBudget(id) {
  const b = state.budgets.find(x => x.id === id);

  if (!b || !confirm(`Remove the ${b.category} budget?`)) return;

  state.budgets = state.budgets.filter(x => x.id !== id);

  commit('Budget deleted', b.category, 'budget');

  showToast('Budget removed.');
}


/* ------------------------------ GOALS ------------------------------ */

function renderGoals() {
  const saved = state.goals.reduce((s, g) => s + Number(g.saved), 0);
  const target = state.goals.reduce((s, g) => s + Number(g.target), 0);

  $('#goalTotalSaved').textContent = money(saved);
  $('#goalTotalTarget').textContent = money(target);

  $('#goalOverallProgress').textContent =
    `${target ? Math.min(100, saved / target * 100).toFixed(1) : 0}%`;

  const emojis = {
    personal: '🎯',
    education: '💻',
    emergency: '🛟',
    travel: '✈️'
  };

  $('#goalGrid').innerHTML = state.goals.map(g => {
    const pct = g.target > 0 ? Math.min(100, g.saved / g.target * 100) : 0;
    const remain = Math.max(0, g.target - g.saved);

    return `
      <article class="goal-card">
        <div class="goal-card-top">
          <div class="goal-emoji">${emojis[g.type] || '🎯'}</div>
          <span class="goal-percent">${pct.toFixed(1)}%</span>
        </div>

        <h3>${escapeHTML(g.name)}</h3>

        <p>
          ${g.date ? `Target date: ${formatDate(g.date)}` : 'No deadline set'}
          · ${escapeHTML(g.type)}
        </p>

        <div class="progress-track">
          <i class="progress-fill" style="width:${pct}%"></i>
        </div>

        <div class="goal-card-foot">
          <span>${money(g.saved)} saved</span>
          <span>${money(remain)} to go</span>
        </div>

        <div class="goal-card-actions">
          <button class="button button-primary" data-contribute-goal="${g.id}">+ Contribute</button>
          <button class="button button-soft" data-delete-goal="${g.id}">Delete</button>
        </div>
      </article>
    `;
  }).join('') || '<div class="empty-state">Create your first savings goal and track your progress.</div>';
}

function submitGoal(event) {
  event.preventDefault();

  const name = $('#goalName').value.trim();
  const target = Number($('#goalTarget').value);
  const saved = Number($('#goalSaved').value);
  const date = $('#goalDate').value;
  const type = $('#goalType').value;

  if (
    !name ||
    !Number.isFinite(target) ||
    target <= 0 ||
    !Number.isFinite(saved) ||
    saved < 0 ||
    saved > target
  ) {
    return showToast('Enter valid goal details. Saved amount cannot exceed the target.');
  }

  state.goals.push({
    id: makeId(),
    name,
    target,
    saved,
    date,
    type
  });

  closeModal('goalModal');
  event.target.reset();

  commit(
    'Savings goal created',
    `${name} · Target ${money(target)}`,
    'goal'
  );

  showToast('Savings goal created.');
}

function contributeGoal(id) {
  const goal = state.goals.find(g => g.id === id);

  if (!goal) return;

  const remaining = goal.target - goal.saved;

  if (remaining <= 0) {
    return showToast('You have reached this goal. Congratulations!');
  }

  const input = prompt(
    `How much would you like to contribute to ${goal.name}?\nRemaining: ${money(remaining)}`
  );

  if (input === null) return;

  const amount = Number(input);

  if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
    return showToast('Enter an amount between 0 and the remaining target.');
  }

  goal.saved += amount;

  commit(
    'Savings contribution added',
    `${goal.name} · ${money(amount)}`,
    'goal'
  );

  showToast('Contribution recorded.');
}

function deleteGoal(id) {
  const g = state.goals.find(x => x.id === id);

  if (!g || !confirm(`Delete the “${g.name}” goal?`)) return;

  state.goals = state.goals.filter(x => x.id !== id);

  commit('Savings goal deleted', g.name, 'goal');

  showToast('Goal deleted.');
}


/* ------------------------------ RECURRING ------------------------------ */

function renderRecurring() {
  const active = state.recurring.filter(r => r.active);

  const monthlyEquivalent = active.reduce((s, r) =>
    s + (
      r.type === 'expense'
        ? (
            r.frequency === 'weekly'
              ? r.amount * 4.33
              : r.frequency === 'quarterly'
                ? r.amount / 3
                : r.amount
          )
        : 0
    ), 0);

  const incomeEquivalent = active.reduce((s, r) =>
    s + (
      r.type === 'income'
        ? (
            r.frequency === 'weekly'
              ? r.amount * 4.33
              : r.frequency === 'quarterly'
                ? r.amount / 3
                : r.amount
          )
        : 0
    ), 0);

  $('#recurringSummary').innerHTML =
    stripCard('Active schedules', String(active.length), 'Currently enabled') +
    stripCard('Expected recurring expenses', money(monthlyEquivalent), 'Approximate monthly equivalent') +
    stripCard('Expected recurring income', money(incomeEquivalent), 'Approximate monthly equivalent');

  $('#recurringTable').innerHTML = state.recurring.map(r => `
    <tr>
      <td>${escapeHTML(r.title)}</td>
      <td>
        <span class="${r.type === 'income' ? 'amount-income' : 'amount-expense'}">
          ${r.type}
        </span>
      </td>
      <td>${recurringLabel(r.frequency)}</td>
      <td>${escapeHTML(accountName(r.accountId))}</td>
      <td>${formatDate(r.nextDate)}</td>
      <td class="table-amount">${money(r.amount)}</td>
      <td>
        <span class="status-pill ${r.active ? 'status-active' : 'status-paused'}">
          ${r.active ? 'ACTIVE' : 'PAUSED'}
        </span>
      </td>
      <td>
        <button class="table-action"
          data-toggle-recurring="${r.id}"
          title="Pause or resume">
          ${icon(r.active ? 'pause' : 'play', 13)}
        </button>
        <button class="table-action"
          data-delete-recurring="${r.id}"
          title="Delete">
          ${icon('trash-2', 13)}
        </button>
      </td>
    </tr>
  `).join('');

  $('#recurringEmpty').classList.toggle(
    'hidden',
    state.recurring.length > 0
  );
}

function submitRecurring(event) {
  event.preventDefault();

  const record = {
    id: makeId(),
    title: $('#recurringTitle').value.trim(),
    type: $('#recurringType').value,
    amount: Number($('#recurringAmount').value),
    category: $('#recurringCategory').value,
    accountId: $('#recurringAccount').value,
    frequency: $('#recurringFrequency').value,
    nextDate: $('#recurringNextDate').value,
    active: true,
    lastProcessedDate: null
  };

  if (
    !record.title ||
    !Number.isFinite(record.amount) ||
    record.amount <= 0 ||
    !record.nextDate ||
    !record.accountId
  ) {
    return showToast('Complete all required schedule fields.');
  }

  state.recurring.push(record);

  closeModal('recurringModal');
  event.target.reset();

  commit(
    'Recurring schedule created',
    `${record.title} · ${recurringLabel(record.frequency)}`,
    'recurring'
  );

  showToast('Recurring schedule saved.');
}

function processDueRecurring() {
  const today = localISO();

  let generated = 0;

  state.recurring.filter(r => r.active).forEach(r => {
    let guard = 0;

    while (r.nextDate <= today && guard < 36) {
      const duplicate = state.transactions.some(
        t => t.recurringId === r.id && t.date === r.nextDate
      );

      if (!duplicate) {
        state.transactions.push({
          id: makeId(),
          title: r.title,
          type: r.type,
          amount: Number(r.amount),
          category: r.category,
          date: r.nextDate,
          accountId: r.accountId,
          toAccountId: null,
          status: 'posted',
          note: 'Generated from recurring schedule',
          merchant: '',
          tags: 'recurring',
          recurringId: r.id,
          createdAt: new Date().toISOString()
        });

        generated++;
      }

      r.lastProcessedDate = r.nextDate;
      r.nextDate = addFrequency(r.nextDate, r.frequency);

      guard++;
    }
  });

  if (!generated) {
    return showToast('No recurring entries are due today.');
  }

  commit(
    'Due recurring entries generated',
    `${generated} transaction${generated === 1 ? '' : 's'} posted from active schedules.`,
    'recurring'
  );

  showToast(`${generated} due entries generated.`);
}

function toggleRecurring(id) {
  const r = state.recurring.find(x => x.id === id);

  if (!r) return;

  r.active = !r.active;

  commit(
    r.active ? 'Recurring schedule resumed' : 'Recurring schedule paused',
    r.title,
    'recurring'
  );
}

function deleteRecurring(id) {
  const r = state.recurring.find(x => x.id === id);

  if (!r || !confirm(`Delete schedule “${r.title}”?`)) return;

  state.recurring = state.recurring.filter(x => x.id !== id);

  commit('Recurring schedule deleted', r.title, 'recurring');
}


/* ------------------------------ SUBSCRIPTIONS ------------------------------ */

function cycleLabel(cycle) {
  return ({
    monthly: 'month',
    yearly: 'year',
    weekly: 'week'
  })[cycle] || cycle;
}

function renderSubscriptions() {
  const active = state.subscriptions.filter(s => s.status === 'active');

  const monthlyCost = active.reduce(
    (sum, s) => sum + (
      s.cycle === 'yearly'
        ? s.amount / 12
        : s.cycle === 'weekly'
          ? s.amount * 4.33
          : s.amount
    ), 0
  );

  $('#subscriptionSummary').innerHTML =
    stripCard('Active subscriptions', String(active.length), 'Renewing services') +
    stripCard('Monthly equivalent', money(monthlyCost), 'Estimated recurring cost') +
    stripCard(
      'Next renewal',
      active.length
        ? formatDate(active.map(s => s.nextDate).sort()[0])
        : '—',
      'Earliest active renewal'
    );

  $('#subscriptionGrid').innerHTML = state.subscriptions.map(s => {
    const initials = s.name
      .split(/\s+/)
      .slice(0, 2)
      .map(x => x[0]?.toUpperCase())
      .join('');

    const days = daysBetween(localISO(), s.nextDate);

    return `
      <article class="subscription-card">
        <div class="subscription-card-top">
          <div class="service-mark">${escapeHTML(initials || 'S')}</div>

          <span class="status-pill ${
            s.status === 'active'
              ? 'status-active'
              : s.status === 'paused'
                ? 'status-paused'
                : 'status-cancelled'
          }">
            ${s.status.toUpperCase()}
          </span>
        </div>

        <h3>${escapeHTML(s.name)}</h3>
        <p>Paid from ${escapeHTML(accountName(s.accountId))}</p>

        <div class="subscription-card-amount">
          ${money(s.amount)}
          <small>/ ${cycleLabel(s.cycle)}</small>
        </div>

        <div class="subscription-meta">
          <span>Next renewal</span>
          <strong>${formatDate(s.nextDate)}</strong>
        </div>

        <div class="subscription-meta">
          <span>Renewal status</span>
          <strong>
            ${
              s.status === 'active'
                ? (
                    days < 0
                      ? 'Overdue'
                      : days === 0
                        ? 'Due today'
                        : `In ${days} days`
                  )
                : 'Not scheduled'
            }
          </strong>
        </div>

        <div class="subscription-card-actions">
          <button class="button button-soft" data-renew-subscription="${s.id}">
            Record renewal
          </button>

          <button class="button button-soft" data-toggle-subscription="${s.id}">
            ${s.status === 'active' ? 'Pause' : 'Activate'}
          </button>

          <button class="button button-soft"
            data-delete-subscription="${s.id}"
            title="Delete">
            ${icon('trash-2', 12)}
          </button>
        </div>
      </article>
    `;
  }).join('') || '<div class="empty-state">No subscriptions saved yet.</div>';
}

function submitSubscription(event) {
  event.preventDefault();

  const s = {
    id: makeId(),
    name: $('#subscriptionName').value.trim(),
    amount: Number($('#subscriptionAmount').value),
    cycle: $('#subscriptionCycle').value,
    nextDate: $('#subscriptionDate').value,
    accountId: $('#subscriptionAccount').value,
    status: $('#subscriptionStatus').value
  };

  if (
    !s.name ||
    !Number.isFinite(s.amount) ||
    s.amount <= 0 ||
    !s.nextDate ||
    !s.accountId
  ) {
    return showToast('Enter valid subscription details.');
  }

  state.subscriptions.push(s);

  closeModal('subscriptionModal');
  event.target.reset();

  commit(
    'Subscription added',
    `${s.name} · ${money(s.amount)} / ${s.cycle}`,
    'subscription'
  );

  showToast('Subscription added.');
}

function renewSubscription(id) {
  const s = state.subscriptions.find(x => x.id === id);

  if (!s) return;

  if (!confirm(`Record a ${money(s.amount)} renewal for ${s.name}? This creates an expense transaction.`)) {
    return;
  }

  state.transactions.push({
    id: makeId(),
    title: `${s.name} renewal`,
    type: 'expense',
    amount: Number(s.amount),
    category: 'Subscriptions',
    date: localISO(),
    accountId: s.accountId,
    toAccountId: null,
    status: 'posted',
    note: 'Subscription renewal',
    merchant: s.name,
    tags: 'subscription',
    createdAt: new Date().toISOString()
  });

  s.nextDate =
    s.cycle === 'yearly'
      ? addMonthsISO(s.nextDate, 12)
      : s.cycle === 'weekly'
        ? daysFromNow(7)
        : addMonthsISO(
            s.nextDate < localISO() ? localISO() : s.nextDate,
            1
          );

  commit(
    'Subscription renewal recorded',
    `${s.name} · ${money(s.amount)}`,
    'subscription'
  );

  showToast('Renewal recorded as an expense.');
}

function toggleSubscription(id) {
  const s = state.subscriptions.find(x => x.id === id);

  if (!s) return;

  s.status = s.status === 'active' ? 'paused' : 'active';

  commit(
    'Subscription status changed',
    `${s.name} · ${s.status}`,
    'subscription'
  );
}

function deleteSubscription(id) {
  const s = state.subscriptions.find(x => x.id === id);

  if (!s || !confirm(`Delete subscription “${s.name}”?`)) return;

  state.subscriptions = state.subscriptions.filter(x => x.id !== id);

  commit('Subscription deleted', s.name, 'subscription');
}


/* ------------------------------ LOANS & DEBTS ------------------------------ */

function renderDebts() {
  const borrowed = state.loans
    .filter(l => l.direction === 'borrowed')
    .reduce((s, l) => s + loanOutstanding(l), 0);

  const lent = state.loans
    .filter(l => l.direction === 'lent')
    .reduce((s, l) => s + loanOutstanding(l), 0);

  $('#debtSummary').innerHTML =
    stripCard('Outstanding borrowed', money(borrowed), 'Amount you still owe') +
    stripCard('Outstanding lent', money(lent), 'Amount others still owe you') +
    stripCard('Total open records', String(state.loans.length), 'Borrowing and lending records');

  $('#debtGrid').innerHTML = state.loans.map(l => {
    const outstanding = loanOutstanding(l);
    const pct = l.principal > 0 ? l.paid / l.principal * 100 : 0;

    const directionLabel = l.direction === 'borrowed'
      ? 'I borrowed'
      : 'I lent';

    const dueText = l.dueDate
      ? `Due ${formatDate(l.dueDate)}`
      : 'No due date';

    return `
      <article class="debt-card">
        <div class="debt-card-top">
          <span class="debt-direction ${l.direction}">
            ${directionLabel}
          </span>

          <button class="table-action" data-delete-loan="${l.id}" title="Delete">
            ${icon('trash-2', 13)}
          </button>
        </div>

        <h3>${escapeHTML(l.party)}</h3>
        <p>${escapeHTML(l.note || 'Personal financial record')} · ${dueText}</p>

        <div class="subscription-card-amount">
          ${money(outstanding)}
          <small>outstanding</small>
        </div>

        <div class="debt-progress">
          <small>
            <span>${money(l.paid)} repaid / recovered</span>
            <span>${pct.toFixed(0)}%</span>
          </small>

          <div class="progress-track">
            <i class="progress-fill" style="width:${Math.min(100, pct)}%"></i>
          </div>
        </div>

        <div class="debt-card-actions">
          <button class="button button-primary" data-pay-loan="${l.id}">
            Record payment
          </button>
          <button class="button button-soft" data-delete-loan="${l.id}">
            Remove
          </button>
        </div>
      </article>
    `;
  }).join('') || '<div class="empty-state">No loan or debt records yet.</div>';
}

function submitLoan(event) {
  event.preventDefault();

  const l = {
    id: makeId(),
    party: $('#loanParty').value.trim(),
    direction: $('#loanDirection').value,
    principal: Number($('#loanPrincipal').value),
    paid: Number($('#loanPaid').value),
    dueDate: $('#loanDueDate').value,
    note: $('#loanNote').value.trim()
  };

  if (
    !l.party ||
    !Number.isFinite(l.principal) ||
    l.principal <= 0 ||
    !Number.isFinite(l.paid) ||
    l.paid < 0 ||
    l.paid > l.principal
  ) {
    return showToast('Enter valid loan amounts.');
  }

  state.loans.push(l);

  closeModal('loanModal');
  event.target.reset();

  commit(
    'Loan record created',
    `${l.party} · ${l.direction} · ${money(l.principal)}`,
    'loan'
  );

  showToast('Loan record saved.');
}

function recordLoanPayment(id) {
  const l = state.loans.find(x => x.id === id);

  if (!l) return;

  const remaining = loanOutstanding(l);

  if (remaining <= 0) {
    return showToast('This loan is already settled.');
  }

  const input = prompt(
    `Enter payment or recovery amount for ${l.party}.\nOutstanding: ${money(remaining)}`
  );

  if (input === null) return;

  const amount = Number(input);

  if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
    return showToast('Enter a valid amount up to the outstanding balance.');
  }

  const accountId = state.accounts[0]?.id;

  if (!accountId) return showToast('Create an account first.');

  l.paid += amount;

  state.transactions.push({
    id: makeId(),
    title: l.direction === 'borrowed'
      ? `Repayment — ${l.party}`
      : `Recovery — ${l.party}`,
    type: l.direction === 'borrowed' ? 'expense' : 'income',
    amount,
    category: l.direction === 'borrowed' ? 'Debt repayment' : 'Other income',
    date: localISO(),
    accountId,
    toAccountId: null,
    status: 'posted',
    note: 'Recorded from loan manager',
    merchant: l.party,
    tags: 'loan',
    createdAt: new Date().toISOString()
  });

  commit(
    'Loan payment recorded',
    `${l.party} · ${money(amount)}`,
    'loan'
  );

  showToast('Payment recorded in your transactions.');
}

function deleteLoan(id) {
  const l = state.loans.find(x => x.id === id);

  if (!l || !confirm(`Remove the loan record for ${l.party}?`)) return;

  state.loans = state.loans.filter(x => x.id !== id);

  commit('Loan record deleted', l.party, 'loan');
}


/* ------------------------------ CALENDAR & UPCOMING EVENTS ------------------------------ */

function upcomingEvents(days = 30) {
  const today = localISO();
  const end = daysFromNow(days);

  const events = [];

  state.recurring
    .filter(r => r.active && r.nextDate >= today && r.nextDate <= end)
    .forEach(r => events.push({
      id: `r-${r.id}`,
      title: r.title,
      date: r.nextDate,
      amount: r.amount,
      type: 'recurring',
      note: `${r.type} · ${recurringLabel(r.frequency)}`
    }));

  state.subscriptions
    .filter(s => s.status === 'active' && s.nextDate >= today && s.nextDate <= end)
    .forEach(s => events.push({
      id: `s-${s.id}`,
      title: s.name,
      date: s.nextDate,
      amount: s.amount,
      type: 'subscription',
      note: `Subscription renewal · ${s.cycle}`
    }));

  state.loans
    .filter(l => l.dueDate && l.dueDate >= today && l.dueDate <= end && loanOutstanding(l) > 0)
    .forEach(l => events.push({
      id: `l-${l.id}`,
      title: l.direction === 'borrowed'
        ? `Repayment: ${l.party}`
        : `Expected recovery: ${l.party}`,
      date: l.dueDate,
      amount: loanOutstanding(l),
      type: 'loan',
      note: l.direction === 'borrowed'
        ? 'Loan repayment due'
        : 'Expected incoming recovery'
    }));

  return events.sort((a, b) => a.date.localeCompare(b.date));
}

function allEventsForMonth(year, month) {
  const first = `${year}-${String(month + 1).padStart(2, '0')}-01`;

  const lastDay = new Date(year, month + 1, 0).getDate();

  const last = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  return [
    ...state.recurring
      .filter(r => r.active && r.nextDate >= first && r.nextDate <= last)
      .map(r => ({
        date: r.nextDate,
        type: 'recurring',
        title: r.title,
        amount: r.amount,
        note: 'Recurring schedule'
      })),

    ...state.subscriptions
      .filter(s => s.status === 'active' && s.nextDate >= first && s.nextDate <= last)
      .map(s => ({
        date: s.nextDate,
        type: 'subscription',
        title: s.name,
        amount: s.amount,
        note: 'Subscription renewal'
      })),

    ...state.loans
      .filter(l => l.dueDate && l.dueDate >= first && l.dueDate <= last && loanOutstanding(l) > 0)
      .map(l => ({
        date: l.dueDate,
        type: 'loan',
        title: l.party,
        amount: loanOutstanding(l),
        note: 'Loan due date'
      }))
  ];
}

function renderCalendar() {
  const y = calendarCursor.getFullYear();
  const m = calendarCursor.getMonth();

  $('#calendarMonthTitle').textContent =
    calendarCursor.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric'
    });

  const firstDay = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const prevDays = new Date(y, m, 0).getDate();

  const events = allEventsForMonth(y, m);
  const html = [];

  for (let i = 0; i < 42; i++) {
    let day;
    let date;
    let muted = false;

    if (i < firstDay) {
      day = prevDays - firstDay + i + 1;
      date = localISO(new Date(y, m - 1, day));
      muted = true;
    } else if (i >= firstDay + days) {
      day = i - firstDay - days + 1;
      date = localISO(new Date(y, m + 1, day));
      muted = true;
    } else {
      day = i - firstDay + 1;
      date = localISO(new Date(y, m, day));
    }

    const dayEvents = events.filter(e => e.date === date);

    const today = date === localISO();
    const selected = selectedCalendarDate === date;

    const markers = dayEvents.slice(0, 3).map(e => `
      <i class="${
        e.type === 'subscription'
          ? 'subscription'
          : e.type === 'loan' ? 'loan' : ''
      }"></i>
    `).join('');

    html.push(`
      <button class="calendar-day ${
        muted ? 'muted' : ''
      } ${today ? 'today' : ''} ${selected ? 'selected' : ''}"
        data-calendar-date="${date}">
        <span>${day}</span>
        <span class="calendar-markers">${markers}</span>
      </button>
    `);
  }

  $('#calendarDays').innerHTML = html.join('');

  const upcoming = events
    .filter(e => e.date >= localISO())
    .sort((a, b) => a.date.localeCompare(b.date));

  $('#agendaTitle').textContent = selectedCalendarDate
    ? formatDate(selectedCalendarDate)
    : 'Upcoming commitments';

  const agenda = selectedCalendarDate
    ? events.filter(e => e.date === selectedCalendarDate)
    : upcoming.slice(0, 10);

  $('#calendarAgenda').innerHTML = agenda.length
    ? agenda.map(e => {
        const date = parseISO(e.date);

        const color = e.type === 'subscription'
          ? '#ff8c83'
          : e.type === 'loan' ? '#1cbda0' : '#9b83f6';

        return `
          <div class="agenda-item">
            <div class="agenda-date" style="color:${color};background:${color}18">
              <strong>${date.getDate()}</strong>
              <span>${date.toLocaleDateString('en-US', { month: 'short' })}</span>
            </div>

            <div class="agenda-copy">
              <strong>${escapeHTML(e.title)}</strong>
              <small>${escapeHTML(e.note)}</small>
            </div>

            <div class="agenda-amount">${money(e.amount)}</div>
          </div>
        `;
      }).join('')
    : '<div class="empty-state">No scheduled commitments for this selection.</div>';

  refreshIcons();
}


/* ------------------------------ FORECAST + ANALYTICS ------------------------------ */

function forecastBalance(horizon) {
  const today = localISO();
  const end = daysFromNow(horizon);

  const dailyExpense = expenseForLastDays(30) / 30;

  let scheduledIncome = 0;
  let scheduledExpense = 0;

  // Count every occurrence within the horizon.
  state.recurring.filter(r => r.active).forEach(r => {
    let due = r.nextDate;
    let guard = 0;

    while (due <= end && guard < 100) {
      if (due >= today) {
        if (r.type === 'income') {
          scheduledIncome += Number(r.amount);
        } else {
          scheduledExpense += Number(r.amount);
        }
      }

      due = addFrequency(due, r.frequency);
      guard++;
    }
  });

  // Count subscription renewals in the forecast period.
  state.subscriptions.filter(s => s.status === 'active').forEach(s => {
    let due = s.nextDate;
    let guard = 0;

    while (due <= end && guard < 100) {
      if (due >= today) {
        scheduledExpense += Number(s.amount);
      }

      due =
        s.cycle === 'yearly'
          ? addMonthsISO(due, 12)
          : s.cycle === 'weekly'
            ? localISO(new Date(parseISO(due).getTime() + 7 * 86400000))
            : addMonthsISO(due, 1);

      guard++;
    }
  });

  state.loans
    .filter(l => l.dueDate && l.dueDate >= today && l.dueDate <= end && loanOutstanding(l) > 0)
    .forEach(l => {
      if (l.direction === 'lent') {
        scheduledIncome += loanOutstanding(l);
      } else {
        scheduledExpense += loanOutstanding(l);
      }
    });

  const baseline = dailyExpense * horizon;

  return {
    projected: totalBalance() + scheduledIncome - scheduledExpense - baseline,
    scheduledIncome,
    scheduledExpense,
    variableExpense: baseline
  };
}

function renderForecast() {
  const horizons = [7, 30, 90];

  $('#forecastResults').innerHTML = horizons.map(h => {
    const f = forecastBalance(h);
    const active = activeForecastHorizon === h;

    return `
      <div class="forecast-card"
        style="${
          active
            ? 'border-color:#beb6ff;box-shadow:0 5px 15px rgba(105,88,245,.08)'
            : ''
        }">

        <span>${h}-day estimated balance</span>

        <strong>${money(f.projected)}</strong>

        <small>
          ${
            f.projected >= 0
              ? 'Projected positive cash position'
              : 'Potential shortfall under this estimate'
          }
        </small>
      </div>
    `;
  }).join('');
}

function renderHealthScore() {
  const s = monthlyStats();
  const budget = budgetMetrics();

  const savingsScore = s.income > 0
    ? Math.max(0, Math.min(25, s.savingsRate / 20 * 25))
    : 0;

  const budgetScore = state.budgets.length
    ? Math.max(0, Math.min(25, (1 - Math.max(0, budget.utilisation - 70) / 100) * 25))
    : 10;

  const monthlyExpense = s.expense || 1;

  const emergency = state.goals
    .filter(g => g.type === 'emergency')
    .reduce((sum, g) => sum + g.saved, 0);

  const emergencyScore = Math.min(
    30,
    emergency / (monthlyExpense * 3) * 30
  );

  const borrowed = state.loans
    .filter(l => l.direction === 'borrowed')
    .reduce((sum, l) => sum + loanOutstanding(l), 0);

  const principal = state.loans
    .filter(l => l.direction === 'borrowed')
    .reduce((sum, l) => sum + l.principal, 0);

  const debtScore = principal
    ? Math.max(0, 20 * (1 - borrowed / principal))
    : 20;

  const score = Math.round(
    savingsScore + budgetScore + emergencyScore + debtScore
  );

  $('#healthScore').textContent = score;

  $('#healthRing').style.background =
    `conic-gradient(#6958f5 0deg,#6958f5 ${score * 3.6}deg,#f0effa ${score * 3.6}deg 360deg)`;

  const components = [
    ['Savings behaviour', savingsScore, 25],
    ['Budget discipline', budgetScore, 25],
    ['Emergency fund progress', emergencyScore, 30],
    ['Debt position', debtScore, 20]
  ];

  $('#healthComponents').innerHTML = components.map(([label, value, max]) => `
    <div class="health-component">
      <span>${label}</span>
      <strong>${Math.round(value)}/${max}</strong>
      <div class="progress-track">
        <i class="progress-fill" style="width:${value / max * 100}%"></i>
      </div>
    </div>
  `).join('');
}

function renderUnusualTransactions() {
  const expenses = state.transactions.filter(
    t => t.type === 'expense' && isPosted(t)
  );

  const flagged = expenses.filter(t => {
    const same = expenses
      .filter(x => x.category === t.category && x.id !== t.id && x.date < t.date)
      .map(x => Number(x.amount));

    if (same.length < 2) return false;

    const avg = same.reduce((a, b) => a + b, 0) / same.length;

    return Number(t.amount) > avg * 1.8 && Number(t.amount) > 500;
  })
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 5);

  $('#unusualTransactions').innerHTML = flagged.length
    ? flagged.map(t => {
        const history = expenses
          .filter(x => x.category === t.category && x.id !== t.id && x.date < t.date)
          .map(x => Number(x.amount));

        const avg = history.reduce((a, b) => a + b, 0) / history.length;

        return `
          <div class="unusual-row">
            <div class="unusual-mark">${icon('alert-triangle', 14)}</div>

            <div>
              <strong>${escapeHTML(t.title)} · ${escapeHTML(t.category)}</strong>
              <small>
                ${money(t.amount)} compared with a previous category average of ${money(avg)}.
              </small>
            </div>

            <b>${(t.amount / avg).toFixed(1)}×</b>
          </div>
        `;
      }).join('')
    : '<div class="empty-state">No unusual spending patterns detected in the available sample.</div>';
}

function renderAnalytics() {
  const s = monthlyStats();
  const avg = expenseForLastDays(30) / 30;
  const txCount = state.transactions.length;
  const budget = budgetMetrics();

  $('#analyticsKpis').innerHTML = `
    <div class="analytics-kpi">
      <span>Average daily spending</span>
      <strong>${money(avg)}</strong>
    </div>

    <div class="analytics-kpi">
      <span>Transactions recorded</span>
      <strong>${txCount}</strong>
    </div>

    <div class="analytics-kpi">
      <span>Budget utilisation</span>
      <strong>${budget.utilisation.toFixed(1)}%</strong>
    </div>

    <div class="analytics-kpi">
      <span>Net this month</span>
      <strong>${money(s.net)}</strong>
    </div>
  `;

  renderForecast();
  renderHealthScore();
  renderUnusualTransactions();
  makeMonthlyTrendChart();
  makeTopCategoriesChart();
}

function makeMonthlyTrendChart() {
  if (!window.Chart || !$('#monthlyTrendChart')) return;

  destroyChart('monthlyTrend');

  const now = new Date();

  const labels = [];
  const income = [];
  const expense = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);

    const key =
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    const list = state.transactions.filter(
      t => monthKey(t.date) === key && isPosted(t)
    );

    labels.push(d.toLocaleDateString('en-US', { month: 'short' }));

    income.push(totalType(list, 'income'));
    expense.push(totalType(list, 'expense'));
  }

  charts.monthlyTrend = new Chart($('#monthlyTrendChart'), {
    type: 'bar',

    data: {
      labels,

      datasets: [
        {
          label: 'Income',
          data: income,
          backgroundColor: '#7868f5',
          borderRadius: 5,
          borderSkipped: false
        },
        {
          label: 'Expenses',
          data: expense,
          backgroundColor: '#ff9887',
          borderRadius: 5,
          borderSkipped: false
        }
      ]
    },

    options: {
      ...chartOptions(),
      barPercentage: .58,
      categoryPercentage: .62
    }
  });
}

function makeTopCategoriesChart() {
  if (!window.Chart || !$('#topCategoriesChart')) return;

  destroyChart('topCategories');

  const totals = {};

  currentMonthTx()
    .filter(t => t.type === 'expense')
    .forEach(t => {
      totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
    });

  const list = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  charts.topCategories = new Chart($('#topCategoriesChart'), {
    type: 'bar',

    data: {
      labels: list.map(x => x[0]),

      datasets: [{
        label: 'Spending',
        data: list.map(x => x[1]),
        backgroundColor: list.map(x => categoryMeta(x[0]).color),
        borderRadius: 6,
        borderSkipped: false
      }]
    },

    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: { display: false },

        tooltip: {
          backgroundColor: '#242747',
          callbacks: {
            label: c => money(c.raw)
          }
        }
      },

      scales: {
        x: {
          grid: { color: '#f0f1f7' },
          border: { display: false },

          ticks: {
            color: '#a1a4b9',
            font: { size: 8 },
            callback: v => `${currency}${v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v}`
          }
        },

        y: {
          grid: { display: false },
          border: { display: false },

          ticks: {
            color: '#7f839e',
            font: { size: 8 }
          }
        }
      }
    }
  });
}

function updateScenario() {
  const weekly = Math.max(0, Number($('#scenarioWeekly').value) || 0);
  const weeks = Number($('#scenarioWeeks').value) || 12;

  $('#scenarioOutput').textContent = money(weekly * weeks);

  $('#scenarioCaption').textContent =
    `${money(weekly)} every week for ${weeks} weeks, excluding interest.`;
}


/* ------------------------------ REPORTS ------------------------------ */

function getReportTransactions() {
  const period = $('#reportPeriod').value;
  const now = new Date();

  const thisMonth = monthKey(localISO());

  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = monthKey(localISO(prev));

  return state.transactions.filter(t => {
    if (!isPosted(t)) return false;

    if (period === 'month') {
      return monthKey(t.date) === thisMonth;
    }

    if (period === 'lastMonth') {
      return monthKey(t.date) === prevKey;
    }

    if (period === 'year') {
      return t.date.startsWith(String(now.getFullYear()));
    }

    return true;
  }).sort((a, b) => b.date.localeCompare(a.date));
}

function generateReport() {
  const list = getReportTransactions();

  const type = $('#reportType').value;

  const income = totalType(list, 'income');
  const expense = totalType(list, 'expense');
  const net = income - expense;

  let title = 'Financial summary';
  let rows = '';

  if (type === 'transactions') {
    title = 'Transaction details';

    rows = `
      <table class="report-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Title</th>
            <th>Type</th>
            <th>Account</th>
            <th>Amount</th>
          </tr>
        </thead>

        <tbody>
          ${list.map(t => `
            <tr>
              <td>${formatDate(t.date)}</td>
              <td>${escapeHTML(t.title)}</td>
              <td>${t.type}</td>
              <td>${escapeHTML(accountName(t.accountId))}</td>
              <td>${money(t.amount)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

  } else if (type === 'categories') {
    title = 'Category breakdown';

    const totals = {};

    list.filter(t => t.type === 'expense').forEach(t => {
      totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
    });

    rows = `
      <table class="report-table">
        <thead>
          <tr>
            <th>Category</th>
            <th>Transactions</th>
            <th>Total spent</th>
            <th>Share</th>
          </tr>
        </thead>

        <tbody>
          ${
            Object.entries(totals)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, val]) => `
                <tr>
                  <td>${escapeHTML(cat)}</td>
                  <td>${list.filter(t => t.type === 'expense' && t.category === cat).length}</td>
                  <td>${money(val)}</td>
                  <td>${expense ? (val / expense * 100).toFixed(1) : 0}%</td>
                </tr>
              `).join('')
          }
        </tbody>
      </table>
    `;

  } else if (type === 'accounts') {
    title = 'Account balances';

    rows = `
      <table class="report-table">
        <thead>
          <tr>
            <th>Account</th>
            <th>Type</th>
            <th>Opening balance</th>
            <th>Current balance</th>
          </tr>
        </thead>

        <tbody>
          ${
            state.accounts.map(a => `
              <tr>
                <td>${escapeHTML(a.name)}</td>
                <td>${escapeHTML(a.type)}</td>
                <td>${money(a.openingBalance)}</td>
                <td>${money(accountBalance(a.id))}</td>
              </tr>
            `).join('')
          }
        </tbody>
      </table>
    `;

  } else {
    rows = `
      <p>
        Net result is calculated as posted income minus posted expenses.
        Internal transfers are excluded from income and expense totals.
      </p>

      <div class="report-metrics">
        <div class="report-metric">
          <span>Income</span>
          <strong>${money(income)}</strong>
        </div>

        <div class="report-metric">
          <span>Expenses</span>
          <strong>${money(expense)}</strong>
        </div>

        <div class="report-metric">
          <span>Net cash flow</span>
          <strong>${money(net)}</strong>
        </div>
      </div>

      <table class="report-table">
        <thead>
          <tr><th>Indicator</th><th>Value</th></tr>
        </thead>

        <tbody>
          <tr><td>Records in selected period</td><td>${list.length}</td></tr>
          <tr><td>Available balance across accounts</td><td>${money(totalBalance())}</td></tr>
          <tr><td>Active budgets</td><td>${state.budgets.length}</td></tr>
          <tr><td>Savings goals</td><td>${state.goals.length}</td></tr>
        </tbody>
      </table>
    `;
  }

  const periodLabel = {
    month: 'Current month',
    lastMonth: 'Previous month',
    year: 'Current year',
    all: 'All time'
  }[$('#reportPeriod').value];

  $('#reportOutput').innerHTML = `
    <div class="report-sheet">
      <div class="report-sheet-head">
        <div>
          <h2>Finora · ${title}</h2>
          <p>${periodLabel} · Generated ${formatDate(localISO())}</p>
        </div>
        <span class="status-pill status-active">STUDENT FINANCE REPORT</span>
      </div>

      ${
        type === 'summary'
          ? rows
          : `
            <div class="report-metrics">
              <div class="report-metric"><span>Income</span><strong>${money(income)}</strong></div>
              <div class="report-metric"><span>Expenses</span><strong>${money(expense)}</strong></div>
              <div class="report-metric"><span>Net</span><strong>${money(net)}</strong></div>
            </div>
            ${rows}
          `
      }

      <p style="margin-top:18px;color:#a0a3b7;font-size:8px">
        Confidential personal finance summary · Finora frontend demonstration · Currency: ${currency}
      </p>
    </div>
  `;

  logActivity('Report generated', `${title} · ${periodLabel}`, 'report');

  saveState();
  renderActivity();
  refreshIcons();
}

function downloadReportCSV() {
  const list = getReportTransactions();
  const type = $('#reportType').value;

  if (type === 'accounts') {
    return exportCSV(
      state.accounts.map(a => [
        a.name,
        a.type,
        a.openingBalance,
        accountBalance(a.id)
      ]),
      'finora-account-report.csv',
      ['Account', 'Type', 'Opening balance', 'Current balance']
    );
  }

  if (type === 'categories') {
    const totals = {};

    list.filter(t => t.type === 'expense').forEach(t => {
      totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
    });

    return exportCSV(
      Object.entries(totals).map(([k, v]) => [k, v]),
      'finora-category-report.csv',
      ['Category', 'Total expenses']
    );
  }

  return exportCSV(
    list.map(t => [
      t.date,
      t.title,
      t.type,
      t.category,
      t.amount,
      accountName(t.accountId),
      t.status
    ]),
    'finora-report.csv',
    ['Date', 'Title', 'Type', 'Category', 'Amount', 'Account', 'Status']
  );
}


/* ------------------------------ ACTIVITY LOG ------------------------------ */

function renderActivity() {
  $('#activityCount').textContent = `${state.activity.length} events`;

  const kindIcon = {
    transaction: 'arrow-left-right',
    account: 'wallet',
    budget: 'chart-pie',
    goal: 'target',
    recurring: 'repeat-2',
    subscription: 'calendar-clock',
    loan: 'hand-coins',
    report: 'file-chart-column-increasing',
    settings: 'settings',
    system: 'sparkles'
  };

  $('#activityList').innerHTML = state.activity.length
    ? state.activity.map(a => `
        <div class="activity-item">
          <div class="activity-icon">
            ${icon(kindIcon[a.kind] || 'activity', 14)}
          </div>

          <div class="activity-copy">
            <strong>${escapeHTML(a.action)}</strong>
            <p>${escapeHTML(a.detail)}</p>

            <small>
              ${new Date(a.date).toLocaleString('en-GB', {
                dateStyle: 'medium',
                timeStyle: 'short'
              })}
            </small>
          </div>
        </div>
      `).join('')
    : '<div class="empty-state">No activity history yet.</div>';
}


/* ------------------------------ SETTINGS / NOTIFICATIONS ------------------------------ */

function saveSettings() {
  const name = $('#profileName').value.trim();
  const nextCurrency = $('#currencySelect').value;

  if (!name) {
    return showToast('Please enter a profile name.');
  }

  state.profileName = name;
  state.currency = nextCurrency;
  currency = nextCurrency;

  commit(
    'Preferences updated',
    `Profile name changed to ${name}; currency set to ${nextCurrency}.`,
    'settings'
  );

  showToast('Preferences saved.');
}

function resetDemoData() {
  if (!confirm(
    'Reset all Finora demo records? Your custom transactions, accounts, budgets and goals will be replaced by sample data.'
  )) {
    return;
  }

  state = seedData();
  currency = state.currency;

  saveState();
  renderAll();
  renderAnalytics();
  renderCalendar();
  generateReport();

  showToast('Demo data has been reset.');
}

function getActiveAlerts() {
  const alerts = [];

  state.budgets
    .filter(b => budgetSpent(b.category) > b.limit)
    .forEach(b => {
      alerts.push(
        `⚠️ ${b.category} budget is over by ${money(budgetSpent(b.category) - b.limit)}.`
      );
    });

  upcomingEvents(7).forEach(e => {
    alerts.push(
      `📅 ${e.title} is due ${formatDate(e.date)} (${money(e.amount)}).`
    );
  });

  return alerts;
}

function updateNotificationBadge() {
  const dot = $('.notification-dot');
  if (!dot) return;
  const hasAlerts = getActiveAlerts().length > 0;
  dot.classList.toggle('hidden', !hasAlerts);
}

function showNotifications(e) {
  if (e) e.stopPropagation();

  const btn = $('#notificationButton');
  if (!btn) return;

  // বাটনটিকে একটি র‍্যাপারের ভেতরে নেওয়া ও ড্রপডাউন তৈরি করা
  let wrap = btn.closest('.notification-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'notification-wrap';
    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);
  }

  let dropdown = $('#notificationDropdown');
  if (!dropdown) {
    dropdown = document.createElement('div');
    dropdown.id = 'notificationDropdown';
    dropdown.className = 'notification-dropdown';
    wrap.appendChild(dropdown);

    // বাইরে ক্লিক করলে ড্রপডাউন বন্ধ হবে
    document.addEventListener('click', event => {
      if (!wrap.contains(event.target)) {
        dropdown.classList.remove('show');
      }
    });
  }

  const alerts = getActiveAlerts();

  dropdown.innerHTML = `
    <div class="notification-dropdown-head">
      <strong>Notifications</strong>
      <span>${alerts.length} alert${alerts.length === 1 ? '' : 's'}</span>
    </div>
    ${
      alerts.length
        ? alerts.map(text => `<div class="notification-item">${escapeHTML(text)}</div>`).join('')
        : '<div class="notification-empty">No new alerts right now.</div>'
    }
  `;

  dropdown.classList.toggle('show');

  // একবার ক্লিক করে দেখে ফেললে লাল ডটটি হাইড হয়ে যাবে
  const dot = $('.notification-dot');
  if (dot) dot.classList.add('hidden');
}



/* ------------------------------ EVENT BINDINGS ------------------------------ */

function bindEvents() {

  // Navigation
  $$('[data-page]').forEach(button => {
    button.addEventListener('click', () => navigate(button.dataset.page));
  });

  $$('[data-page-link]').forEach(button => {
    button.addEventListener('click', () => navigate(button.dataset.pageLink));
  });

  $('#mobileMenu').addEventListener('click', () => {
    $('#sidebar').classList.toggle('open');
  });
    const sidebarToggle = $('#sidebarToggle');
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-collapsed');
    });
  }
  
    // =========================================================
  // USER AUTHENTICATION (LOGIN, SIGN UP & LOG OUT)
  // =========================================================
  const AUTH_USER_KEY = 'finora_registered_user_v1';
  const SESSION_KEY = 'finora_is_logged_in_v1';

  const authModal = $('#authModal');
  const authForm = $('#authForm');
  const signupFields = $('#signupOnlyFields');
  const tabLogin = $('#tabLogin');
  const tabSignup = $('#tabSignup');
  let authMode = 'login';

   
  // Convert bytes into hexadecimal text
  function bytesToHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  // Create a salted password hash
  async function makePasswordHash(password, existingSalt = null) {
    const salt = existingSalt || crypto.getRandomValues(new Uint8Array(16));

    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const result = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: 100000,
        hash: 'SHA-256'
      },
      key,
      256
    );

    return {
      passwordSalt: bytesToHex(salt),
      passwordHash: bytesToHex(result)
    };
  }

  // Verify entered password
  async function verifyPassword(password, savedUser) {
    if (!savedUser.passwordSalt || !savedUser.passwordHash) {
      return false;
    }

    const salt = new Uint8Array(
      savedUser.passwordSalt.match(/.{2}/g).map(byte => parseInt(byte, 16))
    );

    const result = await makePasswordHash(password, salt);

    return result.passwordHash === savedUser.passwordHash;
  }


  
  function setAuthMode(mode) {
    if (authForm) authForm.reset();

    authMode = mode === 'signup' ? 'signup' : 'login';

    const isSignup = authMode === 'signup';

    tabLogin.classList.toggle('active', !isSignup);
    tabSignup.classList.toggle('active', isSignup);

    signupFields.classList.toggle('hidden', !isSignup);

    $('#authModalTitle').textContent = isSignup
      ? 'Create your student account'
      : 'Welcome back';

    $('#authSubmitBtn').textContent = isSignup
      ? 'Create Account'
      : 'Log In';

    $('#authName').required = isSignup;

    $('#authPassword').minLength = isSignup ? 8 : 0;
    $('#authPassword').autocomplete = isSignup
      ? 'new-password'
      : 'current-password';
  }


  function openAuthModal(mode = 'login') {
    setAuthMode(mode);
    authModal.classList.add('show');
  }

   function closeAuthModal() {
    authModal.classList.remove('show');
    if (authForm) authForm.reset();
  }


  function enterDashboard() {
    localStorage.setItem(SESSION_KEY, 'true');
    document.body.classList.remove('landing-active');
    navigate('overview');
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

    const logoutModal = $('#logoutModal');

  function openLogoutModal() {
    if (logoutModal) {
      logoutModal.classList.add('show');
      if (typeof refreshIcons === 'function') refreshIcons();
    }
  }

  function closeLogoutModal() {
    if (logoutModal) logoutModal.classList.remove('show');
  }

  function logoutUser() {
    openLogoutModal();
  }

  // ১. সাধারণ লগআউট (ডেটা নিরাপদ থাকবে, শুধু সেশন লক হবে)
  if ($('#confirmLockLogout')) {
    $('#confirmLockLogout').addEventListener('click', () => {
      localStorage.removeItem(SESSION_KEY);
      if (authForm) authForm.reset();
      closeLogoutModal();
      document.body.classList.add('landing-active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof showToast === 'function') showToast('Workspace locked. Logged out safely.');
    });
  }

  // ২. প্রাইভেসি লগআউট (পাবলিক পিসির জন্য: সব ডেটা ও অ্যাকাউন্ট মুছে ফেলবে)
  if ($('#confirmWipeLogout')) {
    $('#confirmWipeLogout').addEventListener('click', () => {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      if (typeof STORAGE_KEY !== 'undefined') localStorage.removeItem(STORAGE_KEY);
      if (authForm) authForm.reset();
      closeLogoutModal();
      document.body.classList.add('landing-active');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof showToast === 'function') showToast('All local data erased. Logged out securely.');
    });
  }

  if ($('#closeLogoutModal')) $('#closeLogoutModal').addEventListener('click', closeLogoutModal);
  if ($('#cancelLogoutBtn')) $('#cancelLogoutBtn').addEventListener('click', closeLogoutModal);


  // পেজ লোড হলে চেক করবে ইউজার লগইন করা আছে কি না
  if (localStorage.getItem(SESSION_KEY) === 'true') {
    document.body.classList.remove('landing-active');
  } else {
    document.body.classList.add('landing-active');
  }

  // Home Page-এর Log In / Sign Up বাটনগুলো
  document.querySelectorAll('.open-auth-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (localStorage.getItem(SESSION_KEY) === 'true') {
        enterDashboard();
      } else {
        openAuthModal(btn.dataset.authMode || 'login');
      }
    });
  });

  if (tabLogin) tabLogin.addEventListener('click', () => setAuthMode('login'));
  if (tabSignup) tabSignup.addEventListener('click', () => setAuthMode('signup'));
  if ($('#closeAuthModal')) $('#closeAuthModal').addEventListener('click', closeAuthModal);
  if ($('#cancelAuthBtn')) $('#cancelAuthBtn').addEventListener('click', closeAuthModal);

  // ফর্ম সাবমিট (Sign Up বা Log In)

  // SIGN UP AND LOGIN FORM
  if (authForm) {
    authForm.addEventListener('submit', async e => {
      e.preventDefault();

      const email = $('#authEmail').value.trim().toLowerCase();
      const password = $('#authPassword').value;

      try {

        // SIGN UP
        if (authMode === 'signup') {

          const name = $('#authName').value.trim();
          const role = $('#authRole').value.trim() || 'Student Workspace';

          if (password.length < 8) {
            showToast('Password must contain at least 8 characters.');
            return;
          }

          if (!window.crypto || !window.crypto.subtle) {
            showToast('Secure password hashing is unavailable. Run using localhost.');
            return;
          }

          const saved = JSON.parse(
            localStorage.getItem(AUTH_USER_KEY) || 'null'
          );

          if (saved) {
            if (saved.email === email) {
              showToast('Account already exists. Please Log In.');
            } else {
              showToast('An account already exists in this browser. Use Privacy Logout before registering another.');
            }
            return;
          }

          const passwordData = await makePasswordHash(password);

          const userObj = {
            name: name,
            role: role,
            email: email,
            ...passwordData
          };

          localStorage.setItem(
            AUTH_USER_KEY,
            JSON.stringify(userObj)
          );

          if (state) {
            if (!state.profile) state.profile = {};

            state.profile.name = name;
            state.profile.subtitle = role;

            saveState();
          }

          const headingName = document.querySelector('.page-heading h1');

          if (headingName) {
            headingName.innerHTML =
              `Welcome back, ${escapeHTML(name)} <span class="wave">👋</span>`;
          }

          const profileName = document.querySelector('.profile-copy strong');
          const profileSub = document.querySelector('.profile-copy span');

          if (profileName) profileName.textContent = name;
          if (profileSub) profileSub.textContent = role;

          closeAuthModal();
          enterDashboard();

          showToast(`Account created! Welcome, ${name}.`);

        }

        // LOGIN
        else {

          const saved = JSON.parse(
            localStorage.getItem(AUTH_USER_KEY) || 'null'
          );

          if (!saved) {
            showToast('No account found. Please Sign Up first.');
            return;
          }

          if (saved.email !== email) {
            showToast('No account found with this email.');
            return;
          }

          let passwordMatches = false;

          // Check new hashed password
          if (saved.passwordHash && saved.passwordSalt) {
            passwordMatches = await verifyPassword(password, saved);
          }

          // Support old accounts and migrate them to hashed passwords
          else if (saved.password !== undefined) {
            passwordMatches =
              saved.password === password ||
              saved.password === password.trim();

            if (passwordMatches) {
              const passwordData = await makePasswordHash(password);

              delete saved.password;
              Object.assign(saved, passwordData);

              localStorage.setItem(
                AUTH_USER_KEY,
                JSON.stringify(saved)
              );
            }
          }

          if (!passwordMatches) {
            showToast('Incorrect password.');
            return;
          }

          if (state) {
            if (!state.profile) state.profile = {};

            state.profile.name = saved.name;
            state.profile.subtitle = saved.role;

            saveState();
          }

          closeAuthModal();
          enterDashboard();

          showToast(`Welcome back, ${saved.name}!`);
        }

      } catch (error) {
        console.error('Authentication error:', error);
        showToast('Something went wrong. Please try again.');
      }
    });
  }



  // স্যার বা যেকোনো ভিজিটরের জন্য ১-ক্লিক ডেমো লগইন
  if ($('#demoLoginBtn')) {
    $('#demoLoginBtn').addEventListener('click', () => {
      closeAuthModal();
      enterDashboard();
      showToast('Logged in with Demo Account.');
    });
  }

  // ড্যাশবোর্ডের সাইডবারে স্বয়ংক্রিয়ভাবে Log Out বাটন যোগ করা
  const sidebarProfile = $('.sidebar-profile');
  if (sidebarProfile && !$('#logoutBtn')) {
    const logoutBtn = document.createElement('button');
    logoutBtn.id = 'logoutBtn';
    logoutBtn.className = 'icon-button';
    logoutBtn.title = 'Log Out';
    logoutBtn.style.cssText = 'margin-left:auto; color:#fca5a5;';
    logoutBtn.innerHTML = '<i data-lucide="log-out"></i>';
    logoutBtn.addEventListener('click', logoutUser);

    const oldMoreBtn = sidebarProfile.querySelector('.profile-more');
    if (oldMoreBtn) oldMoreBtn.remove();
    sidebarProfile.appendChild(logoutBtn);
  }

  // ড্যাশবোর্ডের লোগোতে ক্লিক করলে সাইডবার খুলবে অথবা হোম পেজে যাবে
  const mainBrand = $('.brand');
  if (mainBrand) {
    mainBrand.addEventListener('click', e => {
      e.preventDefault();
      if (document.body.classList.contains('sidebar-collapsed')) {
        document.body.classList.remove('sidebar-collapsed');
      } else {
        document.body.classList.add('landing-active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }


  // Transactions
  $('#openAddFromDashboard').addEventListener('click', openTransactionModal);
  $('#openAddFromTransactions').addEventListener('click', openTransactionModal);

  $('#transactionForm').addEventListener('submit', submitTransaction);

  $('#transactionTypeSegment').addEventListener('click', e => {
    const btn = e.target.closest('[data-type]');

    if (btn) setTransactionType(btn.dataset.type);
  });

  $('#transactionTypeFilter').addEventListener('change', renderTransactionTable);
  $('#transactionCategoryFilter').addEventListener('change', renderTransactionTable);
  $('#transactionAccountFilter').addEventListener('change', renderTransactionTable);
  $('#transactionSearch').addEventListener('input', renderTransactionTable);
  $('#transactionFromDate').addEventListener('change', renderTransactionTable);
  $('#transactionToDate').addEventListener('change', renderTransactionTable);

  $('#transactionTable').addEventListener('click', e => {
    const b = e.target.closest('[data-delete-transaction]');

    if (b) deleteTransaction(Number(b.dataset.deleteTransaction));
  });

  $('#exportTransactions').addEventListener('click', exportTransactions);
    const deleteAllBtn = $('#deleteAllTransactions');
  if (deleteAllBtn) {
    deleteAllBtn.addEventListener('click', deleteAllTransactions);
  }

  $('#cashflowRange').addEventListener('change', makeCashflowChart);


  // Accounts
  $('#addAccountButton').addEventListener('click', () => {
    $('#accountForm').reset();
    openModal('accountModal');
  });

  $('#accountForm').addEventListener('submit', submitAccount);

  $('#accountGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-delete-account]');

    if (b) deleteAccount(b.dataset.deleteAccount);
  });


  // Budgets
  $('#addBudgetButton').addEventListener('click', () => {
    $('#budgetForm').reset();
    populateFormOptions();
    openModal('budgetModal');
  });

  $('#budgetForm').addEventListener('submit', submitBudget);

  $('#budgetGrid').addEventListener('click', e => {
    const b = e.target.closest('[data-delete-budget]');

    if (b) deleteBudget(Number(b.dataset.deleteBudget));
  });


  // Goals
  $('#addGoalButton').addEventListener('click', () => {
    $('#goalForm').reset();
    $('#goalSaved').value = 0;
    openModal('goalModal');
  });

  $('#goalForm').addEventListener('submit', submitGoal);

  $('#goalGrid').addEventListener('click', e => {
    const c = e.target.closest('[data-contribute-goal]');
    const d = e.target.closest('[data-delete-goal]');

    if (c) contributeGoal(Number(c.dataset.contributeGoal));
    if (d) deleteGoal(Number(d.dataset.deleteGoal));
  });


  // Recurring transactions
  $('#addRecurringButton').addEventListener('click', () => {
    $('#recurringForm').reset();
    populateFormOptions();

    $('#recurringNextDate').value = daysFromNow(1);

    openModal('recurringModal');
  });

  $('#recurringForm').addEventListener('submit', submitRecurring);

  $('#recurringType').addEventListener('change', () => {
    fillSelect(
      $('#recurringCategory'),
      categoryOptions($('#recurringType').value)
    );
  });

  $('#processRecurringButton').addEventListener('click', processDueRecurring);

  $('#recurringTable').addEventListener('click', e => {
    const t = e.target.closest('[data-toggle-recurring]');
    const d = e.target.closest('[data-delete-recurring]');

    if (t) toggleRecurring(Number(t.dataset.toggleRecurring));
    if (d) deleteRecurring(Number(d.dataset.deleteRecurring));
  });


  // Subscriptions
  $('#addSubscriptionButton').addEventListener('click', () => {
    $('#subscriptionForm').reset();
    populateFormOptions();

    $('#subscriptionDate').value = daysFromNow(7);

    openModal('subscriptionModal');
  });

  $('#subscriptionForm').addEventListener('submit', submitSubscription);

  $('#subscriptionGrid').addEventListener('click', e => {
    const r = e.target.closest('[data-renew-subscription]');
    const t = e.target.closest('[data-toggle-subscription]');
    const d = e.target.closest('[data-delete-subscription]');

    if (r) renewSubscription(Number(r.dataset.renewSubscription));
    if (t) toggleSubscription(Number(t.dataset.toggleSubscription));
    if (d) deleteSubscription(Number(d.dataset.deleteSubscription));
  });


  // Loans
  $('#addLoanButton').addEventListener('click', () => {
    $('#loanForm').reset();
    $('#loanPaid').value = 0;

    openModal('loanModal');
  });

  $('#loanForm').addEventListener('submit', submitLoan);

  $('#debtGrid').addEventListener('click', e => {
    const p = e.target.closest('[data-pay-loan]');
    const d = e.target.closest('[data-delete-loan]');

    if (p) recordLoanPayment(Number(p.dataset.payLoan));
    if (d) deleteLoan(Number(d.dataset.deleteLoan));
  });


  // Calendar
  $('#calendarPrev').addEventListener('click', () => {
    calendarCursor.setMonth(calendarCursor.getMonth() - 1);
    selectedCalendarDate = null;
    renderCalendar();
  });

  $('#calendarNext').addEventListener('click', () => {
    calendarCursor.setMonth(calendarCursor.getMonth() + 1);
    selectedCalendarDate = null;
    renderCalendar();
  });

  $('#calendarDays').addEventListener('click', e => {
    const b = e.target.closest('[data-calendar-date]');

    if (b) {
      selectedCalendarDate = b.dataset.calendarDate;
      renderCalendar();
    }
  });


  // Forecast and scenario simulator
  $('#forecastTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-horizon]');

    if (!b) return;

    activeForecastHorizon = Number(b.dataset.horizon);

    $$('#forecastTabs button').forEach(x => {
      x.classList.toggle('active', x === b);
    });

    renderForecast();
  });

  $('#scenarioWeekly').addEventListener('input', updateScenario);
  $('#scenarioWeeks').addEventListener('change', updateScenario);


  // Reports
  $('#reportPeriod').addEventListener('change', generateReport);
  $('#reportType').addEventListener('change', generateReport);
  $('#generateReportButton').addEventListener('click', generateReport);
  $('#downloadReportButton').addEventListener('click', downloadReportCSV);

  $('#printReportButton').addEventListener('click', () => {
    if (!$('#reportOutput').innerHTML.trim()) generateReport();

    window.print();
  });


  // Activity log
  $('#clearActivityButton').addEventListener('click', () => {
    if (!confirm('Clear all activity log entries?')) return;

    state.activity = [];

    saveState();
    renderActivity();

    showToast('Activity log cleared.');
  });


  // Settings and alerts
  $('#saveSettingsButton').addEventListener('click', saveSettings);
  $('#resetDemoButton').addEventListener('click', resetDemoData);
  $('#notificationButton').addEventListener('click', showNotifications);
}


/* ------------------------------ MASTER RENDER + INITIALISE ------------------------------ */

function renderAll() {
  currency = state.currency || '৳';

  renderProfile();
  populateFormOptions();

  renderDashboard();
  renderTransactionTable();
  renderAccounts();
  renderBudgets();
  renderGoals();
  renderRecurring();
  renderSubscriptions();
  renderDebts();
  renderActivity();

  if ($('#page-analytics').classList.contains('active')) {
    renderAnalytics();
  }

  if ($('#page-calendar').classList.contains('active')) {
    renderCalendar();
  }
  updateNotificationBadge();


  refreshIcons();
}

function initialise() {
  state = loadState();
  currency = state.currency || '৳';

  bindModalClosers();
  bindEvents();

  populateFormOptions();
  renderAll();
  updateScenario();

  const today = $('#transactionDate');

  if (today) today.value = localISO();

  $('#recurringNextDate').value = daysFromNow(1);
  $('#subscriptionDate').value = daysFromNow(7);

  if (!state.transactions.length) {
    $('#transactionEmpty').classList.remove('hidden');
  }

  refreshIcons();

  // Data is currently stored locally, not in MySQL.
  console.info(
    'Finora frontend demo initialised. Data is stored in localStorage; no MySQL/API connection is active.'
  );
}

document.addEventListener('DOMContentLoaded', initialise);

/* =========================================================
   CUSTOM THEME COLOR & WALLPAPER
========================================================= */
const THEME_STORAGE_KEY = 'finora_custom_theme_v1';

function applyCustomTheme(theme) {
  if (!theme) return;
  const root = document.documentElement;
  if (theme.primary) {
    root.style.setProperty('--violet', theme.primary);
    root.style.setProperty('--violet-dark', theme.primary);
  }
  if (theme.dark) {
    root.style.setProperty('--navy', theme.dark);
  }
  if (theme.bgImage) {
    root.style.setProperty('--custom-bg-image', `url(${theme.bgImage})`);
    document.body.classList.add('has-custom-bg');
  } else {
    root.style.removeProperty('--custom-bg-image');
    document.body.classList.remove('has-custom-bg');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) || 'null');
  if (savedTheme) {
    applyCustomTheme(savedTheme);
    if (document.getElementById('themePrimaryColor')) document.getElementById('themePrimaryColor').value = savedTheme.primary || '#f97316';
    if (document.getElementById('themeDarkColor')) document.getElementById('themeDarkColor').value = savedTheme.dark || '#09090b';
  }

  const applyThemeBtn = document.getElementById('applyThemeBtn');
  if (applyThemeBtn) {
    applyThemeBtn.addEventListener('click', () => {
      const primary = document.getElementById('themePrimaryColor').value;
      const dark = document.getElementById('themeDarkColor').value;
      const fileInput = document.getElementById('themeBgImageInput');
      const currentTheme = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) || '{}');

      if (fileInput && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = e => {
          const newTheme = { primary, dark, bgImage: e.target.result };
          localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(newTheme));
          applyCustomTheme(newTheme);
          if (typeof showToast === 'function') showToast('Custom theme & wallpaper applied!');
        };
        reader.readAsDataURL(fileInput.files[0]);
      } else {
        const newTheme = { primary, dark, bgImage: currentTheme.bgImage || null };
        localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(newTheme));
        applyCustomTheme(newTheme);
        if (typeof showToast === 'function') showToast('Theme colors updated!');
      }
    });
  }

  const resetThemeBtn = document.getElementById('resetThemeBtn');
  if (resetThemeBtn) {
    resetThemeBtn.addEventListener('click', () => {
      localStorage.removeItem(THEME_STORAGE_KEY);
      document.documentElement.style.removeProperty('--violet');
      document.documentElement.style.removeProperty('--violet-dark');
      document.documentElement.style.removeProperty('--navy');
      document.documentElement.style.removeProperty('--custom-bg-image');
      document.body.classList.remove('has-custom-bg');
      if (document.getElementById('themePrimaryColor')) document.getElementById('themePrimaryColor').value = '#f97316';
      if (document.getElementById('themeDarkColor')) document.getElementById('themeDarkColor').value = '#09090b';
      if (document.getElementById('themeBgImageInput')) document.getElementById('themeBgImageInput').value = '';
      if (typeof showToast === 'function') showToast('Default theme restored.');
    });
  }
});

/* =========================================================
   LOCAL BACKUP & RESTORE FUNCTIONALITY
========================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const downloadBtn = document.getElementById('downloadBackupBtn');
  const restoreBtn = document.getElementById('restoreBackupBtn');
  const restoreInput = document.getElementById('restoreBackupInput');

  // ১. ব্যাকআপ ফাইল ডাউনলোড (.json)
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      const dataStr = localStorage.getItem(STORAGE_KEY) || '{}';
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Finora_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      if (typeof showToast === 'function') showToast('Local backup downloaded!');
    });
  }

  // ২. ব্যাকআপ ফাইল রিস্টোর
  if (restoreBtn && restoreInput) {
    restoreBtn.addEventListener('click', () => {
      const file = restoreInput.files[0];
      if (!file) {
        if (typeof showToast === 'function') showToast('Please select a .json backup file first.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          if (parsed && typeof parsed === 'object') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            if (typeof showToast === 'function') showToast('Backup restored! Reloading...');
            setTimeout(() => location.reload(), 900);
          }
        } catch (err) {
          if (typeof showToast === 'function') showToast('Invalid JSON backup file!');
        }
      };
      reader.readAsText(file);
    });
  }
});
