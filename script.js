// Exchange rates relative to 1 NPR
const rates = { 
    NPR: 1, 
    USD: 150.08,  
    GBP: 198.11,  
    EUR: 172.21,  
    JPY: 0.94,    
    CNY: 21.71    
};

let totalBudgetPool = 0;
let expenses = [];
let chart = null;

const form = document.getElementById('expense-form');
const searchInput = document.getElementById('search-input');
const historyList = document.getElementById('history');

// 1. Initialize or Add to Budget
function setBudget() {
    const budgetInput = document.getElementById('initial-budget');
    const val = parseFloat(budgetInput.value);
    const curr = document.getElementById('base-currency').value;
    
    if (isNaN(val) || val <= 0) return alert("Enter a valid amount");
    
    const additionInNPR = val * rates[curr];
    totalBudgetPool += additionInNPR;

    // Track budget increase in history
    expenses.push({
        id: Date.now(),
        reason: "Budget Addition",
        originalAmount: val,
        originalCurr: curr,
        convertedAmount: 0, 
        isBudgetInflow: true,
        date: new Date().toLocaleTimeString()
    });

    budgetInput.value = '';
    updateUI();
}

// 2. Add New Expense
form.onsubmit = (e) => {
    e.preventDefault();
    const amount = parseFloat(document.getElementById('amount').value);
    const curr = document.getElementById('input-currency').value;
    const reason = document.getElementById('reason').value;

    expenses.push({
        id: Date.now(),
        reason: reason,
        originalAmount: amount,
        originalCurr: curr,
        convertedAmount: amount * rates[curr],
        isBudgetInflow: false,
        date: new Date().toLocaleTimeString()
    });

    updateUI();
    form.reset();
};

// 3. Update UI (Cards, History, Graph)
function updateUI() {
    const searchTerm = searchInput.value.toLowerCase();
    const baseCurr = document.getElementById('base-currency').value;
    
    // Filter logic for live search
    const filteredAll = expenses.filter(ex => ex.reason.toLowerCase().includes(searchTerm));
    const filteredExpensesOnly = filteredAll.filter(ex => !ex.isBudgetInflow);

    const totalSpent = filteredExpensesOnly.reduce((sum, e) => sum + e.convertedAmount, 0);
    const remaining = totalBudgetPool - totalSpent;

    // Update Summary Display
    document.getElementById('disp-budget').innerText = formatCurrency(totalBudgetPool, baseCurr);
    document.getElementById('disp-spent').innerText = formatCurrency(totalSpent, baseCurr);
    document.getElementById('disp-remain').innerText = formatCurrency(remaining, baseCurr);

    renderHistory(filteredAll);
    renderChart(filteredExpensesOnly);
}

function formatCurrency(value, curr) {
    return `${(value / rates[curr]).toLocaleString(undefined, {minimumFractionDigits: 2})} ${curr}`;
}

function renderHistory(data) {
    historyList.innerHTML = data.map(e => `
        <li class="history-item ${e.isBudgetInflow ? 'inflow' : 'outflow'}">
            <span><strong>${e.reason}</strong> <br><small>${e.date}</small></span>
            <span>${e.isBudgetInflow ? '+' : '-'}${e.originalAmount} ${e.originalCurr}</span>
        </li>
    `).join('');
}

// 4. Live Graph Rendering
function renderChart(data) {
    const ctx = document.getElementById('trendChart').getContext('2d');
    if (chart) chart.destroy();

    let runningSpent = 0;
    const expensePoints = [0];
    const remainingPoints = [totalBudgetPool];
    const labels = ['Start'];

    data.forEach((exp, i) => {
        runningSpent += exp.convertedAmount;
        expensePoints.push(runningSpent);
        remainingPoints.push(totalBudgetPool - runningSpent);
        labels.push(`Exp ${i + 1}`);
    });

    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Budget Limit',
                    data: new Array(labels.length).fill(totalBudgetPool),
                    borderColor: '#2ecc71',
                    borderDash: [5, 5],
                    fill: false
                },
                {
                    label: 'Expenses (Cumulative)',
                    data: expensePoints,
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: 'Remaining Balance',
                    data: remainingPoints,
                    borderColor: '#3498db',
                    fill: false,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true } }
        }
    });
}

// Event Listeners for Live Updates
searchInput.oninput = updateUI;
document.getElementById('base-currency').onchange = updateUI;