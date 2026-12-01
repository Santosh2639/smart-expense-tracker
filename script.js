
const KEY = "smartExpenseTracker.v1";

const form = document.querySelector("#form");
const list = document.querySelector("#list");
const chart = document.querySelector("#chart");
const dateInput = document.querySelector("#date");

const monthlyToggle = document.querySelector("#monthlyToggle");
const monthlyPanel = document.querySelector("#monthlyPanel");
const closeMonthly = document.querySelector("#closeMonthly");
const monthSelect = document.querySelector("#monthSelect");
const monthList = document.querySelector("#monthList");
const monthChart = document.querySelector("#monthChart");

const today = new Date();
const localDate = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.value = localDate;
monthSelect.value = localDate.slice(0, 7);

let tx = [];

try {
  tx = JSON.parse(localStorage.getItem(KEY)) || [];
  if (!Array.isArray(tx)) tx = [];
} catch {
  tx = [];
}

const save = () => localStorage.setItem(KEY, JSON.stringify(tx));

const money = n =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(n);

const sumType = (items, type) =>
  items.filter(x => x.type === type)
    .reduce((s, x) => s + Number(x.amount || 0), 0);

const icons = {
  Food: "🍲",
  Travel: "🚌",
  Shopping: "🛍️",
  Education: "📚",
  Bills: "🧾",
  Entertainment: "🎬",
  Salary: "💼",
  Other: "📌"
};

function safe(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function transactionHTML(items) {
  if (!items.length) {
    return '<div class="emptylist">No transactions for this period.</div>';
  }

  return [...items]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(t => `
      <div class="item">
        <div class="itemleft">
          <div class="emoji">${icons[t.category] || "📌"}</div>
          <div>
            <div class="itemname">${safe(t.title)}</div>
            <div class="meta">${safe(t.category)} · ${safe(t.date)}</div>
          </div>
        </div>
        <div class="right">
          <span class="amt ${t.type === "income" ? "in" : "out"}">
            ${t.type === "income" ? "+" : "−"}${money(Number(t.amount))}
          </span>
          <button class="del" data-id="${safe(t.id)}" aria-label="Delete transaction">×</button>
        </div>
      </div>
    `).join("");
}

function categoryHTML(items, target) {
  const totals = {};

  items.filter(t => t.type === "expense")
    .forEach(t => {
      totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
    });

  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);

  if (!rows.length) {
    target.innerHTML = '<p class="empty">No expenses to show.</p>';
    return;
  }

  const max = rows[0][1] || 1;

  target.innerHTML = rows.map(([name, val]) => `
    <div class="chartrow">
      <span>${safe(name)}</span>
      <div class="barbg">
        <div class="bar" style="width:${val / max * 100}%"></div>
      </div>
      <span class="chartval">${money(val)}</span>
    </div>
  `).join("");
}

function drawDashboard() {
  const inc = sumType(tx, "income");
  const exp = sumType(tx, "expense");

  document.querySelector("#income").textContent = money(inc);
  document.querySelector("#expenses").textContent = money(exp);
  document.querySelector("#balance").textContent = money(inc - exp);

  list.innerHTML = transactionHTML(tx);
  categoryHTML(tx, chart);
}

function drawMonthly() {
  const selectedMonth = monthSelect.value;

  const monthlyTx = selectedMonth
    ? tx.filter(t => t.date && t.date.startsWith(selectedMonth))
    : [];

  const inc = sumType(monthlyTx, "income");
  const exp = sumType(monthlyTx, "expense");

  document.querySelector("#monthIncome").textContent = money(inc);
  document.querySelector("#monthExpenses").textContent = money(exp);
  document.querySelector("#monthSavings").textContent = money(inc - exp);

  monthList.innerHTML = transactionHTML(monthlyTx);
  categoryHTML(monthlyTx, monthChart);
}

function draw() {
  drawDashboard();
  drawMonthly();
}

// Add transaction
form.addEventListener("submit", e => {
  e.preventDefault();

  const title = document.querySelector("#title").value.trim();
  const amount = Number(document.querySelector("#amount").value);

  if (!title || !Number.isFinite(amount) || amount <= 0) {
    alert("Enter a description and a positive amount.");
    return;
  }

  tx.push({
    id: Date.now().toString() + Math.random(),
    title,
    amount,
    type: document.querySelector("#type").value,
    category: document.querySelector("#category").value,
    date: dateInput.value
  });

  save();
  draw();

  form.reset();
  dateInput.value = localDate;
});

// Delete transaction (from either transaction list)
function deleteTransaction(e) {
  const button = e.target.closest("[data-id]");
  if (!button) return;

  tx = tx.filter(t => String(t.id) !== button.dataset.id);
  save();
  draw();
}

list.addEventListener("click", deleteTransaction);
monthList.addEventListener("click", deleteTransaction);

// Clear all transactions
document.querySelector("#clear").addEventListener("click", () => {
  if (tx.length && confirm("Delete all saved transactions?")) {
    tx = [];
    save();
    draw();
  }
});

// Monthly overview open/close
monthlyToggle.addEventListener("click", () => {
  monthlyPanel.hidden = !monthlyPanel.hidden;

  if (!monthlyPanel.hidden) {
    drawMonthly();
    monthlyPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

closeMonthly.addEventListener("click", () => {
  monthlyPanel.hidden = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Recalculate when selected month changes
monthSelect.addEventListener("change", drawMonthly);

// Initial render
draw();
// ===== Monthly Budget Tracker =====

const budgetInput = document.getElementById("budgetAmount");
const saveBudgetBtn = document.getElementById("saveBudget");
const budgetTotalEl = document.getElementById("budgetTotal");
const budgetSpentEl = document.getElementById("budgetSpent");
const budgetRemainingEl = document.getElementById("budgetRemaining");
const budgetProgressEl = document.getElementById("budgetProgress");
const budgetMessageEl = document.getElementById("budgetMessage");

function getSelectedBudgetMonth() {
  const monthSelector = document.getElementById("monthSelector");

  if (monthSelector && monthSelector.value) {
    return monthSelector.value;
  }

  return new Date().toISOString().slice(0, 7);
}

function getMonthlyBudgetKey() {
  return "monthlyBudget_" + getSelectedBudgetMonth();
}

function getMonthlyExpenses() {
  const transactions =
    JSON.parse(localStorage.getItem("smartExpenseTracker.v1")) || [];

  const selectedMonth = getSelectedBudgetMonth();

  return transactions
    .filter(transaction => {
      const date = transaction.date || transaction.transactionDate || "";
      const type = (transaction.type || "").toLowerCase();

      return date.startsWith(selectedMonth) &&
        (type === "expense" || type === "expenses");
    })
    .reduce((total, transaction) => {
      return total + Number(transaction.amount || 0);
    }, 0);
}

function updateBudgetUI() {
  if (!budgetInput) return;

  const budget = Number(localStorage.getItem(getMonthlyBudgetKey())) || 0;
  const spent = getMonthlyExpenses();
  const remaining = budget - spent;

  budgetTotalEl.textContent = "₹" + budget.toLocaleString("en-IN");
  budgetSpentEl.textContent = "₹" + spent.toLocaleString("en-IN");
  budgetRemainingEl.textContent = "₹" + remaining.toLocaleString("en-IN");

  const percentage = budget > 0 ? (spent / budget) * 100 : 0;

  budgetProgressEl.style.width = Math.min(percentage, 100) + "%";

  if (budget === 0) {
    budgetMessageEl.textContent = "Set a budget to start tracking.";
  } else if (remaining < 0) {
    budgetMessageEl.textContent =
      "Budget exceeded by ₹" + Math.abs(remaining).toLocaleString("en-IN") + "!";
  } else if (percentage >= 80) {
    budgetMessageEl.textContent = "Warning! You have used most of your budget.";
  } else {
    budgetMessageEl.textContent = "You're within your monthly budget. Keep it up!";
  }

  budgetInput.value = budget || "";
}

if (saveBudgetBtn) {
  saveBudgetBtn.addEventListener("click", function () {
    const budget = Number(budgetInput.value);

    if (!budget || budget <= 0) {
      budgetMessageEl.textContent = "Please enter a valid budget amount.";
      return;
    }

    localStorage.setItem(getMonthlyBudgetKey(), budget);
    updateBudgetUI();
  });
}

if (document.getElementById("monthSelector")) {
  document.getElementById("monthSelector").addEventListener("change", updateBudgetUI);
}

updateBudgetUI();
// ===== Transaction Search & Filters (Fixed) =====

const searchInput = document.getElementById("transactionSearch");
const typeFilter = document.getElementById("transactionTypeFilter");
const categoryFilter = document.getElementById("transactionCategoryFilter");

function populateFilterCategories() {
  const selectedCategory = categoryFilter.value;

  const categories = [...new Set(tx.map(t => t.category).filter(Boolean))];

  categoryFilter.innerHTML = '<option value="all">All categories</option>';

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });

  if (categories.includes(selectedCategory)) {
    categoryFilter.value = selectedCategory;
  }
}

function applyTransactionFilters() {
  const searchText = searchInput.value.toLowerCase().trim();
  const selectedType = typeFilter.value;
  const selectedCategory = categoryFilter.value;

  const filteredTransactions = tx.filter(t => {
    const matchesSearch =
      (t.title || "").toLowerCase().includes(searchText) ||
      (t.category || "").toLowerCase().includes(searchText) ||
      (t.date || "").includes(searchText);

    const matchesType =
      selectedType === "all" || t.type === selectedType;

    const matchesCategory =
      selectedCategory === "all" || t.category === selectedCategory;

    return matchesSearch && matchesType && matchesCategory;
  });

  list.innerHTML = transactionHTML(filteredTransactions);
}

if (searchInput && typeFilter && categoryFilter) {
  populateFilterCategories();

  searchInput.addEventListener("input", applyTransactionFilters);
  typeFilter.addEventListener("change", applyTransactionFilters);
  categoryFilter.addEventListener("change", applyTransactionFilters);

  applyTransactionFilters();
}

const searchInput = document.getElementById("transactionSearch");
const typeFilter = document.getElementById("transactionTypeFilter");
const categoryFilter = document.getElementById("transactionCategoryFilter");

function updateCategoryFilter() {
  if (!categoryFilter) return;

  const transactions =
    JSON.parse(localStorage.getItem("smartExpenseTracker.v1")) || [];

  const categories = [
    ...new Set(transactions.map(t => t.category).filter(Boolean))
  ];

  categoryFilter.innerHTML = '<option value="all">All categories</option>';

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });
}

function filterTransactions() {
  const searchText = searchInput.value.toLowerCase();
  const selectedType = typeFilter.value;
  const selectedCategory = categoryFilter.value;

  const transactionItems = document.querySelectorAll("#list .transaction");

  transactionItems.forEach(item => {
    const text = item.textContent.toLowerCase();

    const matchesSearch = text.includes(searchText);
    const matchesType =
      selectedType === "all" || text.includes(selectedType);
    const matchesCategory =
      selectedCategory === "all" || text.includes(selectedCategory.toLowerCase());

    item.style.display =
      matchesSearch && matchesType && matchesCategory ? "" : "none";
  });
}

if (searchInput && typeFilter && categoryFilter) {
  searchInput.addEventListener("input", filterTransactions);
  typeFilter.addEventListener("change", filterTransactions);
  categoryFilter.addEventListener("change", filterTransactions);

  updateCategoryFilter();
}
