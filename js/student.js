// ============================================================
//  public/js/student.js  —  Student dashboard
// ============================================================

const topbarTitles = {
  lookup: { title: 'Seat Lookup', sub: 'Search for any student\'s seat assignment' },
  cgpa: { title: 'CGPA Calculator', sub: 'Calculate your aggregate GPA and percentage' }
};

// ── Section navigation ──
function showSection(name) {
  document.querySelectorAll('.d-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.d-nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`section-${name}`).classList.add('active');
  document.getElementById(`nav-${name}`).classList.add('active');
  document.getElementById('topbarTitle').textContent = topbarTitles[name].title;
  document.getElementById('topbarSub').textContent = topbarTitles[name].sub;

  if (name === 'cgpa') {
    const list = document.getElementById('semesterRowsList');
    if (list.children.length === 0) {
      for (let i = 1; i <= 4; i++) addSemesterRow(); // Add 4 default rows
    }
  }
}

// ── Mobile & Desktop Sidebar ──
function toggleSidebar() {
  if (window.innerWidth > 768) {
    document.body.classList.toggle('sidebar-collapsed');
  } else {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('active');
  }
}
function closeSidebar() {
  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
  }
}

// ── Logout ──
async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/';
}

// ── Session guard ──
async function loadUserInfo() {
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    if (!res.ok || !data.success) { window.location.href = '/'; return; }
    if (data.user.role !== 'student') { window.location.href = '/admin'; return; }

    const initial = data.user.username.charAt(0).toUpperCase();
    document.getElementById('userName').textContent = data.user.username;
    document.getElementById('userAvatar').textContent = initial;
  } catch (_) { window.location.href = '/'; }
}

// ── Lookup form ──
document.getElementById('lookupForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const roll = document.getElementById('rollLookup').value.trim().toUpperCase();
  const result = document.getElementById('lookupResult');
  const btn = document.getElementById('lookupBtn');

  if (!roll) {
    document.getElementById('lookupAlert').innerHTML =
      '<div class="alert alert-error">Enter a roll number.</div>';
    return;
  }
  document.getElementById('lookupAlert').innerHTML = '';

  btn.disabled = true;
  btn.textContent = 'Searching…';
  result.innerHTML = '<div class="spinner"></div>';

  try {
    const res = await fetch(`/api/student/lookup?roll=${encodeURIComponent(roll)}`);
    const data = await res.json();
    if (!res.ok || !data.success) {
      result.innerHTML = `<div class="alert alert-error">${data.message}</div>`;
      return;
    }

    const { student, seats } = data;
    const rows = seats.map((s, i) => `
      <div class="seat-row" style="animation-delay:${i * 0.06}s">
        <div>
          <div class="seat-subject">${s.subcode} - ${s.subject}</div>
          <div class="seat-meta-inline">
            <span><i class="fa-solid fa-calendar-days"></i> ${s.exam_date}</span>
            <span> ${s.start_time} – ${s.end_time}</span>
            <span><i class="fa-solid fa-school"></i> ${s.room_name}</span>
            <span> ${s.building}, Floor ${s.floor}</span>
          </div>
        </div>
        <div class="seat-badge">${s.seat_number}<small>Seat No.</small></div>
      </div>
    `).join('');

    result.innerHTML = `
      <div class="result-banner" style="margin-top:0">
        <div class="result-avatar">${student.department.charAt(0)}</div>
        <div><h3>Sem ${student.semester} - ${student.department}</h3>
        <p>Reg No: ${student.roll}</p></div>
      </div>
      ${rows}
    `;
  } catch (_) {
    result.innerHTML = '<div class="alert alert-error">Server error. Try again.</div>';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Search';
  }
});

// ────────────────────────────────────────────
//  CGPA CALCULATOR LOGIC
// ────────────────────────────────────────────
let semCount = 0;
let subCount = 0;
const gradePoints = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'U': 0 };

function switchCgpaMode(mode) {
  const isCumulative = mode === 'cumulative';
  
  // Toggles wraps
  document.getElementById('cgpa-cumulative-wrap').style.display = isCumulative ? 'grid' : 'none';
  document.getElementById('cgpa-semester-wrap').style.display = isCumulative ? 'none' : 'grid';
  
  // Update buttons
  const btnCum = document.getElementById('mode-btn-cumulative');
  const btnSem = document.getElementById('mode-btn-semester');
  
  if (isCumulative) {
    btnCum.style.background = 'var(--navy)';
    btnCum.style.color = 'white';
    btnSem.style.background = 'transparent';
    btnSem.style.color = 'var(--text-muted)';
  } else {
    btnSem.style.background = '#0891b2';
    btnSem.style.color = 'white';
    btnCum.style.background = 'transparent';
    btnCum.style.color = 'var(--text-muted)';
    if (document.getElementById('subjectRowsList').children.length === 0) {
      for (let i = 0; i < 5; i++) addSubjectRow();
    }
  }
}

function addSemesterRow() {
  semCount++;
  const list = document.getElementById('semesterRowsList');
  if (!list) return;

  const div = document.createElement('div');
  div.className = 'sem-row-item';
  div.style.display = 'flex';
  div.style.alignItems = 'center';
  div.style.gap = '1rem';
  div.style.padding = '0.75rem';
  div.style.background = 'var(--bg-white)';
  div.style.borderRadius = '10px';
  div.style.border = '1px solid var(--border)';
  div.id = `sem-row-${semCount}`;
  div.innerHTML = `
    <div style="flex:1;">
        <label style="display:block; font-size:0.7rem; font-weight:700; color:var(--navy); margin-bottom:0.3rem; text-transform:uppercase;">Semester ${semCount}</label>
        <input type="number" step="0.01" min="0" max="10" placeholder="0.00" class="sem-gpa" 
               style="width:100%; padding:0.6rem; border-radius:6px; border:1.5px solid var(--border); background:var(--bg); color:var(--text-dark); font-weight:600; font-family:var(--font-body);">
    </div>
    <button onclick="removeSemesterRow('${div.id}')" 
            style="background:#fee2e2; border:none; color:#ef4444; border-radius:6px; cursor:pointer; width:38px; height:38px; display:flex; align-items:center; justify-content:center; margin-top:1.1rem; transition:all 0.2s;">
        <i class="fa-solid fa-trash-can" style="font-size:1rem;"></i>
    </button>
  `;
  list.appendChild(div);
}

function removeSemesterRow(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function calculateFinalCGPA() {
  const gpas = Array.from(document.querySelectorAll('.sem-gpa'))
    .map(input => parseFloat(input.value))
    .filter(val => !isNaN(val) && val > 0);

  if (gpas.length === 0) {
    document.getElementById('cgpaAlert').innerHTML = '<div class="alert alert-error">Please enter at least one GPA.</div>';
    return;
  }
  document.getElementById('cgpaAlert').innerHTML = '';

  const total = gpas.reduce((sum, val) => sum + val, 0);
  const cgpa = total / gpas.length;
  const percentage = cgpa * 9.5;

  animateNumber('cgpaDisplay', cgpa, 2);
  animateNumber('percentDisplay', percentage, 1, '%');

  const comment = document.getElementById('cgpaComment');
  if (cgpa >= 9) comment.textContent = "Outstanding Performance! 🌟";
  else if (cgpa >= 8) comment.textContent = "Excellent Work! 🚀";
  else if (cgpa >= 7) comment.textContent = "Good Progress! 👍";
  else if (cgpa >= 6) comment.textContent = "Keep Improving! 📈";
  else comment.textContent = "Focus more on upcoming exams!";
}

function addSubjectRow() {
  subCount++;
  const list = document.getElementById('subjectRowsList');
  if (!list) return;

  const div = document.createElement('div');
  div.id = `sub-row-${subCount}`;
  div.style.display = 'grid';
  div.style.gridTemplateColumns = '1fr 120px 40px';
  div.style.gap = '0.75rem';
  div.style.alignItems = 'end';
  div.style.background = 'var(--bg-white)';
  div.style.padding = '0.75rem';
  div.style.borderRadius = '10px';
  div.style.border = '1px solid var(--border)';
  
  div.innerHTML = `
    <div>
        <label style="display:block; font-size:0.65rem; font-weight:700; color:#0891b2; margin-bottom:0.3rem; text-transform:uppercase;">Subject Name</label>
        <input type="text" placeholder="Subject Name" 
               style="width:100%; padding:0.6rem; border-radius:6px; border:1.5px solid var(--border); background:var(--bg); color:var(--text-dark); font-size:0.85rem;">
    </div>
    <div>
        <label style="display:block; font-size:0.65rem; font-weight:700; color:#0891b2; margin-bottom:0.3rem; text-transform:uppercase;">Marks (out of 100)</label>
        <input type="number" class="sub-marks" placeholder="0" min="0" max="100"
               style="width:100%; padding:0.6rem; border-radius:6px; border:1.5px solid var(--border); background:var(--bg); color:var(--text-dark); font-weight:600; text-align:center;">
    </div>
    <button onclick="removeSubjectRow('${div.id}')" 
            style="background:#fee2e2; border:none; color:#ef4444; border-radius:6px; cursor:pointer; width:38px; height:38px; display:flex; align-items:center; justify-content:center; transition:all 0.2s;">
        <i class="fa-solid fa-xmark"></i>
    </button>
  `;
  list.appendChild(div);
}

function removeSubjectRow(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function calculateSemesterGPA() {
  const inputs = Array.from(document.querySelectorAll('.sub-marks'));
  let totalMarks = 0;
  let count = 0;

  inputs.forEach(input => {
    const marks = parseFloat(input.value);
    if (!isNaN(marks)) {
      totalMarks += marks;
      count++;
    }
  });

  if (count === 0) {
    document.getElementById('semesterGpaAlert').innerHTML = '<div class="alert alert-error">Please enter marks for at least one subject.</div>';
    return;
  }
  document.getElementById('semesterGpaAlert').innerHTML = '';

  const percentage = totalMarks / count;
  const gpa = percentage / 9.5; // Inverse of GPA * 9.5

  animateNumber('semPercentDisplay', percentage, 1, '%');
  animateNumber('semGpaDisplay', gpa, 2);

  const comment = document.getElementById('semGpaComment');
  if (percentage >= 90) comment.textContent = "Unstoppable! 🏆";
  else if (percentage >= 80) comment.textContent = "Brilliant! ✨";
  else if (percentage >= 70) comment.textContent = "Very Good! 👌";
  else if (percentage >= 50) comment.textContent = "Keep it up!";
  else comment.textContent = "Focus more on next sem!";
}

function animateNumber(id, endValue, decimals, suffix = '') {
  const el = document.getElementById(id);
  if (!el) return;
  
  let startValue = parseFloat(el.textContent) || 0;
  const duration = 800;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease out cubic
    const current = startValue + easeProgress * (endValue - startValue);
    el.textContent = current.toFixed(decimals) + suffix;

    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// ────────────────────────────────────────────
//  DARK MODE LOGIC
// ────────────────────────────────────────────
function toggleTheme() {
  const isDark = document.body.classList.toggle('dark-mode');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  updateThemeIcon(isDark);
}

function updateThemeIcon(isDark) {
  const icon = document.getElementById('themeIcon');
  if (icon) {
    icon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  }
}

// ── Init ──
(function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    updateThemeIcon(true);
  }
})();

loadUserInfo();
showSection('lookup');
