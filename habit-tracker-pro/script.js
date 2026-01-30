const monthsArr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const daysArr = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];
const colorPalette = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316', '#84cc16', '#a855f7'];

let state = JSON.parse(localStorage.getItem('habitProStateV7')) || {
    config: { monthIdx: 0, weekNum: 1 },
    habits: [],
    archive: { monthly: [0, 0, 0, 0], yearly: new Array(12).fill(0) }
};

let charts = {};

document.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('habitProStateV7')) {
        document.getElementById('monthModal').style.display = 'flex';
        const select = document.getElementById('startMonthSelect');
        monthsArr.forEach((m, i) => select.innerHTML += `<option value="${i}">${m}</option>`);
    } else {
        init();
    }
});

function startSystem() {
    state.config.monthIdx = parseInt(document.getElementById('startMonthSelect').value);
    document.getElementById('monthModal').style.display = 'none';
    init();
}

function init() {
    renderUI();
    initCharts();
}

function initCharts() {
    const commonOpt = { maintainAspectRatio: false, plugins: { legend: { labels: { color: '#fff' } } }, scales: { y: { ticks: { color: '#94a3b8' }, grid: { color: '#1f2937' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } } };

    charts.weekly = new Chart(document.getElementById('weeklyHabitChart'), {
        type: 'bar',
        data: { labels: [], datasets: [{ label: 'مستوى الإنجاز اليومي', data: [], backgroundColor: [] }] },
        options: { ...commonOpt, scales: { y: { min: 0, max: 7, ticks: { color: '#fff', callback: v => daysArr[v-1] || '' } } } }
    });

    charts.month = new Chart(document.getElementById('monthSummaryChart'), {
        type: 'bar',
        data: { labels: ['أسبوع 1', 'أسبوع 2', 'أسبوع 3', 'أسبوع 4'], datasets: [{ label: 'الإنجاز %', data: state.archive.monthly, backgroundColor: ['#3b82f6','#10b981','#f59e0b','#8b5cf6'] }] },
        options: commonOpt
    });

    charts.year = new Chart(document.getElementById('yearSummaryChart'), {
        type: 'bar',
        data: { labels: monthsArr, datasets: [{ label: 'إنجاز السنة %', data: state.archive.yearly, backgroundColor: '#10b981' }] },
        options: commonOpt
    });
}

function addHabit() {
    const input = document.getElementById('habitInput');
    if (!input.value.trim()) return;
    const color = colorPalette[state.habits.length % colorPalette.length];
    state.habits.push({ id: Date.now(), name: input.value, color: color, days: [0, 0, 0, 0, 0, 0, 0] });
    save();
    input.value = '';
}

function renderUI() {
    document.getElementById('currentMonthTitle').innerText = `شهر ${monthsArr[state.config.monthIdx]} | الأسبوع ${state.config.weekNum}`;
    const tbody = document.getElementById('habitsBody');
    document.getElementById('daysHeader').innerHTML = '<th>العادة</th>' + daysArr.map(d => `<th>${d}</th>`).join('') + '<th>حذف</th>';
    
    tbody.innerHTML = state.habits.map(h => `
        <tr>
            <td style="border-right: 6px solid ${h.color}; font-weight:bold">${h.name}</td>
            ${h.days.map((val, i) => `
                <td>
                    <button class="btn-cell ${val === 1 ? 'done' : ''}" onclick="setStatus(${h.id}, ${i}, 1)">✓</button>
                    <button class="btn-cell ${val === -1 ? 'failed' : ''}" onclick="setStatus(${h.id}, ${i}, -1)">✕</button>
                </td>
            `).join('')}
            <td><button onclick="deleteHabit(${h.id})" style="background:none; border:none; color:#ef4444; font-size:1.2rem; cursor:pointer">🗑️</button></td>
        </tr>
    `).join('');

    const isComplete = state.habits.length > 0 && state.habits.every(h => h.days.every(d => d !== 0));
    document.getElementById('finishBtnWrapper').className = isComplete ? 'block' : 'hidden';
    updateCharts();
}

function setStatus(id, day, s) {
    const h = state.habits.find(x => x.id === id);
    h.days[day] = (h.days[day] === s) ? 0 : s;
    save();
}

function archiveWeek() {
    let success = state.habits.reduce((acc, h) => acc + h.days.filter(d => d === 1).length, 0);
    let total = state.habits.length * 7;
    let percent = (success / total) * 100;

    state.archive.monthly[state.config.weekNum - 1] = percent.toFixed(1);

    if (state.config.weekNum < 4) {
        state.config.weekNum++;
    } else {
        let monthAvg = state.archive.monthly.reduce((a, b) => parseFloat(a) + parseFloat(b), 0) / 4;
        state.archive.yearly[state.config.monthIdx] = monthAvg.toFixed(1);
        state.config.weekNum = 1;
        state.config.monthIdx = (state.config.monthIdx + 1) % 12;
        state.archive.monthly = [0, 0, 0, 0];
    }

    state.habits.forEach(h => h.days = [0, 0, 0, 0, 0, 0, 0]);
    save();
}

// الدالة الجديدة لمسح أسبوع محدد
function resetSpecificWeek(index) {
    if(confirm(`هل أنت متأكد من مسح بيانات الأسبوع ${index + 1}؟`)) {
        state.archive.monthly[index] = 0;
        save();
    }
}

function updateCharts() {
    if (!charts.weekly) return;
    charts.weekly.data.labels = state.habits.map(h => h.name);
    charts.weekly.data.datasets[0].data = state.habits.map(h => h.days.filter(d => d === 1).length);
    charts.weekly.data.datasets[0].backgroundColor = state.habits.map(h => h.color);
    charts.weekly.update();
    
    charts.month.data.datasets[0].data = state.archive.monthly;
    charts.month.update();
    
    charts.year.data.datasets[0].data = state.archive.yearly;
    charts.year.update();
}

function deleteHabit(id) {
    if(confirm('حذف العادة؟')) {
        state.habits = state.habits.filter(h => h.id !== id);
        save();
    }
}

function save() {
    localStorage.setItem('habitProStateV7', JSON.stringify(state));
    renderUI();
}