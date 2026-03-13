// ===== STATE =====
const TODAY = new Date().toLocaleDateString('id-ID', {
  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});
const TODAY_KEY = new Date().toISOString().slice(0, 10);

let queue = [];
let currentCallingIndex = -1;
let nextNumber = 1;

function loadState() {
  const saved = localStorage.getItem('kantinQ_' + TODAY_KEY);
  if (saved) {
    const data = JSON.parse(saved);
    queue = data.queue || [];
    nextNumber = data.nextNumber || 1;
    currentCallingIndex = data.currentCallingIndex ?? -1;
  }
}

function saveState() {
  localStorage.setItem('kantinQ_' + TODAY_KEY, JSON.stringify({
    queue, nextNumber, currentCallingIndex
  }));
}

// ===== TIME =====
function updateClock() {
  const now = new Date();
  document.getElementById('dateDisplay').textContent = now.toLocaleDateString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
  document.getElementById('timeDisplay').textContent = now.toLocaleTimeString('id-ID', {
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  document.getElementById('queueDate').textContent = TODAY_KEY;
  document.getElementById('kasirQueueDate').textContent = TODAY_KEY;
}

setInterval(updateClock, 1000);
updateClock();

// ===== TABS =====
function switchTab(tab) {
  document.querySelectorAll('.tab').forEach((t, i) => {
    t.classList.toggle('active', (i === 0 && tab === 'siswa') || (i === 1 && tab === 'kasir'));
  });
  document.getElementById('page-siswa').classList.toggle('active', tab === 'siswa');
  document.getElementById('page-kasir').classList.toggle('active', tab === 'kasir');
  renderAll();
}

// ===== TAKE NUMBER =====
function takeNumber() {
  const name = document.getElementById('inputName').value.trim();
  const cls = document.getElementById('inputClass').value;

  if (!name) { showToast('Masukkan nama kamu dulu!'); return; }
  if (!cls) { showToast('Pilih kelas kamu dulu!'); return; }

  const entry = {
    number: nextNumber++,
    name,
    class: cls,
    status: 'waiting',
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    date: TODAY_KEY
  };

  queue.push(entry);
  saveState();
  renderAll();

  // Show ticket
  document.getElementById('ticketNum').textContent = entry.number;
  document.getElementById('ticketName').textContent = entry.name;
  document.getElementById('ticketClass').textContent = 'Kelas ' + entry.class;
  document.getElementById('ticketDateInfo').textContent = 'Berlaku: ' + entry.date;
  document.getElementById('ticketPopup').classList.add('show');

  document.getElementById('inputName').value = '';
  document.getElementById('inputClass').value = '';
}

function closeTicket() {
  document.getElementById('ticketPopup').classList.remove('show');
}

// ===== KASIR ACTIONS =====
function callNext() {
  const nextIdx = queue.findIndex(q => q.status === 'waiting');
  if (nextIdx === -1) { showToast('Tidak ada antrian menunggu!'); return; }

  // If there's currently someone being called, mark them as skipped if not done
  if (currentCallingIndex >= 0 && queue[currentCallingIndex]?.status === 'calling') {
    // just move on
  }

  queue[nextIdx].status = 'calling';
  currentCallingIndex = nextIdx;
  saveState();
  renderAll();
  showToast('Memanggil nomor ' + queue[nextIdx].number + '!');
}

function markDone() {
  if (currentCallingIndex < 0) return;
  queue[currentCallingIndex].status = 'done';
  currentCallingIndex = -1;
  saveState();
  renderAll();
  showToast('Antrian selesai dilayani ✅');
}

function skipCurrent() {
  if (currentCallingIndex < 0) return;
  queue[currentCallingIndex].status = 'skipped';
  currentCallingIndex = -1;
  saveState();
  renderAll();
  showToast('Antrian di-skip ⏭');
}

// ===== PASSWORD (hardcoded) =====
const RESET_PASSWORD = 'kantin123'; // Password tetap

function promptReset() {
  document.getElementById('pwInput').value = '';
  document.getElementById('pwError').textContent = '';
  document.getElementById('pwPopup').classList.add('show');
  setTimeout(() => document.getElementById('pwInput').focus(), 100);
}

function closePwPopup() {
  document.getElementById('pwPopup').classList.remove('show');
}

function togglePwVisibility() {
  const inp = document.getElementById('pwInput');
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

function confirmReset() {
  const entered = document.getElementById('pwInput').value;
  if (entered === RESET_PASSWORD) {
    closePwPopup();
    resetQueue();
  } else {
    document.getElementById('pwError').textContent = '❌ Password salah, coba lagi!';
    document.getElementById('pwInput').value = '';
    document.getElementById('pwInput').focus();
  }
}

function resetQueue() {
  queue = [];
  nextNumber = 1;
  currentCallingIndex = -1;
  saveState();
  renderAll();
  showToast('Antrian direset 🗑');
}

// ===== RENDER =====
function renderAll() {
  const waiting = queue.filter(q => q.status === 'waiting').length;
  const done = queue.filter(q => q.status === 'done' || q.status === 'skipped').length;
  const calling = queue.find(q => q.status === 'calling');

  // Stats
  document.getElementById('statTotal').textContent = queue.length;
  document.getElementById('statWaiting').textContent = waiting;
  document.getElementById('statDone').textContent = done;
  document.getElementById('waitingCount').textContent = waiting;

  // Current serving display
  const servingEl = document.getElementById('currentServing');
  if (calling) {
    servingEl.textContent = calling.number;
    servingEl.classList.add('animate');
    setTimeout(() => servingEl.classList.remove('animate'), 400);
  } else {
    servingEl.textContent = '—';
  }

  // Queue list (siswa)
  const listBody = document.getElementById('queueListBody');
  if (queue.length === 0) {
    listBody.innerHTML = '<div class="no-queue">Belum ada antrian hari ini</div>';
  } else {
    listBody.innerHTML = queue.map(q => `
      <div class="queue-item ${q.status === 'calling' ? 'calling' : ''} ${q.status === 'skipped' ? 'skipped' : ''}">
        <div class="q-num">${q.number}</div>
        <div class="q-info">
          <div class="q-name">${q.name}</div>
          <div class="q-class">${q.class} · ${q.time}</div>
        </div>
        <div class="q-status ${q.status}">${
          q.status === 'waiting' ? 'MENUNGGU' :
          q.status === 'calling' ? 'DIPANGGIL' :
          q.status === 'skipped' ? 'SKIP' : 'SELESAI'
        }</div>
      </div>
    `).join('');
  }

  // Kasir display
  const kasirDisplay = document.getElementById('kasirDisplay');
  const kasirBtns = document.getElementById('kasirBtns');
  if (calling) {
    kasirDisplay.innerHTML = `
      <div class="kasir-calling">
        <div class="calling-label">Sedang Dipanggil</div>
        <div class="calling-number">${calling.number}</div>
        <div class="calling-name">${calling.name} · ${calling.class}</div>
      </div>
    `;
    kasirBtns.style.display = 'grid';
  } else {
    kasirDisplay.innerHTML = '<div class="no-queue">Tidak ada yang sedang dipanggil</div>';
    kasirBtns.style.display = 'none';
  }

  // Kasir list
  const kasirList = document.getElementById('kasirListBody');
  if (queue.length === 0) {
    kasirList.innerHTML = '<div class="no-queue">Belum ada antrian</div>';
  } else {
    kasirList.innerHTML = queue.map(q => `
      <div class="queue-item ${q.status === 'calling' ? 'calling' : ''} ${q.status === 'skipped' ? 'skipped' : ''}">
        <div class="q-num">${q.number}</div>
        <div class="q-info">
          <div class="q-name">${q.name}</div>
          <div class="q-class">${q.class} · ${q.time}</div>
        </div>
        <div class="q-status ${q.status}">${
          q.status === 'waiting' ? 'MENUNGGU' :
          q.status === 'calling' ? 'DIPANGGIL' :
          q.status === 'skipped' ? 'SKIP' : 'SELESAI'
        }</div>
      </div>
    `).join('');
  }
}

// ===== TOAST =====
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// ===== INIT =====
loadState();
renderAll();