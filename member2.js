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

  if (!state.accounts.length) {
    return showToast('Create an account first.');
  }

  const input = prompt(
    `How much would you like to contribute to ${goal.name}?\nRemaining: ${money(remaining)}`
  );
  if (input === null) return;

  const amount = Number(input);
  if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
    return showToast('Enter an amount between 0 and the remaining target.');
  }

  let accountId = state.accounts[0].id;
  if (state.accounts.length > 1) {
    const accountList = state.accounts
      .map((a, idx) => `${idx + 1}. ${a.name} (${money(accountBalance(a.id))})`)
      .join('\n');
    const choice = prompt(`Deduct from which account? (1-${state.accounts.length}):\n${accountList}`, '1');
    if (choice === null) return;
    const idx = Number(choice) - 1;
    if (!Number.isInteger(idx) || !state.accounts[idx]) {
      return showToast('Invalid account selection.');
    }
    accountId = state.accounts[idx].id;
  }

  goal.saved += amount;

  state.transactions.push({
    id: makeId(),
    title: `Savings: ${goal.name}`,
    type: 'expense',
    amount,
    category: 'Other',
    date: localISO(),
    accountId,
    toAccountId: null,
    status: 'posted',
    note: 'Contribution to savings goal',
    merchant: 'Savings Goal',
    tags: 'goal',
    createdAt: new Date().toISOString()
  });

  commit('Savings contribution added', `${goal.name} · ${money(amount)} (${accountName(accountId)})`, 'goal');
  showToast('Contribution recorded & balance updated.');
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
        ? addFrequency(s.nextDate < localISO() ? localISO() : s.nextDate, 'weekly')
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

  if (!state.accounts.length) {
    return showToast('Create an account first.');
  }

  const input = prompt(
    `Enter payment or recovery amount for ${l.party}.\nOutstanding: ${money(remaining)}`
  );

  if (input === null) return;

  const amount = Number(input);

  if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
    return showToast('Enter a valid amount up to the outstanding balance.');
  }

  let accountId = state.accounts[0].id;

  if (state.accounts.length > 1) {
    const accountList = state.accounts
      .map((a, index) => `${index + 1}. ${a.name} (${money(accountBalance(a.id))})`)
      .join('\n');

    const accChoice = prompt(
      `Select account number (1-${state.accounts.length}):\n${accountList}`,
      '1'
    );

    if (accChoice === null) return;

    const selectedIndex = Number(accChoice) - 1;
    if (!Number.isInteger(selectedIndex) || !state.accounts[selectedIndex]) {
      return showToast('Invalid account selection.');
    }

    accountId = state.accounts[selectedIndex].id;
  }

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
    `${l.party} · ${money(amount)} (${accountName(accountId)})`,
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
  const events = [];

  // ১. Recurring Events (মাসের সব রিপিট তারিখসহ)
  state.recurring.filter(r => r.active).forEach(r => {
    let due = r.nextDate;
    let guard = 0;
    while (due <= last && guard < 60) {
      if (due >= first) {
        events.push({
          date: due,
          type: 'recurring',
          title: r.title,
          amount: r.amount,
          note: `${recurringLabel(r.frequency)} schedule`
        });
      }
      due = addFrequency(due, r.frequency);
      guard++;
    }
  });

  // ২. Subscriptions (সাপ্তাহিক/মাসিক সব রিনিউয়ালসহ)
  state.subscriptions.filter(s => s.status === 'active').forEach(s => {
    let due = s.nextDate;
    let guard = 0;
    while (due <= last && guard < 60) {
      if (due >= first) {
        events.push({
          date: due,
          type: 'subscription',
          title: s.name,
          amount: s.amount,
          note: `${s.cycle} subscription renewal`
        });
      }
      due = s.cycle === 'yearly'
        ? addMonthsISO(due, 12)
        : s.cycle === 'weekly'
          ? addFrequency(due, 'weekly')
          : addMonthsISO(due, 1);
      guard++;
    }
  });

  // ৩. Loans Due Date
  state.loans
    .filter(l => l.dueDate && l.dueDate >= first && l.dueDate <= last && loanOutstanding(l) > 0)
    .forEach(l => events.push({
      date: l.dueDate,
      type: 'loan',
      title: l.party,
      amount: loanOutstanding(l),
      note: 'Loan due date'
    }));

  return events;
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
    .filter(l => l.dueDate && l.dueDate <= end && loanOutstanding(l) > 0)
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
  const canvas = $('#topCategoriesChart');
  const parent = canvas.parentElement;
  let emptyMsg = parent.querySelector('.chart-empty-msg');

  if (!list.length) {
    canvas.style.display = 'none';
    if (!emptyMsg) {
      emptyMsg = document.createElement('div');
      emptyMsg.className = 'empty-state chart-empty-msg';
      emptyMsg.textContent = 'No expense data recorded this month.';
      parent.appendChild(emptyMsg);
    }
    return;
  }

  canvas.style.display = 'block';
  if (emptyMsg) emptyMsg.remove();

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

            <p style="margin-top:18px;color:#71717a;font-size:11px">
        Confidential personal finance summary · Finora Student Finance OS · Currency: ${currency} (Internal transfers are excluded from Income/Expense totals)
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
        const file = fileInput.files[0];

        // ছবির সাইজ ১ মেগাবাইট (1MB)-এর বেশি হলে আটকে দেবে
        if (file.size > 1024 * 1024) {
          if (typeof showToast === 'function') {
            showToast('Image is too large! Please choose a wallpaper under 1MB.');
          }
          fileInput.value = '';
          return;
        }

        const reader = new FileReader();
              reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          const requiredKeys = ['accounts', 'transactions', 'budgets', 'goals', 'recurring', 'subscriptions', 'loans'];
          const isValid = parsed && typeof parsed === 'object' && requiredKeys.every(k => Array.isArray(parsed[k]));

          if (!isValid) {
            if (typeof showToast === 'function') showToast('Invalid Finora backup file structure!');
            return;
          }

          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          if (typeof showToast === 'function') showToast('Backup restored successfully! Reloading...');
          setTimeout(() => location.reload(), 900);
        } catch (err) {
          if (typeof showToast === 'function') showToast('Invalid JSON backup file!');
        }
      };

        reader.readAsDataURL(file);
      } 
 else {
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
         reader.onload = e => {
        try {
          const newTheme = { primary, dark, bgImage: e.target.result };
          localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(newTheme));
          applyCustomTheme(newTheme);
          if (typeof showToast === 'function') showToast('Custom theme & wallpaper applied!');
        } catch (err) {
          if (typeof showToast === 'function') showToast('Storage limit reached! Use a smaller image.');
        }
      };

      reader.readAsText(file);
    });
  }
});