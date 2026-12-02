script.js
// =========================
// WOD LOG 기록 저장 · 그래프 기능
// 기록은 브라우저 localStorage에 저장합니다.
// =========================

const STORAGE_KEY = 'wodRecords';

// 저장된 기록 불러오기
function loadRecords() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

// 기록 저장하기
function saveRecords(records) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// 오늘 날짜를 "YYYY-MM-DD" 형태로
function today() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// HTML에 글자를 안전하게 넣기 위한 함수
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ---------- 기록 입력 페이지 (record.html) ----------
const form = document.getElementById('wod-form');

if (form) {
  const dateInput = document.getElementById('date');
  const message = document.getElementById('form-message');
  dateInput.value = today();

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const weight = document.getElementById('weight').value;
    const time = document.getElementById('time').value;

    if (weight === '' && time === '') {
      message.textContent = '무게나 시간 중 하나는 입력해 주세요.';
      message.className = 'form-message error';
      return;
    }

    const records = loadRecords();
    records.push({
      id: Date.now(),
      date: dateInput.value,
      name: document.getElementById('wod-name').value.trim(),
      weight: weight === '' ? null : Number(weight),
      time: time === '' ? null : Number(time),
      memo: document.getElementById('memo').value.trim()
    });
    saveRecords(records);

    form.reset();
    dateInput.value = today();
    message.textContent = '저장했어요! 성장 기록 페이지에서 확인할 수 있어요.';
    message.className = 'form-message success';
  });
}

// ---------- 성장 기록 페이지 (history.html) ----------
const tableBody = document.getElementById('record-body');
let chart = null;

if (tableBody) {
  const filter = document.getElementById('wod-filter');

  // WOD 이름 목록을 선택 상자에 채우기
  function fillFilter() {
    const names = [...new Set(loadRecords().map(r => r.name))].sort();
    const selected = filter.value;
    filter.innerHTML = '<option value="">전체 WOD</option>';
    names.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      filter.appendChild(option);
    });
    if (names.includes(selected)) filter.value = selected;
  }

  // 선택한 WOD의 기록을 날짜순으로
  function getFiltered() {
    return loadRecords()
      .filter(r => filter.value === '' || r.name === filter.value)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  // 표 그리기
  function renderTable() {
    const records = getFiltered();
    tableBody.innerHTML = records.slice().reverse().map(r => `
      <tr>
        <td>${r.date}</td>
        <td>${escapeHtml(r.name)}</td>
        <td>${r.weight ?? '-'}</td>
        <td>${r.time ?? '-'}</td>
        <td class="memo">${escapeHtml(r.memo || '')}</td>
        <td><button class="btn-delete" data-id="${r.id}">삭제</button></td>
      </tr>
    `).join('');
    document.getElementById('empty-message').style.display = records.length ? 'none' : 'block';
  }

  // 그래프 그리기 (Chart.js)
  function renderChart() {
    if (typeof Chart === 'undefined') return;
    const records = getFiltered();
    const canvas = document.getElementById('growth-chart');
    if (chart) chart.destroy();

    chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: records.map(r => r.date),
        datasets: [
          {
            label: '무게 (kg)',
            data: records.map(r => r.weight),
            borderColor: '#ff4d2e',
            backgroundColor: '#ff4d2e',
            yAxisID: 'y',
            tension: 0.3,
            spanGaps: true
          },
          {
            label: '시간 (분)',
            data: records.map(r => r.time),
            borderColor: '#4dabff',
            backgroundColor: '#4dabff',
            yAxisID: 'y1',
            tension: 0.3,
            spanGaps: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#f5f5f5' } } },
        scales: {
          x: { ticks: { color: '#a1a1aa' }, grid: { color: '#2e2e33' } },
          y: {
            position: 'left',
            title: { display: true, text: '무게 (kg)', color: '#ff4d2e' },
            ticks: { color: '#a1a1aa' },
            grid: { color: '#2e2e33' }
          },
          y1: {
            position: 'right',
            title: { display: true, text: '시간 (분)', color: '#4dabff' },
            ticks: { color: '#a1a1aa' },
            grid: { drawOnChartArea: false }
          }
        }
      }
    });
  }

  function renderAll() {
    renderTable();
    renderChart();
  }

  // 삭제 버튼
  tableBody.addEventListener('click', function (event) {
    if (!event.target.classList.contains('btn-delete')) return;
    const id = Number(event.target.dataset.id);
    saveRecords(loadRecords().filter(r => r.id !== id));
    fillFilter();
    renderAll();
  });

  filter.addEventListener('change', renderAll);

  fillFilter();
  renderAll();
}
