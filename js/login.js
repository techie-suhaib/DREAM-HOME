// ============================================================
//  public/js/login.js  —  Home page logic
//  Handles: login modal, public seat lookup, session check
// ============================================================

// ── Modal helpers ──
function openLogin() {
    const modal = document.getElementById('loginModal');
    const elements = modal.querySelectorAll('.animate-stagger');
    
    // Reset animations by momentarily removing the class
    elements.forEach(el => {
        el.style.animation = 'none';
        void el.offsetWidth; // trigger reflow
        el.style.animation = '';
    });
    
    modal.style.display = 'flex';
    setTimeout(() => document.getElementById('username').focus(), 50);
}

function closeLogin() {
    document.getElementById('loginModal').style.display = 'none';
    clearAlert('loginAlert');
}

// ── Password visibility toggle ──
document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'togglePassword') {
        const passwordInput = document.getElementById('password');
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        
        // Toggle icon
        e.target.classList.toggle('fa-eye');
        e.target.classList.toggle('fa-eye-slash');
        
        // Optional: change color when active
        e.target.style.color = type === 'text' ? 'var(--accent)' : 'var(--text-muted)';
    }
});

// Close modal on backdrop click
document.getElementById('loginModal').addEventListener('click', function (e) {
    if (e.target === this) closeLogin();
});

// Close modal on Escape key
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLogin(); });

// ── Alert helpers ──
function showAlert(containerId, message, type = 'error') {
    const container = document.getElementById(containerId);
    container.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
}
function clearAlert(containerId) {
    document.getElementById(containerId).innerHTML = '';
}

// ── Update header links based on login state ──
function setHeaderState(user) {
    const loginLink    = document.getElementById('loginLink');
    const logoutLink   = document.getElementById('logoutLink');
    const dashboardBtn = document.getElementById('dashboardBtn');
    const loginShortcut = document.getElementById('loginShortcut');

    if (user) {
        loginLink.classList.add('hidden');
        logoutLink.classList.remove('hidden');
        loginShortcut && loginShortcut.classList.add('hidden');

        // Show Dashboard button pointing to correct portal
        if (dashboardBtn) {
            dashboardBtn.classList.remove('hidden');
            dashboardBtn.href = user.role === 'admin' ? '/admin' : '/student';
            dashboardBtn.innerHTML = `<i class="fa-solid fa-gauge"></i> ${user.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}`;
        }
    } else {
        loginLink.classList.remove('hidden');
        logoutLink.classList.add('hidden');
        if (dashboardBtn) dashboardBtn.classList.add('hidden');
    }
}

// ── Logout ──
async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setHeaderState(null);
    window.location.reload();
}

// ────────────────────────────────────────────
//  LOGIN FORM
// ────────────────────────────────────────────
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert('loginAlert');

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const btn = document.getElementById('loginBtn');

    if (!username || !password) {
        showAlert('loginAlert', 'Please enter your username and password.');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Signing in…';

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
            showAlert('loginAlert', data.message || 'Login failed.');
            return;
        }

        // Redirect to the right dashboard
        window.location.href = data.user.role === 'admin' ? '/admin' : '/student';

    } catch {
        showAlert('loginAlert', 'Cannot connect to server. Please try again.');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Sign In';
    }
});

// ────────────────────────────────────────────
//  SEAT LOOKUP FORM (public, no login needed)
// ────────────────────────────────────────────

document.getElementById('lookupForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const roll = document.getElementById('rollInput').value.trim().toUpperCase();
    const result = document.getElementById('lookupResult');
    const btn = document.getElementById('lookupBtn');

    if (!roll) {
        showAlert('lookupAlert', 'Please enter your roll number.', 'error');
        return;
    }

    clearAlert('lookupAlert');
    btn.disabled = true;
    btn.innerHTML = ' &nbsp;Searching…';
    result.innerHTML = '<div class="spinner"></div>';

    try {
        let url = `/api/student/lookup?roll=${encodeURIComponent(roll)}`;

        const res = await fetch(url);
        const data = await res.json();

        if (!res.ok || !data.success) {
            result.innerHTML = `<div class="alert alert-error"><i class="fa-solid fa-xmark"></i> &nbsp;${data.message}</div>`;
            return;
        }

        const { student, seats } = data;

        // Build seat rows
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
        <div class="seat-badge">
          ${s.seat_number}
          <small>Seat No.</small>
        </div>
      </div>
    `).join('');

        result.innerHTML = `
      <div class="result-banner">
        <div class="result-avatar">${student.department.charAt(0)}</div>
        <div>
          <h3>Sem ${student.semester} - ${student.department}</h3>
          <p>Reg No: ${student.roll}</p>
        </div>
      </div>
      <div>${rows}</div>
      <p style="font-size:0.75rem;color:var(--text-muted);margin-top:0.75rem;text-align:center">
        Showing ${seats.length} exam seat(s) &nbsp;·&nbsp; Report discrepancies to the Examination Section
      </p>
    `;

    } catch (err) {
        result.innerHTML = '<div class="alert alert-error">Server error. Please try again.</div>';
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> &nbsp;Find My Seat';
    }
});

// ────────────────────────────────────────────
//  Load public stats for the info tiles
// ────────────────────────────────────────────
async function loadPublicStats() {
    try {
        const res = await fetch('/api/student/stats');
        const data = await res.json();
        if (data.success) {
            // Info tiles in welcome card
            const tileStu = document.getElementById('tileStu');
            const tileEx = document.getElementById('tileEx');
            const tileSeats = document.getElementById('tileSeats');
            if (tileStu) tileStu.textContent = data.stats.students;
            if (tileEx) tileEx.textContent = data.stats.exams;
            if (tileSeats) tileSeats.textContent = data.stats.assigned;

            // Hero banner stats
            const hbStu = document.getElementById('hbStu');
            const hbEx = document.getElementById('hbEx');
            const hbSeats = document.getElementById('hbSeats');
            if (hbStu) hbStu.textContent = data.stats.students;
            if (hbEx) hbEx.textContent = data.stats.exams;
            if (hbSeats) hbSeats.textContent = data.stats.assigned;
        }
    } catch (_) { }
}

// ────────────────────────────────────────────
//  PUBLIC TIMETABLE (Notice Board)
// ────────────────────────────────────────────
async function loadPublicTimetable() {
    const tbody = document.getElementById('publicTimetableBody');
    if (!tbody) return;

    try {
        const res = await fetch('/api/student/timetable');
        const data = await res.json();
        
        if (!data.success || !data.timetable || data.timetable.length === 0) {
            tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--text-muted)">No exams scheduled currently.</td></tr>`;
            return;
        }

        let rowsHTML = data.timetable.map(ex => `
            <div class="airport-row" style="display:flex; border-bottom:1px solid var(--border-light); padding:0.4rem 0;">
                <div style="flex:0 0 35%; padding-right:0.5rem; font-size:0.75rem;">
                    <div style="font-weight:600; color:var(--text-dark);">${ex.exam_date}</div>
                    <div style="color:var(--text-muted); font-size:0.7rem;">${ex.start_time} - ${ex.end_time}</div>
                </div>
                <div style="flex:1; padding-right:0.5rem; font-size:0.8rem; font-weight:500;">
                    <div style="font-size:0.7rem; color:var(--accent); margin-bottom:0.1rem;">${ex.subcode}</div>
                    ${ex.subject}
                </div>
                <div style="flex:0 0 25%; text-align:right; font-size:0.75rem;">
                    <div style="margin-bottom:0.1rem;"><span class="badge badge-gold" style="font-size:0.65rem; padding:0.15rem 0.4rem;">${ex.department}</span></div>
                    <div style="color:var(--text-muted); font-size:0.7rem;">Sem ${ex.semester}</div>
                </div>
            </div>
        `).join('');

        // Duplicate the rows so the scrolling ticker has a continuous loop effect
        tbody.innerHTML = rowsHTML + rowsHTML;

    } catch (err) {
        tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:2rem; color:var(--danger)">Failed to load timetable.</td></tr>`;
    }
}

// ────────────────────────────────────────────
//  Public Notice Board loader
// ────────────────────────────────────────────
async function loadPublicNotices() {
    const board = document.getElementById('publicNoticeBoard');
    if (!board) return;
    try {
        const res = await fetch('/api/student/notices');
        const data = await res.json();
        
        let noticesHTML = '';
        if (!data.success || !data.notices.length) {
            noticesHTML = `<div style="text-align:center; padding:3rem 1rem; color:var(--text-muted); font-size:0.9rem; font-style:italic;">No notices at this time.</div>`;
        } else {
            const priorityStyle = { normal: '#22c55e', important: '#f59e0b', urgent: '#ef4444' };
            const priorityIcon  = { normal: '<i class="fa-solid fa-circle" style="color:var(--success)"></i>', important: '<i class="fa-solid fa-circle" style="color:var(--warning)"></i>', urgent: '<i class="fa-solid fa-circle" style="color:var(--danger)"></i>' };
            noticesHTML = data.notices.map(n => `
                <div style="padding:1rem 0; border-bottom:1px solid var(--border); background:transparent;">
                    <div style="display:flex; align-items:center; gap:0.6rem; margin-bottom:0.4rem;">
                        <span style="font-size:0.85rem;">${priorityIcon[n.priority]||'<i class="fa-solid fa-circle" style="color:var(--success)"></i>'}</span>
                        <strong style="color:var(--text-dark); font-size:1rem; letter-spacing:-0.01em;">${n.title}</strong>
                        <span style="margin-left:auto; font-size:0.75rem; font-weight:500; color:var(--text-muted); opacity:0.8;">${new Date(n.created_at).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span>
                    </div>
                    <p style="margin:0; font-size:0.88rem; color:var(--text-body); line-height:1.6; padding-left:1.5rem; white-space:pre-wrap;">${n.message}</p>
                </div>
            `).join('');
        }

        board.style.position = 'relative';
        board.innerHTML = `
            <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; opacity:0.06; pointer-events:none; z-index:0; user-select:none; min-height:250px;">
                <img src="/images/pec-logo.png" alt="Logo" style="width:160px; margin-bottom:1.5rem; filter:grayscale(100%);" onerror="this.style.display='none'" />
                <h3 style="font-size:1.75rem; font-weight:800; margin:0 0 0.5rem 0; color:var(--text-dark); text-align:center;">Priyadarshini Engineering College</h3>
                <div style="font-size:1.15rem; font-weight:700; margin:0 0 0.3rem 0; color:var(--text-dark); text-align:center;">Anna University Affiliated &middot; AICTE Approved</div>
                <div style="font-size:0.95rem; font-weight:600; color:var(--text-muted); text-align:center;">Vaniyambadi, Tirupattur District, Tamil Nadu</div>
            </div>
            <div style="position:relative; z-index:1; min-height:100%;">
                ${noticesHTML}
            </div>
        `;

    } catch (err) {
        board.innerHTML = `<p style="text-align:center;padding:1rem;color:#64748b;font-size:0.82rem;">Unable to load notices.</p>`;
    }
}

// ────────────────────────────────────────────
//  Init & Session Check
// ────────────────────────────────────────────

(async function init() {
    // Load public stats
    loadPublicStats();
    // Load the public timetable
    loadPublicTimetable();
    // Load COE notice board
    loadPublicNotices();

    try {
        const res = await fetch('/api/auth/me');
        const data = await res.json();
        if (data.success && data.user) {
            setHeaderState(data.user);
        } else {
            setHeaderState(null);
        }
    } catch (_) {
        setHeaderState(null);
    }
})();
