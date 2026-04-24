// ============================================================
//  public/js/admin.js  —  Admin dashboard logic
// ============================================================

const topbarMeta = {
  dashboard: { title: 'Dashboard', sub: 'System overview and recent seat assignments' },
  students: { title: 'Manage Students', sub: 'Add, view and remove student records' },
  rooms: { title: 'Manage Rooms', sub: 'Configure exam halls and rooms' },
  exams: { title: 'Manage Exams', sub: 'Schedule and manage upcoming exams' },
  assignments: { title: 'Seat Assignments', sub: 'Assign students to specific seats' },
  bulk: { title: 'Bulk Upload & Auto-Assign', sub: 'Import students via CSV and auto-generate seat assignments by department' },
  notices: { title: 'COE Notice Board', sub: 'Post and manage official announcements visible to all students' },
  queries: { title: 'Student Queries', sub: 'View and respond to student queries and feedback' }
};

// ── Utility: fetch wrapper ──
async function api(url, method = 'GET', body = null) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json();
  return { ok: res.ok, data };
}

// ── Utility: inline alert ──
function showAlert(id, message, type = 'error') {
  document.getElementById(id).innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  setTimeout(() => { document.getElementById(id).innerHTML = ''; }, 4500);
}

// ── Section navigation ──
function showSection(name) {
  document.querySelectorAll('.d-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.d-nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`section-${name}`).classList.add('active');
  const navEl = document.getElementById(`nav-${name}`);
  if (navEl) navEl.classList.add('active');
  document.getElementById('topbarTitle').textContent = topbarMeta[name].title;
  document.getElementById('topbarSub').textContent = topbarMeta[name].sub;

  // Load data
  if (name === 'dashboard') { loadStats(); loadDashAssignments(); }
  if (name === 'students') loadStudents();
  if (name === 'rooms') loadRooms();
  if (name === 'exams') loadExams();
  if (name === 'assignments') { loadAssignments(); populateAssignSelects(); }
  if (name === 'bulk') populateBulkSelects();
  if (name === 'notices') loadNotices();
  if (name === 'queries') loadQueries();
}

// ── Mobile & Desktop Sidebar ──
function toggleSidebar() {
  if (window.innerWidth <= 992) {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('active');
  } else {
    document.body.classList.toggle('sidebar-collapsed');
  }
}
function closeSidebar() {
  if (window.innerWidth <= 992) {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('active');
  }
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
    icon.className = isDark ? 'ph ph-sun' : 'ph ph-moon';
  }
}

// ── Init Theme ──
(function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    updateThemeIcon(true);
  }
})();

// ── Logout ──
async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/';
}

// ── Session guard ──
async function checkSession() {
  try {
    const { ok, data } = await api('/api/auth/me');
    if (!ok || !data.success) { window.location.href = '/'; return; }
    if (data.user.role !== 'admin') { window.location.href = '/student'; return; }
    document.getElementById('userName').textContent = data.user.username;
    document.getElementById('userAvatar').textContent = data.user.username.charAt(0).toUpperCase();
  } catch (_) { window.location.href = '/'; }
}

// ════════════════════════════════════════════
//  DASHBOARD
// ════════════════════════════════════════════
async function loadStats() {
  const row = document.getElementById('statsRow');
  const { ok, data } = await api('/api/admin/stats');
  if (!ok) { row.innerHTML = '<p class="text-muted">Failed to load stats.</p>'; return; }

  const { students, rooms, exams, assigned } = data.stats;
  row.innerHTML = `
    <div class="stat-card">
      <div class="stat-icon-wrap blue"><i class="ph ph-graduation-cap"></i></div>
      <div><div class="stat-value">${students}</div><div class="stat-label">Students</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon-wrap green"><i class="ph ph-buildings"></i></div>
      <div><div class="stat-value">${rooms}</div><div class="stat-label">Exam Rooms</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon-wrap gold"><i class="ph ph-notepad"></i></div>
      <div><div class="stat-value">${exams}</div><div class="stat-label">Exams</div></div>
    </div>
    <div class="stat-card">
      <div class="stat-icon-wrap purple"><i class="ph ph-armchair"></i></div>
      <div><div class="stat-value">${assigned}</div><div class="stat-label">Seats Assigned</div></div>
    </div>
  `;
}

async function loadDashAssignments() {
  const container = document.getElementById('dashAssignContainer');
  const { ok, data } = await api('/api/admin/assignments');
  if (!ok) { container.innerHTML = '<div class="alert alert-error">Failed to load.</div>'; return; }

  if (!data.assignments.length) {
    container.innerHTML = `
      <div class="empty-state"><div class="icon"><i class="ph ph-armchair"></i></div><p>No assignments yet.</p></div>
    `;
    return;
  }

  // Group by Room
  const groups = {};
  data.assignments.forEach(a => {
    if (!groups[a.room_name]) groups[a.room_name] = [];
    groups[a.room_name].push(a);
  });

  let html = '';
  const roomNames = Object.keys(groups).sort();
  roomNames.forEach(room => {
    const list = groups[room];
    html += `
      <div style="margin-bottom:1.5rem;">
        <div style="background:var(--bg-white); padding:0.6rem 1rem; border-radius:8px 8px 0 0; border:1px solid var(--border); border-bottom:none; display:flex; justify-content:space-between; align-items:center;">
           <span style="font-weight:700; font-size:0.85rem; color:var(--primary-adaptive);"><i class="ph ph-door-open"></i> Hall: ${room}</span>
           <span class="badge badge-navy" style="font-size:0.7rem;">${list.length} Students</span>
        </div>
        <div class="table-wrap" style="border-radius:0 0 8px 8px; margin:0; box-shadow:none;">
          <table style="margin:0;">
            <thead>
              <tr>
                <th>Reg. No</th>
                <th>Subject Code</th>
                <th>Subject</th>
                <th>Exam Date</th>
                <th>Seat</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(a => `
                <tr>
                  <td data-label="Reg. No"><strong style="color:var(--primary-adaptive); font-size:0.88rem;">${a.register_number}</strong></td>
                  <td data-label="Sub Code">${a.subcode}</td>
                  <td data-label="Subject">${a.subject}</td>
                  <td data-label="Date">${a.exam_date}</td>
                  <td data-label="Seat"><strong>${a.seat_number}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;
}

// ════════════════════════════════════════════
//  STUDENTS
// ════════════════════════════════════════════
// ════════════════════════════════════════════
//  STUDENTS
// ════════════════════════════════════════════
let allStudents = [];
let activeDeptFilters = new Set();

async function loadStudents() {
  const tbody = document.getElementById('studentsBody');
  const { ok, data } = await api('/api/admin/students');
  if (!ok) { tbody.innerHTML = '<tr><td colspan="5">Failed to load.</td></tr>'; return; }

  allStudents = data.students || [];
  
  // Extract unique departments
  const depts = [...new Set(allStudents.map(s => s.department))].filter(Boolean).sort();
  renderStudentFilters(depts);
  filterAndRenderStudents();
}

function renderStudentFilters(depts) {
  const container = document.getElementById('studentDeptFilters');
  if (!container) return;

  if (depts.length === 0) {
    container.innerHTML = '<span class="text-muted" style="font-size:0.75rem;">No departments found</span>';
    return;
  }

  // "All" button
  const isAllActive = activeDeptFilters.size === 0;
  let html = `
    <button class="badge ${isAllActive ? 'badge-navy' : ''}" 
            style="cursor:pointer; border:1px solid var(--navy); border-radius:12px; transition:all 0.2s; padding:0.3rem 0.8rem; font-weight:700; ${isAllActive ? 'background:var(--navy); color:white;' : 'background:transparent; color:var(--navy);'}"
            onclick="clearStudentFilters()">All</button>
  `;

  // Dept buttons
  depts.forEach(dept => {
    const isActive = activeDeptFilters.has(dept);
    html += `
      <button class="badge ${isActive ? 'badge-navy' : ''}" 
              style="cursor:pointer; border:1px solid var(--navy); border-radius:12px; transition:all 0.2s; padding:0.3rem 0.8rem; font-weight:700; ${isActive ? 'background:var(--navy); color:white;' : 'background:transparent; color:var(--navy);'}"
              onclick="toggleStudentFilter('${dept.replace(/'/g, "\\\\'")}')">${dept}</button>
    `;
  });

  container.innerHTML = html;

  // Toggle "Delete Selected" button visibility
  const delBtn = document.getElementById('deleteSelectedBtn');
  if (delBtn) {
    if (activeDeptFilters.size > 0) {
      delBtn.style.display = 'inline-flex';
      const list = [...activeDeptFilters].sort().join(', ');
      delBtn.title = `Delete all students in: ${list}`;
      delBtn.innerHTML = `<i class="ph ph-trash"></i> Delete ${activeDeptFilters.size === 1 ? [...activeDeptFilters][0] : 'Selected'}`;
    } else {
      delBtn.style.display = 'none';
    }
  }
}

function toggleStudentFilter(dept) {
  if (activeDeptFilters.has(dept)) {
    activeDeptFilters.delete(dept);
  } else {
    activeDeptFilters.add(dept);
  }
  
  // Refresh UI
  const depts = [...new Set(allStudents.map(s => s.department))].filter(Boolean).sort();
  renderStudentFilters(depts);
  filterAndRenderStudents();
}

function clearStudentFilters() {
  activeDeptFilters.clear();
  const depts = [...new Set(allStudents.map(s => s.department))].filter(Boolean).sort();
  renderStudentFilters(depts);
  filterAndRenderStudents();
}

function filterAndRenderStudents() {
  const tbody = document.getElementById('studentsBody');
  if (!tbody) return;

  if (!allStudents.length) {
    tbody.innerHTML = `<tr><td colspan="5">
      <div class="empty-state"><div class="icon"><i class="ph ph-graduation-cap"></i></div><p>No students yet.</p></div>
    </td></tr>`;
    return;
  }

  const filtered = activeDeptFilters.size === 0 
    ? allStudents 
    : allStudents.filter(s => activeDeptFilters.has(s.department));

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="5">
      <div class="empty-state"><div class="icon"><i class="ph ph-magnifying-glass"></i></div><p>No students match the selected filters.</p></div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(s => `
    <tr>
      <td data-label="Reg. No"><strong style="color:var(--primary-adaptive); font-size:0.9rem;">${s.register_number}</strong></td>
      <td data-label="Name">${s.name || '-'}</td>
      <td data-label="Dept">${s.department}</td>
      <td data-label="Sem">Semester ${s.semester}</td>
      <td data-label="Actions" style="display:flex;gap:0.4rem;flex-wrap:wrap;">
        <button class="btn-edit-sm" onclick="openEditStudent(${s.id},'${s.register_number}','${(s.name || '').replace(/'/g,"\\'")}', '${s.department.replace(/'/g,"\\'")}',${s.semester})"><i class="ph ph-pencil"></i> Edit</button>
        <button class="btn-danger-sm" onclick="deleteStudent(${s.id},'${s.register_number}')"><i class="ph ph-trash"></i> Remove</button>
      </td>
    </tr>
  `).join('');
}

document.getElementById('addStudentForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('addStudentBtn');
  const body = {
    register_number: document.getElementById('sRoll').value.trim().toUpperCase(),
    name: document.getElementById('sName').value.trim(),
    department: document.getElementById('sDept').value.trim(),
    semester: document.getElementById('sSem').value
  };
  btn.disabled = true; btn.textContent = 'Adding…';
  const { ok, data } = await api('/api/admin/students', 'POST', body);
  btn.disabled = false; btn.textContent = 'Add Student';
  if (!ok) { showAlert('studentAlert', data.message); return; }
  showAlert('studentAlert', '<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Student added successfully!', 'success');
  document.getElementById('addStudentForm').reset();
  loadStudents();
});

async function deleteStudent(id, name) {
  if (!confirm(`Delete student with Reg No "${name}"? Their seat assignments will also be removed.`)) return;
  const { ok, data } = await api(`/api/admin/students/${id}`, 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadStudents(); loadStats();
}

function openEditStudent(id, register_number, name, department, semester) {
  showEditModal('Edit Student', `
    <div class="form-row">
      <div class="form-group">
        <label>Register Number</label>
        <input id="es_reg" class="form-control" value="${register_number}" />
      </div>
      <div class="form-group">
        <label>Student Name</label>
        <input id="es_name" class="form-control" value="${name}" />
      </div>
      <div class="form-group">
        <label>Department</label>
        <input id="es_dept" class="form-control" value="${department}" />
      </div>
      <div class="form-group">
        <label>Semester</label>
        <select id="es_sem" class="form-control">
          ${[1,2,3,4,5,6,7,8].map(n => `<option value="${n}" ${n==semester?'selected':''}>${n}</option>`).join('')}
        </select>
      </div>
    </div>
  `, async () => {
    const body = {
      register_number: document.getElementById('es_reg').value.trim().toUpperCase(),
      name: document.getElementById('es_name').value.trim(),
      department: document.getElementById('es_dept').value.trim(),
      semester: document.getElementById('es_sem').value
    };
    const { ok, data } = await api(`/api/admin/students/${id}`, 'PUT', body);
    if (!ok) { showEditAlert(data.message); return false; }
    loadStudents();
    return true;
  });
}

async function deleteAllStudents() {
  if (!confirm('Are you sure you want to delete ALL students? This cannot be undone and will remove all their seat assignments as well.')) return;
  const { ok, data } = await api('/api/admin/students/all', 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadStudents(); loadStats();
}

async function deleteSelectedDepts() {
  if (activeDeptFilters.size === 0) return;
  
  const depts = [...activeDeptFilters];
  const deptList = depts.join(', ');
  
  if (!confirm(`Delete ALL students in the following department(s): ${deptList}?\n\nThis cannot be undone and will also remove their seat assignments.`)) return;
  
  const btn = document.getElementById('deleteSelectedBtn');
  btn.disabled = true; btn.textContent = 'Deleting...';
  
  try {
    // We'll delete them one by one or we could add a multi-delete endpoint.
    // Given the current backend change, let's call the one we added for each.
    for (const dept of depts) {
      const { ok, data } = await api(`/api/admin/students/department/${encodeURIComponent(dept)}`, 'DELETE');
      if (!ok) { alert(`Failed to delete ${dept}: ${data.message}`); break; }
    }
    
    activeDeptFilters.clear();
    loadStudents(); loadStats();
  } catch (err) {
    alert('Error during deletion: ' + err.message);
  } finally {
    btn.disabled = false;
  }
}

// ════════════════════════════════════════════
//  ROOMS
// ════════════════════════════════════════════
async function loadRooms() {
  const tbody = document.getElementById('roomsBody');
  const { ok, data } = await api('/api/admin/rooms');
  if (!ok) { tbody.innerHTML = '<tr><td colspan="5">Failed to load.</td></tr>'; return; }

  if (!data.rooms.length) {
    tbody.innerHTML = `<tr><td colspan="5">
      <div class="empty-state"><div class="icon"><i class="ph ph-buildings"></i></div><p>No rooms configured.</p></div>
    </td></tr>`;
    return;
  }
  tbody.innerHTML = data.rooms.map(r => `
    <tr>
      <td data-label="Room"><strong>${r.room_name}</strong></td>
      <td data-label="Cap">${r.capacity} seats</td>
      <td data-label="Floor">Floor ${r.floor}</td>
      <td data-label="Building">${r.building}</td>
      <td data-label="Actions" style="display:flex;gap:0.4rem;flex-wrap:wrap;">
        <button class="btn-edit-sm" onclick="openEditRoom(${r.id},'${r.room_name.replace(/'/g,"\\'")}',${r.capacity},${r.floor},'${r.building.replace(/'/g,"\\'")}')" ><i class="ph ph-pencil"></i> Edit</button>
        <button class="btn-danger-sm" onclick="deleteRoom(${r.id},'${r.room_name.replace(/'/g,"\\'")}')" ><i class="ph ph-trash"></i> Remove</button>
      </td>
    </tr>
  `).join('');
}

document.getElementById('addRoomForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('addRoomBtn');
  const body = {
    room_name: document.getElementById('rName').value.trim(),
    capacity: document.getElementById('rCap').value,
    floor: document.getElementById('rFloor').value || 1,
    building: document.getElementById('rBuilding').value.trim()
  };
  btn.disabled = true; btn.textContent = 'Adding…';
  const { ok, data } = await api('/api/admin/rooms', 'POST', body);
  btn.disabled = false; btn.textContent = 'Add Room';
  if (!ok) { showAlert('roomAlert', data.message); return; }
  showAlert('roomAlert', '<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Room added!', 'success');
  document.getElementById('addRoomForm').reset();
  loadRooms();
});

async function deleteRoom(id, name) {
  if (!confirm(`Delete room "${name}"?`)) return;
  const { ok, data } = await api(`/api/admin/rooms/${id}`, 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadRooms(); loadStats();
}

function openEditRoom(id, room_name, capacity, floor, building) {
  showEditModal('Edit Room', `
    <div class="form-row">
      <div class="form-group">
        <label>Room Name</label>
        <input id="er_name" class="form-control" value="${room_name}" />
      </div>
      <div class="form-group">
        <label>Capacity</label>
        <input id="er_cap" class="form-control" type="number" min="1" value="${capacity}" />
      </div>
      <div class="form-group">
        <label>Floor</label>
        <input id="er_floor" class="form-control" type="number" min="0" value="${floor}" />
      </div>
      <div class="form-group">
        <label>Building</label>
        <input id="er_building" class="form-control" value="${building}" />
      </div>
    </div>
  `, async () => {
    const body = {
      room_name: document.getElementById('er_name').value.trim(),
      capacity: document.getElementById('er_cap').value,
      floor: document.getElementById('er_floor').value,
      building: document.getElementById('er_building').value.trim()
    };
    const { ok, data } = await api(`/api/admin/rooms/${id}`, 'PUT', body);
    if (!ok) { showEditAlert(data.message); return false; }
    loadRooms();
    return true;
  });
}

async function deleteAllRooms() {
  if (!confirm('Are you sure you want to delete ALL rooms? This cannot be undone.')) return;
  const { ok, data } = await api('/api/admin/rooms/all', 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadRooms(); loadStats();
}

// ════════════════════════════════════════════
//  EXAMS
// ════════════════════════════════════════════
async function loadExams() {
  const tbody = document.getElementById('examsBody');
  const { ok, data } = await api('/api/admin/exams');
  if (!ok) { tbody.innerHTML = '<tr><td colspan="7">Failed to load.</td></tr>'; return; }

  if (!data.exams.length) {
    tbody.innerHTML = `<tr><td colspan="7">
      <div class="empty-state"><div class="icon"><i class="ph ph-notepad"></i></div><p>No exams scheduled.</p></div>
    </td></tr>`;
    return;
  }
  tbody.innerHTML = data.exams.map(ex => `
    <tr>
      <td data-label="S.Code"><strong style="color:var(--primary-adaptive); font-size:0.9rem;">${ex.subcode}</strong></td>
      <td data-label="Subject">${ex.subject}</td>
      <td data-label="Dept">${ex.department}</td>
      <td data-label="Sem">Sem ${ex.semester}</td>
      <td data-label="Date">${ex.exam_date}</td>
      <td data-label="Sess"><strong>${ex.session || 'FN'}</strong></td>
      <td data-label="Time">${ex.start_time} – ${ex.end_time}</td>
      <td data-label="Actions" style="display:flex;gap:0.4rem;flex-wrap:wrap;">
        <button class="btn-edit-sm" onclick="openEditExam(${ex.id},'${ex.subcode}','${ex.subject.replace(/'/g,"\\'")}','${ex.exam_date}','${ex.start_time}','${ex.end_time}','${ex.department.replace(/'/g,"\\'")}',${ex.semester},'${ex.session || 'FN'}')"><i class="ph ph-pencil"></i> Edit</button>
        <button class="btn-danger-sm" onclick="deleteExam(${ex.id},'${ex.subject.replace(/'/g,"\\'")}')" ><i class="ph ph-trash"></i> Remove</button>
      </td>
    </tr>
  `).join('');
}

document.getElementById('addExamForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('addExamBtn');
  const body = {
    subcode: document.getElementById('eSubcode').value.trim().toUpperCase(),
    subject: document.getElementById('eSubject').value.trim(),
    exam_date: document.getElementById('eDate').value,
    start_time: document.getElementById('eStart').value,
    end_time: document.getElementById('eEnd').value,
    session: document.getElementById('eSession').value,
    department: document.getElementById('eDept').value.trim(),
    semester: document.getElementById('eSem').value
  };
  btn.disabled = true; btn.textContent = 'Scheduling…';
  const { ok, data } = await api('/api/admin/exams', 'POST', body);
  btn.disabled = false; btn.textContent = 'Schedule Exam';
  if (!ok) { showAlert('examAlert', data.message); return; }
  showAlert('examAlert', '<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Exam scheduled!', 'success');
  document.getElementById('addExamForm').reset();
  loadExams();
});

async function deleteExam(id, subject) {
  if (!confirm(`Delete exam "${subject}" and all its seat assignments?`)) return;
  const { ok, data } = await api(`/api/admin/exams/${id}`, 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadExams(); loadStats();
}

function openEditExam(id, subcode, subject, exam_date, start_time, end_time, department, semester, session) {
  showEditModal('Edit Exam', `
    <div class="form-row">
      <div class="form-group">
        <label>Subject Code</label>
        <input id="ee_subcode" class="form-control" value="${subcode}" />
      </div>
      <div class="form-group">
        <label>Subject Name</label>
        <input id="ee_subject" class="form-control" value="${subject}" />
      </div>
      <div class="form-group">
        <label>Department</label>
        <input id="ee_dept" class="form-control" value="${department}" />
      </div>
      <div class="form-group">
        <label>Semester</label>
        <select id="ee_sem" class="form-control">
          ${[1,2,3,4,5,6,7,8].map(n => `<option value="${n}" ${n==semester?'selected':''}>${n}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Exam Date</label>
        <input id="ee_date" class="form-control" type="date" value="${exam_date}" />
      </div>
      <div class="form-group">
        <label>Start Time</label>
        <input id="ee_start" class="form-control" type="time" value="${start_time}" />
      </div>
      <div class="form-group">
        <label>End Time</label>
        <input id="ee_end" class="form-control" type="time" value="${end_time}" />
      </div>
      <div class="form-group">
        <label>Session</label>
        <select id="ee_session" class="form-control">
          <option value="FN" ${session==='FN'?'selected':''}>FN</option>
          <option value="AN" ${session==='AN'?'selected':''}>AN</option>
        </select>
      </div>
    </div>
  `, async () => {
    const body = {
      subcode: document.getElementById('ee_subcode').value.trim().toUpperCase(),
      subject: document.getElementById('ee_subject').value.trim(),
      department: document.getElementById('ee_dept').value.trim(),
      semester: document.getElementById('ee_sem').value,
      exam_date: document.getElementById('ee_date').value,
      start_time: document.getElementById('ee_start').value,
      end_time: document.getElementById('ee_end').value,
      session: document.getElementById('ee_session').value
    };
    const { ok, data } = await api(`/api/admin/exams/${id}`, 'PUT', body);
    if (!ok) { showEditAlert(data.message); return false; }
    loadExams();
    return true;
  });
}

async function deleteAllExams() {
  if (!confirm('Are you sure you want to delete ALL exams? This cannot be undone and will remove all associated seat assignments.')) return;
  const { ok, data } = await api('/api/admin/exams/all', 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadExams(); loadStats();
}

// ════════════════════════════════════════════
//  ASSIGNMENTS
// ════════════════════════════════════════════
async function populateAssignSelects() {
  const [{ data: sD }, { data: eD }, { data: rD }] = await Promise.all([
    api('/api/admin/students'), api('/api/admin/exams'), api('/api/admin/rooms')
  ]);
  document.getElementById('aStudent').innerHTML =
    '<option value="">— Select Student —</option>' +
    (sD.students || []).map(s => `<option value="${s.id}">${s.register_number}</option>`).join('');
  document.getElementById('aExam').innerHTML =
    '<option value="">— Select Exam —</option>' +
    (eD.exams || []).map(e => `<option value="${e.id}">${e.subcode} · ${e.subject} · ${e.exam_date}</option>`).join('');
  document.getElementById('aRoom').innerHTML =
    '<option value="">— Select Room —</option>' +
    (rD.rooms || []).map(r => `<option value="${r.id}">${r.room_name} (Cap: ${r.capacity})</option>`).join('');
  document.getElementById('exportRoomSelect').innerHTML =
    '<option value="All">All Rooms</option>' +
    (rD.rooms || []).map(r => `<option value="${r.room_name}">${r.room_name}</option>`).join('');
}

async function loadAssignments() {
  const container = document.getElementById('assignmentsContainer');
  const { ok, data } = await api('/api/admin/assignments');
  if (!ok) { container.innerHTML = '<div class="alert alert-error">Failed to load.</div>'; return; }

  if (!data.assignments.length) {
    container.innerHTML = `
      <div class="empty-state"><div class="icon"><i class="ph ph-armchair"></i></div><p>No seat assignments yet.</p></div>
    `;
    return;
  }

  // Group by Room
  const rooms = {};
  data.assignments.forEach(a => {
    if (!rooms[a.room_name]) rooms[a.room_name] = [];
    rooms[a.room_name].push(a);
  });

  let html = '';
  const roomNames = Object.keys(rooms).sort();
  for (const rn of roomNames) {
    const list = rooms[rn];
    // Gather meta from first row for header display
    const firstA = list[0];
    const uniqueSubcodes = [...new Set(list.map(a => a.subcode))].filter(Boolean).join(', ');
    const headerDate   = firstA && firstA.exam_date ? firstA.exam_date : '';
    const headerSession= firstA && firstA.session && firstA.session !== 'undefined' ? firstA.session : 'FN';
    html += `
      <div style="margin-bottom:2rem; background:var(--bg-card); border-radius:8px; border:1px solid var(--border); overflow:hidden; box-shadow:var(--shadow-sm);">
        <div style="background:var(--bg-white); padding:0.85rem 1.25rem; border-bottom:1px solid var(--border); color:var(--text-dark); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <div style="display:flex;align-items:center;gap:1.5rem;flex-wrap:wrap;">
            <span style="font-weight:700;font-size:1rem;"><i class="ph ph-door-open"></i> Hall No: ${rn}</span>
            <span style="font-size:0.82rem;color:var(--text-muted);">Sub Code: <strong>${uniqueSubcodes}</strong></span>
            <span style="font-size:0.82rem;color:var(--text-muted);">Exam Date: <strong>${headerDate}</strong></span>
            <span style="font-size:0.82rem;color:var(--text-muted);">Session: <strong>${headerSession}</strong></span>
          </div>
          <div style="display:flex;align-items:center;gap:1rem;">
            <span class="badge badge-navy">${list.length} Seats</span>
            <button class="btn-danger-sm" onclick="deleteRoomAssignments('${rn}')" style="padding:0.4rem 0.8rem; font-size:0.75rem;"><i class="ph ph-trash"></i> Delete Room</button>
          </div>
        </div>
        <div class="table-wrap" style="box-shadow:none; border-radius:0; border:none; margin:0;">
          <table style="margin:0;">
            <thead style="background:var(--bg-card);">
              <tr>
                <th style="padding:0.75rem 1.25rem; color:var(--text-dark); border-bottom:2px solid var(--border); width: 80px;">Seat</th>
                <th style="padding:0.75rem 1.25rem; color:var(--text-dark); border-bottom:2px solid var(--border);">Register Number</th>
                <th style="padding:0.75rem 1.25rem; color:var(--text-dark); border-bottom:2px solid var(--border); width: 120px; text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(a => `
                <tr class="assign-row"
                    data-room_id="${a.room_id}"
                    data-student_id="${a.student_id}"
                    data-exam_id="${a.exam_id}"
                    data-reg="${a.register_number}"
                    data-seat="${a.seat_number}"
                    data-subcode="${a.subcode}"
                    data-date="${a.exam_date}"
                    data-session="${a.session && a.session !== 'undefined' ? a.session : 'FN'}"
                    data-room="${a.room_name}"
                    data-subject="${a.subject}">
                  <td data-label="Seat" style="padding:0.6rem 1.25rem; color:var(--text-body); border-bottom:1px solid var(--border);"><strong>${a.seat_number}</strong></td>
                  <td data-label="Reg. No" style="padding:0.6rem 1.25rem; border-bottom:1px solid var(--border);"><strong style="color:var(--primary-adaptive); font-size:0.9rem; letter-spacing:0.02em;">${a.register_number}</strong></td>
                  <td data-label="Actions" style="padding:0.6rem 1.25rem; border-bottom:1px solid var(--border); text-align:right;"><button class="btn-edit-sm" onclick="openEditAssignment(${a.id})" style="padding:0.3rem 0.6rem;"><i class="ph ph-pencil"></i></button> <button class="btn-danger-sm" onclick="deleteAssignment(${a.id})" style="padding:0.3rem 0.6rem;"><i class="ph ph-trash"></i></button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

  }
  container.innerHTML = html;
}

document.getElementById('addAssignForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('addAssignBtn');
  const body = {
    student_id: document.getElementById('aStudent').value,
    exam_id: document.getElementById('aExam').value,
    room_id: document.getElementById('aRoom').value,
    seat_number: document.getElementById('aSeat').value.trim()
  };
  if (!body.student_id || !body.exam_id || !body.room_id || !body.seat_number) {
    showAlert('assignAlert', 'Please fill in all fields.'); return;
  }
  btn.disabled = true; btn.textContent = 'Assigning…';
  const { ok, data } = await api('/api/admin/assignments', 'POST', body);
  btn.disabled = false; btn.textContent = 'Assign Seat';
  if (!ok) { showAlert('assignAlert', data.message); return; }
  showAlert('assignAlert', '<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Seat assigned!', 'success');
  document.getElementById('addAssignForm').reset();
  await populateAssignSelects();
  loadAssignments(); loadStats();
});

async function deleteAssignment(id) {
  if (!confirm('Remove this seat assignment?')) return;
  const { ok, data } = await api(`/api/admin/assignments/${id}`, 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadAssignments(); loadStats();
}

async function openEditAssignment(id) {
  const [{ data: sD }, { data: eD }, { data: rD }] = await Promise.all([
    api('/api/admin/students'), api('/api/admin/exams'), api('/api/admin/rooms')
  ]);
  const students = sD.students || [];
  const exams = eD.exams || [];
  const rooms = rD.rooms || [];
  
  const row = document.querySelector(`button[onclick="openEditAssignment(${id})"]`)?.closest('tr');
  const curSeat = row ? row.dataset.seat || '' : '';
  const curReg  = row ? row.dataset.reg || '' : '';
  const curSub  = row ? row.dataset.subcode || '' : '';
  const curHall = row ? row.dataset.room || '' : '';

  showEditModal('Edit Seat Assignment', `
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1.2rem;">
      <div class="form-group">
        <label>Register Number</label>
        <input id="ea_reg" class="form-control" value="${curReg}" list="dl_students" placeholder="Type Register No..." />
        <datalist id="dl_students">${students.map(s => `<option value="${s.register_number}">`).join('')}</datalist>
      </div>
      <div class="form-group">
        <label>Subject Code</label>
        <input id="ea_sub" class="form-control" value="${curSub}" list="dl_exams" placeholder="Type Subject Code..." />
        <datalist id="dl_exams">${exams.map(e => `<option value="${e.subcode}">${e.subject}</option>`).join('')}</datalist>
      </div>
      <div class="form-group">
        <label>Hall / Room</label>
        <input id="ea_hall" class="form-control" value="${curHall}" list="dl_rooms" placeholder="Type Hall Name..." />
        <datalist id="dl_rooms">${rooms.map(r => `<option value="${r.room_name}">`).join('')}</datalist>
      </div>
      <div class="form-group">
        <label>Seat Number</label>
        <input id="ea_seat" class="form-control" value="${curSeat}" />
      </div>
    </div>
  `, async () => {
    const regValue  = document.getElementById('ea_reg').value.trim().toUpperCase();
    const subValue  = document.getElementById('ea_sub').value.trim().toUpperCase();
    const hallValue = document.getElementById('ea_hall').value.trim();
    const seatValue = document.getElementById('ea_seat').value.trim();

    // Map strings to IDs
    const student = students.find(s => s.register_number === regValue);
    const exam    = exams.find(e => e.subcode === subValue);
    const room    = rooms.find(r => r.room_name === hallValue);

    if (!student) { showEditAlert('Invalid Register Number.'); return false; }
    if (!exam)    { showEditAlert('Invalid Subject Code.'); return false; }
    if (!room)    { showEditAlert('Invalid Hall Name.'); return false; }
    if (!seatValue) { showEditAlert('Seat Number is required.'); return false; }

    const body = {
      student_id: student.id,
      exam_id: exam.id,
      room_id: room.id,
      seat_number: seatValue
    };
    const { ok, data } = await api(`/api/admin/assignments/${id}`, 'PUT', body);
    if (!ok) { showEditAlert(data.message); return false; }
    loadAssignments();
    return true;
  });
}

async function deleteRoomAssignments(roomName) {
  if (!confirm(`Delete ALL seat assignments in room "${roomName}"? This cannot be undone.`)) return;
  const { ok, data } = await api(`/api/admin/assignments/room/${encodeURIComponent(roomName)}`, 'DELETE');
  if (!ok) { alert(data.message); return; }
  showAlert('assignAlert', `<i class="ph-fill ph-check-circle"></i> Repositoy room ${roomName} assignments cleared!`, 'success');
  loadAssignments(); loadStats();
}

async function openPublishModal() {
  const listEl = document.getElementById('publishExamsList');
  if(!listEl) return;
  listEl.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';
  document.getElementById('publishAlert').innerHTML = '';
  document.getElementById('publishModal').style.display = 'flex';

  const [{ data: examsData }, { data: settingsData }] = await Promise.all([
    api('/api/admin/exams'),
    api('/api/admin/settings/publish-seats')
  ]);

  const exams = examsData.exams || [];
  const publishedExams = settingsData.publishedExams || [];

  if (!exams.length) {
    listEl.innerHTML = '<span style="color:var(--text-muted);font-size:0.85rem;padding:1rem;">No exams scheduled.</span>';
    return;
  }

  listEl.innerHTML = exams.map(e => {
    const isPublished = publishedExams.includes(e.id);
    return `
    <div style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 0.5rem; border-bottom:1px solid var(--border); background:${isPublished ? '#f0fdf4' : 'transparent'}; border-radius:4px; margin-bottom:0.25rem;">
      <div>
        <div style="font-weight:600; font-size:0.85rem; color:${isPublished ? '#166534' : 'var(--text)'}">
          ${isPublished ? '<i class="ph-fill ph-check-circle" style="color:#22c55e"></i>' : ''} ${e.subcode}
        </div>
        <div style="color:var(--text-muted); font-size:0.8rem;">${e.subject}</div>
      </div>
      <div>
        ${isPublished 
          ? `<button class="btn" style="background:#ef4444; color:white; padding:0.3rem 0.6rem; font-size:0.8rem; border:none; cursor:pointer;" onclick="toggleSingleExamPublish(${e.id}, false)"><i class="ph ph-arrow-u-up-left"></i> Undo / Hide</button>`
          : `<button class="btn btn-primary" style="padding:0.3rem 0.6rem; font-size:0.8rem; cursor:pointer;" onclick="toggleSingleExamPublish(${e.id}, true)">Publish Seats</button>`
        }
      </div>
    </div>
  `;
  }).join('');
}

async function toggleSingleExamPublish(examId, shouldPublish) {
  const { ok: okGet, data: settingsData } = await api('/api/admin/settings/publish-seats');
  let published = settingsData?.publishedExams || [];
  
  if (shouldPublish) {
    if (!published.includes(examId)) published.push(examId);
  } else {
    published = published.filter(id => id !== examId);
  }
  
  const { ok, data } = await api('/api/admin/settings/publish-seats', 'POST', { publishedExams: published });
  if (ok) {
    openPublishModal(); 
    showAlert('assignAlert', `<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Seat details ${shouldPublish ? 'are now PUBLIC' : 'are now HIDDEN'} for this exam.`, 'success');
  } else {
    showAlert('publishAlert', data?.message || 'Failed to update', 'error');
  }
}

async function savePublishSettings() {
  document.getElementById('publishModal').style.display = 'none';
}

// ════════════════════════════════════════════
//  BULK UPLOAD & AUTO-ASSIGN
// ════════════════════════════════════════════

// Download a sample CSV template
function downloadTemplate() {
  const csv = 'register_number,name,department,semester\n51192462101,Alice Johnson,Computer Science,4\n51192462102,Bob Smith,Computer Science,4\n51192462201,John Doe,MBA,3';
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'students_template.csv';
  a.click();
  return false;
}

// Parse a CSV file in the browser (no library needed)
function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  return lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim());
    const obj = {};
    headers.forEach((h, i) => obj[h] = vals[i] || '');
    return obj;
  }).filter(r => r.register_number);
}

async function uploadCSV() {
  const file = document.getElementById('csvFile').files[0];
  const btn = document.getElementById('uploadBtn');
  const resultEl = document.getElementById('uploadResult');

  if (!file) {
    showAlert('bulkAlert', 'Please choose a CSV file first.'); return;
  }

  btn.disabled = true; btn.textContent = 'Uploading…';
  resultEl.innerHTML = '<div class="spinner"></div>';

  try {
    const text = await file.text();
    const students = parseCSV(text);

    if (!students.length) {
      showAlert('bulkAlert', 'CSV has no valid rows. Check the format.');
      resultEl.innerHTML = ''; return;
    }

    const { ok, data } = await api('/api/admin/bulk-import', 'POST', { students });
    if (!ok) { showAlert('bulkAlert', data.message); resultEl.innerHTML = ''; return; }

    resultEl.innerHTML = `
      <div class="alert alert-success" style="margin-top:1rem">
        <strong>${data.message}</strong>
        ${data.errors ? '<br/>Errors: ' + data.errors.join(', ') : ''}
      </div>
      <div class="alert alert-info" style="margin-top:0.5rem">
        Parsed <strong>${students.length}</strong> rows · Imported <strong>${data.imported}</strong> · Skipped <strong>${data.skipped}</strong>
      </div>
    `;
    loadStats();
    // Refresh dept dropdown after import
    populateBulkSelects();
  } catch (err) {
    showAlert('bulkAlert', 'Failed to read file: ' + err.message);
    resultEl.innerHTML = '';
  } finally {
    btn.disabled = false; btn.innerHTML = '<i class="ph ph-upload-simple"></i> Import';
  }
}

// Toggle exam card selection (big tick-box style)
window.toggleAssignMode = function() {
  // Clear all selections when mode is switched
  document.querySelectorAll('input[name="autoExam"]:checked').forEach(cb => {
    cb.checked = false;
    const label = cb.parentElement;
    const indicator = label.querySelector('.exam-tick-indicator');
    label.style.border = '2px solid var(--border)';
    label.style.background = 'var(--surface)';
    indicator.style.background = 'white';
    indicator.style.color = '#ccc';
    indicator.style.border = '2px solid var(--border)';
  });
};

function toggleExamCard(label) {
  const modeEl = document.querySelector('input[name="assignMode"]:checked');
  const mode = modeEl ? modeEl.value : 'single';
  const cb = label.querySelector('input[type="checkbox"]');
  
  if (mode === 'single' && !cb.checked) {
    // Uncheck any previously selected exams
    document.querySelectorAll('input[name="autoExam"]:checked').forEach(otherCb => {
      otherCb.checked = false;
      const otherLabel = otherCb.parentElement;
      const otherInd = otherLabel.querySelector('.exam-tick-indicator');
      otherLabel.style.border = '2px solid var(--border)';
      otherLabel.style.background = 'var(--surface)';
      otherInd.style.background = 'white';
      otherInd.style.color = '#ccc';
      otherInd.style.border = '2px solid var(--border)';
    });
  }

  cb.checked = !cb.checked;
  const indicator = label.querySelector('.exam-tick-indicator');
  if (cb.checked) {
    label.style.border = '2px solid #2ecc71';
    label.style.background = '#f0fff5';
    indicator.style.background = '#2ecc71';
    indicator.style.color = 'white';
    indicator.style.border = '2px solid #2ecc71';
  } else {
    label.style.border = '2px solid var(--border)';
    label.style.background = 'var(--surface)';
    indicator.style.background = 'white';
    indicator.style.color = '#ccc';
    indicator.style.border = '2px solid var(--border)';
  }
}

async function populateBulkSelects() {
  const [{ data: dD }, { data: eD }, { data: rD }, { data: bD }] = await Promise.all([
    api('/api/admin/departments'),
    api('/api/admin/exams'),
    api('/api/admin/rooms'),
    api('/api/admin/student-batches')
  ]);

  const deptFilter = document.getElementById('bulkDeptFilter');
  deptFilter.innerHTML = '<option value="All">All Departments</option>' +
    (dD.departments || []).map(d => `<option value="${d.department_name}">${d.department_name}</option>`).join('');

  // 1. Populate Student Batches (Dept + Sem)
  const batchContainer = document.getElementById('studentBatchList');
  if (bD.batches && bD.batches.length) {
    batchContainer.innerHTML = bD.batches.map(b => `
      <label style="display:flex; align-items:center; gap:0.4rem; padding:0.5rem 0.75rem; background:#fff; border:1px solid #bae6fd; border-radius:6px; font-size:0.8rem; cursor:pointer; color:#0369a1; font-weight:600;">
        <input type="checkbox" name="studentBatch" value="${b.department}|${b.semester}" checked />
        <span>${b.department} (Sem ${b.semester})</span>
      </label>
    `).join('');
  } else {
    batchContainer.innerHTML = '<span style="color:var(--text-muted);font-size:0.82rem">No student data found. Upload students first.</span>';
  }

  const examContainer = document.getElementById('examCheckboxList');
  if (eD.exams && eD.exams.length) {
    examContainer.innerHTML = eD.exams.map(e => `
      <label class="exam-tick-card" data-dept="${e.department}" style="
        display:flex; flex-direction:column; align-items:center; justify-content:center;
        gap:0.2rem; padding:0.4rem; min-height:65px; text-align:center;
        background:var(--bg-card); border:1.5px solid var(--border); border-radius:8px;
        cursor:pointer; transition:all 0.15s; font-size:0.7rem; 
        position:relative; user-select:none; overflow:hidden;
      " onclick="toggleExamCard(this)">
        <input type="checkbox" name="autoExam" value="${e.id}" style="display:none" />
        <div class="exam-tick-indicator" style="
          width:18px; height:18px; border-radius:50%; border:1.5px solid var(--border);
          display:flex; align-items:center; justify-content:center; font-size:0.8rem;
          background:white; transition:all 0.15s; color:#ccc;
        ">✓</div>
        <div style="font-weight:700; color:var(--text); line-height:1.1;">${e.subcode}</div>
        <div style="color:var(--text-muted); font-size:0.65rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; width:100%;">${e.subject}</div>
      </label>
    `).join('');
  } else {
    examContainer.innerHTML = '<span style="color:var(--text-muted);font-size:0.82rem">No exams available. Add exams first.</span>';
  }

  document.getElementById('autoRoom').innerHTML =
    '<option value="">— Select Room —</option>' +
    (rD.rooms || []).map(r => `<option value="${r.id}">${r.room_name} — Cap: ${r.capacity}</option>`).join('');
}

// Filter the exam cards by department
window.filterBulkExams = function() {
  const dept = document.getElementById('bulkDeptFilter').value;
  document.querySelectorAll('#examCheckboxList .exam-tick-card').forEach(card => {
    const cardDept = card.getAttribute('data-dept');
    card.style.display = (dept === 'All' || cardDept === dept) ? '' : 'none';
  });
};


async function autoAssign() {
  const examCheckboxes = document.querySelectorAll('input[name="autoExam"]:checked');
  const exams = Array.from(examCheckboxes).map(cb => Number(cb.value));

  const batchCheckboxes = document.querySelectorAll('input[name="studentBatch"]:checked');
  const batches = Array.from(batchCheckboxes).map(cb => {
    const [dept, sem] = cb.value.split('|');
    return { department: dept, semester: Number(sem) };
  });

  const roomId = document.getElementById('autoRoom').value;
  const btn = document.getElementById('autoBtn');
  const result = document.getElementById('autoResult');

  if (exams.length < 1 || !roomId) {
    showAlert('autoAlert', 'Please select at least ONE exam and a Room.'); return;
  }
  if (batches.length < 1) {
    showAlert('autoAlert', 'Please select at least ONE student batch from the data source.'); return;
  }

  btn.disabled = true; btn.innerHTML = '<i class="ph ph-lightning"></i> Assigning…';
  result.innerHTML = '<div class="spinner"></div>';

  const { ok, data } = await api('/api/admin/auto-assign', 'POST',
    { exams, room_id: roomId, batches });

  btn.disabled = false; btn.innerHTML = '<i class="ph ph-lightning"></i> Auto-Assign All Seats';

  if (!ok) {
    result.innerHTML = `<div class="alert alert-error">${data.message}</div>`;
    return;
  }

  result.innerHTML = `
    <div class="alert alert-success" style="margin-top:1rem">
      <strong>${data.message}</strong>
    </div>
    <div class="alert alert-info" style="margin-top:0.5rem">
      Seats Assigned: <strong>${data.assigned}</strong>
      ${data.skipped ? ' · Skipped: <strong>' + data.skipped + '</strong>' : ''}
    </div>
  `;
  loadStats();
}

// ════════════════════════════════════════
//  PRINT / PDF
// ════════════════════════════════════════
function buildPrintHTML() {
  const rightSign = document.getElementById('rightSignOption') ? document.getElementById('rightSignOption').value : 'COE';
  const exportRoom = document.getElementById('exportRoomSelect') ? document.getElementById('exportRoomSelect').value : 'All';
  const rows = document.querySelectorAll('.assign-row');

  // Group rows by hall
  const halls = {};
  rows.forEach(r => {
    const room = r.dataset.room || '';
    if (exportRoom !== 'All' && room !== exportRoom) return;
    if (!halls[room]) halls[room] = [];
    halls[room].push(r);
  });

  if (Object.keys(halls).length === 0) return '<html><body><p>No data</p></body></html>';

  const today = new Date().toLocaleDateString('en-IN', {day:'2-digit',month:'long',year:'numeric'});

  let pages = '';
  Object.keys(halls).sort().forEach((hallName, idx) => {
    const list = halls[hallName];
    const first = list[0] || {};
    const uniqueSubcodes = [...new Set(list.map(r => r.dataset.subcode))].filter(Boolean).join(', ');
    const examDate = first.dataset && first.dataset.date ? first.dataset.date : '';
    const examSession = first.dataset && first.dataset.session && first.dataset.session !== 'undefined' ? first.dataset.session : 'FN';

    // Build two-column table rows
    let colRows = '';
    for (let i = 0; i < list.length; i += 2) {
      const a = list[i];
      const b = list[i + 1];
      colRows += `<tr>
        <td>${a.dataset.seat}</td><td>${a.dataset.reg}</td>
        <td class="divider"></td>
        ${b ? `<td>${b.dataset.seat}</td><td>${b.dataset.reg}</td>` : '<td></td><td></td>'}
      </tr>`;
    }

    const signHTML = rightSign === 'Both'
      ? '<div class="sign-box">Principal</div><div class="sign-box">COE</div><div class="sign-box">HOD</div>'
      : `<div class="sign-box">Principal</div><div class="sign-box">${rightSign}</div>`;

    const examMonthYear = document.getElementById('examMonthYear') ? document.getElementById('examMonthYear').value : 'April/May 2026';

    pages += `
      <div class="page${idx > 0 ? ' break' : ''}">
        <div class="header-band">
          <img src="/images/pec-logo.png" alt="Logo" class="print-logo" />
          <div class="header-content">
            <h1>Priyadarshini Engineering College</h1>
            <p>Anna University Exams - ${examMonthYear}</p>
          </div>
        </div>
        
        <div class="meta-section">
          <div class="meta-col-left">
            <div><strong>Hall No:</strong> ${hallName}</div>
            <div><strong>Sub Code:</strong> ${uniqueSubcodes}</div>
          </div>
          <div class="meta-col-right">
            <div><strong>Date:</strong> ${examDate}</div>
            <div><strong>Session:</strong> ${examSession}</div>
          </div>
        </div>

        <h2 class="section-title">Seating Arrangement</h2>

        <table class="assignment-table">
          <thead>
            <tr>
              <th width="10%">Seat</th>
              <th width="39%">Register Number</th>
              <th width="1%" class="divider-col"></th>
              <th width="10%">Seat</th>
              <th width="39%">Register Number</th>
            </tr>
          </thead>
          <tbody>${colRows}</tbody>
        </table>

        <div class="signature-footer">
          ${rightSign === 'Both' 
            ? '<div class="sign-block">Principal</div><div class="sign-block">COE</div><div class="sign-block">HOD</div>'
            : `<div class="sign-block">Principal</div><div class="sign-block">${rightSign}</div>`
          }
        </div>
      </div>
    `;
  });

  return `<!DOCTYPE html>
<html>
<head>
  <title>Seat Assignment List — PEC Exam Portal</title>
  <style>
    @page { margin: 0; size: A4 portrait; }
    body { font-family: 'Helvetica', 'Arial', sans-serif; color: #1a1a2e; margin: 0; padding: 0; line-height: 1.4; }
    .page { min-height: 297mm; display: flex; flex-direction: column; position: relative; padding: 7mm 8mm; box-sizing: border-box; }
    .break { page-break-before: always; }
    
    /* Header Styles */
    .header-band { background: white; color: #1a1a2e; padding: 8px 0; display: flex; align-items: center; border-bottom: 2.5px solid #000; margin-bottom: 12px; }
    .print-logo { width: 75px; height: 75px; }
    .header-content { flex: 1; text-align: center; }
    .header-content h1 { margin: 0; font-size: 1.55rem; font-weight: 900; letter-spacing: 0.8px; text-transform: uppercase; word-spacing: 2px; }
    .header-content p { margin: 2px 0 0; font-size: 0.9rem; }

    /* Meta Styles (2x2 Grid) */
    .meta-section { display: flex; justify-content: space-between; font-size: 0.95rem; margin-bottom: 15px; }
    .meta-col-left div, .meta-col-right div { margin-bottom: 4px; }
    .meta-col-right { text-align: right; }
    
    .section-title { text-align: center; font-size: 1.2rem; margin: 10px 0 20px; font-weight: 700; text-transform: uppercase; }

    /* Table Styles */
    .assignment-table { width: 100%; border-collapse: collapse; border: 1.5px solid #000; }
    .assignment-table th { background: #1a1a2e; color: white; padding: 10px; font-size: 0.96rem; border: 1px solid #1a1a2e; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .assignment-table td { padding: 9px 12px; border: 1px solid #ccc; font-size: 1.15rem; text-align: center; }
    .assignment-table tr:nth-child(even) { background: #f8f9fa; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .divider-col { background: #000 !important; width: 2px; padding: 0 !important; border: none !important; }

    /* Signature Styles */
    .signature-footer { margin-top: auto; padding: 30px 20px 10px; display: flex; justify-content: space-between; }
    .sign-block { width: 150px; text-align: center; border-top: 1px dashed #999; padding-top: 8px; font-weight: bold; font-size: 0.9rem; margin-top: 50px; }
    
    strong { font-weight: 700; color: #1a1a2e; }
  </style>
</head>
<body>${pages}</body>
</html>`;
}

function printAssignments() {
  const html = buildPrintHTML();
  if (!html || html.includes('No data')) { alert('No assignments to print. Please check the selected room filter.'); return; }
  const win = window.open('', '_blank');
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 500);
}

function exportPDF() {
  const newWindow = window.open('', '_blank');
  if (newWindow) {
    newWindow.document.write('<div style="font-family:sans-serif;padding:2rem;text-align:center;">Generating PDF, please wait...</div>');
  }

  function doExport() {
    const rightSign = document.getElementById('rightSignOption') ? document.getElementById('rightSignOption').value : 'COE';
    const exportRoom = document.getElementById('exportRoomSelect') ? document.getElementById('exportRoomSelect').value : 'All';
    const examMonthYear = document.getElementById('examMonthYear') ? document.getElementById('examMonthYear').value : 'April/May 2026';
    const { jsPDF } = window.jspdf;

    const today = new Date().toLocaleDateString('en-IN', {day:'2-digit', month:'long', year:'numeric'});

    // Group rows by hall from data attributes
    const rows = document.querySelectorAll('.assign-row');
    const halls = {};
    rows.forEach(r => {
      const room = r.dataset.room || '';
      if (exportRoom !== 'All' && room !== exportRoom) return;
      if (!halls[room]) halls[room] = [];
      halls[room].push({
        seat    : r.dataset.seat    || '',
        reg     : r.dataset.reg     || '',
        subcode : r.dataset.subcode || '',
        date    : r.dataset.date    || '',
        session : r.dataset.session || '',
        subject : r.dataset.subject || '',
        room    : room
      });
    });

    const hallNames = Object.keys(halls).sort();
    if (hallNames.length === 0) {
      if (newWindow) newWindow.close();
      alert('No assignments found for selected room.');
      return;
    }

    const img = new Image();
    img.src = '/images/pec-logo.png';
    img.onload = () => {
      // Portrait A4
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      // A4 portrait: 210 x 297 mm
      const PW = 210; const PH = 297;
      const ML = 7; const MR = 7; // Reduced margins
      const CONTENT_W = PW - ML - MR; 

      hallNames.forEach((hallName, hIdx) => {
        if (hIdx > 0) doc.addPage();

        const list = halls[hallName];
        const first = list[0] || {};
        const uniqueSubcodes = [...new Set(list.map(r => r.subcode))].filter(Boolean).join(', ');
        const examDate = first.date || '';
        const examSession = first.session && first.session !== 'undefined' ? first.session : 'FN';

        // ── HEADER BAND (White Theme) ──
        doc.addImage(img, 'PNG', ML, 2, 22, 22);
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13.5);
        doc.setCharSpace(0.1); 
        doc.text('PRIYADARSHINI ENGINEERING COLLEGE', PW / 2, 11, { align: 'center' });
        doc.setCharSpace(0); // Reset
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text('Anna University Exams - ' + examMonthYear, PW / 2, 16, { align: 'center' });
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.5);
        doc.line(ML, 23, PW - MR, 23);
        
        // ── META BAR ──
        let y = 26;
        doc.setTextColor(20, 20, 60);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(`Hall No: ${hallName}`, ML + 3, y + 5.5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.text(`Sub Code: ${uniqueSubcodes}`, ML + 3, y + 11);

        // ── TITLE (Center between metadata columns) ──
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(0, 0, 0);
        doc.text('Seating Arrangement', PW / 2, y + 8.5, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(`Date: ${examDate}`, PW - MR - 3, y + 5.5, { align: 'right' });
        doc.text(`Session: ${examSession}`, PW - MR - 3, y + 11, { align: 'right' });

        // ── TWO-COLUMN TABLE ──
        y += 16;
        // Column layout: [Seat | Reg] | [Seat | Reg]
        const SEAT_W = 20;
        const REG_W  = 75;
        const DIV_W  = 0;
        const HALF_W = SEAT_W + REG_W; // 95
        const HEAD_H = 8;

        // Determine how many rows fit on this page, and stretch them
        const SIGN_SPACE = 35; // Space reserved for signatures
        const BOTTOM     = PH - 14; // bottom margin
        const availH     = BOTTOM - y - SIGN_SPACE;
        const entries    = list; // We print actual entries
        const rowCount   = Math.max(1, Math.ceil(entries.length / 2));
        // Calculate stretch height, fitting the full available height, capped at 18mm so very small lists aren't gigantic
        const ROW_H      = Math.min(18, Math.max(8, (availH - HEAD_H) / rowCount));

        // Draw header
        const drawTwoColHeader = (yh) => {
          doc.setFillColor(26, 26, 46);
          doc.rect(ML, yh, CONTENT_W, HEAD_H, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.text('Seat No', ML + 3, yh + 5.5);
          doc.text('Register Number', ML + SEAT_W + 2, yh + 5.5);
          doc.text('Seat No', ML + HALF_W + DIV_W + 3, yh + 5.5);
          doc.text('Register Number', ML + HALF_W + DIV_W + SEAT_W + 2, yh + 5.5);
          
          doc.setDrawColor(255, 255, 255);
          doc.line(ML + SEAT_W, yh, ML + SEAT_W, yh + HEAD_H);
          doc.line(ML + HALF_W, yh, ML + HALF_W, yh + HEAD_H);
          doc.line(ML + HALF_W + SEAT_W, yh, ML + HALF_W + SEAT_W, yh + HEAD_H);
        };

        drawTwoColHeader(y);
        y += HEAD_H;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);

        // Fill only actual list entries
        for (let i = 0; i < entries.length; i += 2) {
          const left  = entries[i];
          const right = entries[i + 1];
          const isEven = (i / 2) % 2 === 0;

          // Full row bg
          if (isEven) {
            doc.setFillColor(245, 247, 255);
            doc.rect(ML, y, CONTENT_W, ROW_H, 'F');
          }
          
          doc.setDrawColor(200, 200, 200);
          doc.setLineWidth(0.15);
          doc.rect(ML, y, CONTENT_W, ROW_H, 'S');

          // Left col divider
          doc.line(ML + SEAT_W, y, ML + SEAT_W, y + ROW_H);
          // Middle divider
          doc.setDrawColor(0, 0, 0); // Thicker line for absolute middle
          doc.line(ML + HALF_W, y, ML + HALF_W, y + ROW_H);
          // Right col divider
          doc.setDrawColor(200, 200, 200);
          doc.line(ML + HALF_W + SEAT_W, y, ML + HALF_W + SEAT_W, y + ROW_H);

          // Left data
          if (left) {
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'bold');
            doc.text(left.seat, ML + 3, y + (ROW_H / 2) + 1.5);
            doc.setFont('helvetica', 'normal');
            doc.text(left.reg, ML + SEAT_W + 3, y + (ROW_H / 2) + 1.5);
          }

          // Right data
          if (right) {
            doc.setTextColor(0, 0, 0);
            doc.setFont('helvetica', 'bold');
            doc.text(right.seat, ML + HALF_W + 3, y + (ROW_H / 2) + 1.5);
            doc.setFont('helvetica', 'normal');
            doc.text(right.reg, ML + HALF_W + SEAT_W + 3, y + (ROW_H / 2) + 1.5);
          }

          y += ROW_H;
        }

        // ── SIGNATURES ──
        // Push the signatures further down exactly near the footer
        const signY = BOTTOM - 12;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.setLineDash([1, 1], 0);

        if (rightSign === 'Both') {
          const positions = [ML + 10, (PW/2)-20, PW - MR - 50];
          const labels = ['Principal', 'COE', 'HOD'];
          positions.forEach((px, pi) => {
            doc.line(px, signY, px + 40, signY);
            doc.text(labels[pi], px + 20, signY + 5, { align: 'center' });
          });
        } else {
          doc.line(ML + 10, signY, ML + 55, signY);
          doc.text('Principal', ML + 32, signY + 5, { align: 'center' });
          // Move COE (rightSign) to the far right
          doc.line(PW - MR - 55, signY, PW - MR - 10, signY);
          doc.text(rightSign, PW - MR - 32, signY + 5, { align: 'center' });
        }
        doc.setLineDash([], 0);

        // ── FOOTER ──
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        // Cleaned up confidentials
      });

      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      if (newWindow) {
        newWindow.location.href = blobUrl;
      } else {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = 'Seat_Assignments_PEC.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    };
  }

  if (window.jspdf) {
    doExport();
  } else {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.onload = doExport;
    document.head.appendChild(script);
  }
}

// ════════════════════════════════════════
//  ATTENDANCE SHEETS
// ════════════════════════════════════════
function exportAttendanceSheets() {
  const newWindow = window.open('', '_blank');
  if (newWindow) {
    newWindow.document.write('<div style="font-family:sans-serif;padding:2rem;text-align:center;">Generating PDF, please wait...</div>');
  }

  function doExport() {
    const { jsPDF } = window.jspdf;
    
    const exportRoom = document.getElementById('exportRoomSelect') ? document.getElementById('exportRoomSelect').value : 'All';
    const examMonthYear = document.getElementById('examMonthYear') ? document.getElementById('examMonthYear').value : 'April/May 2026';
    // Extract records from table
    const rows = document.querySelectorAll('.assign-row');
    const records = [];
    rows.forEach(r => {
      const room = r.dataset.room || '';
      if (exportRoom !== 'All' && room !== exportRoom) return;
      records.push({
        reg: r.dataset.reg || '',
        sub: (r.dataset.subcode + ' - ' + r.dataset.subject) || '',
        subcode: r.dataset.subcode || '',
        date: r.dataset.date || '',
        session: r.dataset.session || '',
        room: room,
        seat: r.dataset.seat || ''
      });
    });

    if (records.length === 0) {
      if (newWindow) newWindow.close();
      alert("No assignments available to generate attendance sheets.");
      return;
    }

    // Group by Room AND Subject
    const groups = {};
    records.forEach(r => {
      const key = `${r.room}___${r.sub}`; 
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });
    
    const groupKeys = Object.keys(groups).sort();

    const img = new Image();
    img.src = '/images/pec-logo.png';
    img.onload = () => {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const today = new Date().toLocaleDateString('en-IN', {day:'2-digit', month:'long', year:'numeric'});

      groupKeys.forEach((groupKey, idx) => {
        if (idx > 0) doc.addPage();
        
        const groupData = groups[groupKey];
        const roomName = groupData[0].room;
        const subjectName = groupData[0].sub;

        // Header
        doc.setFillColor(26, 26, 46);
        doc.rect(0, 0, 210, 26, 'F');
        doc.addImage(img, 'PNG', 15, 3, 20, 20);
        
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13.5);
        doc.text('Priyadarshini Engineering College', 105, 10, { align: 'center' });
        
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text('Anna University Exams - ' + examMonthYear, 105, 16, { align: 'center' });

        // Title
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text('Attendance Sheet', 105, 36, { align: 'center' });

        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text(`Room: ${roomName}  |  Subject: ${subjectName}`, 12, 45);
        doc.setFont('helvetica', 'normal');
        
        // Retrieve date from first available record
        const examDate = groupData[0] && groupData[0].date && groupData[0].date !== '-' ? groupData[0].date : '________________';
        const sessionStr = groupData[0] && groupData[0].session && groupData[0].session !== 'undefined' ? groupData[0].session : 'FN';
        doc.text(`Date: ${examDate}    Session: ${sessionStr}`, 135, 45);

        // Table setup
        const attendanceFormat = document.getElementById('attendanceFormat') ? document.getElementById('attendanceFormat').value : 'Filled';
        
        let headers, colWidths;
        if (attendanceFormat === 'Blank') {
          headers = ['Seat No', 'Reg No', 'Subject Code', 'Paper Code', 'Student Sign', 'Present/Absent', 'Invig. Sign'];
          colWidths = [15, 25, 27, 27, 34, 28, 30]; // Total 186
        } else {
          headers = ['Seat No', 'Reg No', 'Subject Code', 'Student Sign', 'Present/Absent', 'Invig. Sign'];
          colWidths = [18, 28, 49, 33, 28, 30]; // Total 186
        }
        let yPos = 52;
        
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.2);

        // Table Header
        doc.setFillColor(240, 242, 255);
        doc.rect(12, yPos, 186, 10, 'FD'); // Fill and Draw border
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        
        let hx = 12;
        headers.forEach((h, i) => {
          doc.text(h, hx + 3, yPos + 6);
          if (i > 0) doc.line(hx, yPos, hx, yPos + 10);
          hx += colWidths[i];
        });

        // Rows stretching calculation
        const availH = 280 - yPos - 10; // Bottom boundary ~280
        const rowCount = groupData.length;
        const ROW_H = Math.min(22, Math.max(10, availH / rowCount));

        yPos += 10;
        doc.setFont('helvetica', 'normal');
        
        groupData.forEach((r, rIdx) => {
          const rowHeight = ROW_H;
          
          if (yPos + rowHeight > 275) {
            doc.addPage();
            yPos = 20;
            // Re-draw header on new page
            doc.setFillColor(240, 242, 255);
            doc.rect(12, yPos, 186, 10, 'FD');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(0, 0, 0);
            let hx = 12;
            headers.forEach((h, i) => {
              doc.text(h, hx + 3, yPos + 6);
              if (i > 0) doc.line(hx, yPos, hx, yPos + 10);
              hx += colWidths[i];
            });
            doc.setFont('helvetica', 'normal');
            yPos += 10;
          }
          
          doc.rect(12, yPos, 186, rowHeight, 'S'); // Draw row box
          
          let cx = 12;
          
          // Seat No
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 0, 0);
          doc.text(r.seat, cx + 3, yPos + (rowHeight / 2) + 1);
          cx += colWidths[0];
          doc.line(cx, yPos, cx, yPos + rowHeight);
          
          // Reg No
          doc.setTextColor(0, 0, 0);
          doc.text(r.reg, cx + 3, yPos + (rowHeight / 2) + 1);
          cx += colWidths[1];
          doc.line(cx, yPos, cx, yPos + rowHeight);
          
          // Subject / Blank Codes
          if (attendanceFormat === 'Blank') {
            // Subject Code
            cx += colWidths[2];
            doc.line(cx, yPos, cx, yPos + rowHeight);
            
            // Paper Code
            cx += colWidths[3];
            doc.line(cx, yPos, cx, yPos + rowHeight);
          } else {
            // Subject Code Only
            doc.setFont('helvetica', 'normal');
            // Give it black text for subject code to match RegNo
            doc.setTextColor(0, 0, 0); 
            const subText = doc.splitTextToSize(r.subcode || r.sub, colWidths[2] - 4);
            doc.text(subText[0] || '', cx + 3, yPos + (rowHeight / 2) + 1); 
            cx += colWidths[2];
            doc.line(cx, yPos, cx, yPos + rowHeight);
          }
          
          // Student Sign
          cx += (attendanceFormat === 'Blank' ? colWidths[4] : colWidths[3]);
          doc.line(cx, yPos, cx, yPos + rowHeight);
          
          // Present/Absent Checkboxes
          const cy = yPos + (rowHeight / 2) - 1.5; // center vertical
          doc.setDrawColor(0, 0, 0);
          doc.setTextColor(0, 0, 0);
          doc.rect(cx + 4, cy, 3, 3);
          doc.setFontSize(8);
          doc.text('P', cx + 8, cy + 3);
          doc.rect(cx + 14, cy, 3, 3);
          doc.text('A', cx + 18, cy + 3);
          doc.setFontSize(9); // restore
          cx += (attendanceFormat === 'Blank' ? colWidths[5] : colWidths[4]);
          doc.line(cx, yPos, cx, yPos + rowHeight);

          // Invigilator Sign is the last block
          
          yPos += rowHeight;
        });
        
        // Footer per page
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        // Footer removed for clean layout
      });

      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      if (newWindow) {
        newWindow.location.href = blobUrl;
      } else {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = 'Room_Attendance_Sheets.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    };
  }

  if (window.jspdf) {
    doExport();
  } else {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.onload = doExport;
    document.head.appendChild(script);
  }
}

// ════════════════════════════════════════════
//  NOTICES
// ════════════════════════════════════════════
const PRIORITY_BADGE = {
  normal:    { icon: '<i class="ph-fill ph-circle" style="color: #22c55e"></i>', color: '#22c55e' },
  important: { icon: '<i class="ph-fill ph-circle" style="color: #eab308"></i>', color: '#f59e0b' },
  urgent:    { icon: '<i class="ph-fill ph-circle" style="color: #ef4444"></i>', color: '#ef4444' }
};

async function loadNotices() {
  const tbody = document.getElementById('noticesBody');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem"><div class="spinner" style="margin:0 auto"></div></td></tr>';
  const { ok, data } = await api('/api/student/notices');
  if (!ok || !data.notices.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No notices posted yet.</td></tr>';
    return;
  }
  tbody.innerHTML = data.notices.map(n => {
    const p = PRIORITY_BADGE[n.priority] || PRIORITY_BADGE.normal;
    const date = new Date(n.created_at).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
    const safeTitle = n.title.replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
    const safeMsg   = n.message.replace(/\\/g,'\\\\').replace(/`/g,'\\`');
    return `<tr>
      <td><span style="font-weight:700;color:${p.color}">${p.icon} ${n.priority.charAt(0).toUpperCase()+n.priority.slice(1)}</span></td>
      <td><strong>${n.title}</strong></td>
      <td style="font-size:0.85rem;max-width:260px;white-space:pre-wrap">${n.message}</td>
      <td style="font-size:0.82rem;color:var(--text-muted)">${date}</td>
      <td style="display:flex;gap:0.4rem;flex-wrap:wrap;">
        <button class="btn-edit-sm" onclick="openEditNotice(${n.id},'${safeTitle}',\`${safeMsg}\`,'${n.priority}')" style="font-size:0.78rem"><i class="ph ph-pencil"></i> Edit</button>
        <button class="btn" onclick="deleteNotice(${n.id})" style="padding:0.25rem 0.6rem;background:var(--danger);color:white;border:none;border-radius:5px;font-size:0.78rem">Delete</button>
      </td>
    </tr>`;
  }).join('');
}

async function postNotice() {
  const title    = document.getElementById('noticeTitle').value.trim();
  const message  = document.getElementById('noticeMessage').value.trim();
  const priority = document.getElementById('noticePriority').value;
  const btn      = document.getElementById('noticeBtn');
  if (!title || !message) { showAlert('noticeAlert', 'Title and message are required.'); return; }
  btn.disabled = true; btn.innerHTML = '<i class="ph ph-paper-plane-tilt"></i> Posting…';
  const { ok, data } = await api('/api/admin/notices', 'POST', { title, message, priority });
  btn.disabled = false; btn.innerHTML = '<i class="ph ph-paper-plane-tilt"></i> Post Notice';
  if (!ok) { showAlert('noticeAlert', data.message); return; }
  showAlert('noticeAlert', '<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Notice posted successfully!', 'success');
  document.getElementById('noticeTitle').value = '';
  document.getElementById('noticeMessage').value = '';
  document.getElementById('noticePriority').value = 'normal';
  loadNotices();
}

async function deleteNotice(id) {
  if (!confirm('Delete this notice?')) return;
  const { ok, data } = await api(`/api/admin/notices/${id}`, 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadNotices();
}

function openEditNotice(id, title, message, priority) {
  showEditModal('Edit Notice', `
    <div class="form-group">
      <label>Title</label>
      <input id="en_title" class="form-control" value="${title.replace(/"/g,'&quot;')}" />
    </div>
    <div class="form-group">
      <label>Message</label>
      <textarea id="en_msg" class="form-control" rows="4" style="resize:vertical">${message}</textarea>
    </div>
    <div class="form-group">
      <label>Priority</label>
      <select id="en_priority" class="form-control">
        <option value="normal" ${priority==='normal'?'selected':''}>Normal</option>
        <option value="important" ${priority==='important'?'selected':''}>Important</option>
        <option value="urgent" ${priority==='urgent'?'selected':''}>Urgent</option>
      </select>
    </div>
  `, async () => {
    const body = {
      title: document.getElementById('en_title').value.trim(),
      message: document.getElementById('en_msg').value.trim(),
      priority: document.getElementById('en_priority').value
    };
    const { ok, data } = await api(`/api/admin/notices/${id}`, 'PUT', body);
    if (!ok) { showEditAlert(data.message); return false; }
    loadNotices();
    return true;
  });
}

// ════════════════════════════════════════════
//  AUTO GENERATE TIMETABLE
// ════════════════════════════════════════════
function showAutoTimetableModal() {
  document.getElementById('autoTimetableModal').style.display = 'flex';
  document.getElementById('autoTimetableAlert').innerHTML = '';
  // set default start date to today
  document.getElementById('autoStartDate').valueAsDate = new Date();
}

async function doAutoGenerateTimetable() {
  const department = document.getElementById('autoDept').value;
  const semester = parseInt(document.getElementById('autoSem').value, 10);
  const start_date = document.getElementById('autoStartDate').value;
  const btn = document.getElementById('autoTimetableBtn');

  if (!department || !semester || !start_date) {
    showAlert('autoTimetableAlert', 'Please fill all fields');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Generating...';

  const { ok, data } = await api('/api/admin/auto-timetable', 'POST', { department, semester, start_date });
  
  if (!ok) {
    showAlert('autoTimetableAlert', data.message);
    btn.disabled = false;
    btn.textContent = 'Generate Schedule';
    return;
  }

  showAlert('autoTimetableAlert', '<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> ' + data.message, 'success');
  
  setTimeout(() => {
    document.getElementById('autoTimetableModal').style.display = 'none';
    btn.disabled = false;
    btn.textContent = 'Generate Schedule';
    loadExams(); // reload the table
  }, 1500);
}

// ════════════════════════════════════════════
//  STUDENT QUERIES
// ════════════════════════════════════════════
async function loadQueries() {
  const tbody = document.getElementById('queriesBody');
  const { ok, data } = await api('/api/admin/queries');
  if (!ok) { tbody.innerHTML = '<tr><td colspan="9">Failed to load.</td></tr>'; return; }

  if (!data.queries || !data.queries.length) {
    tbody.innerHTML = `<tr><td colspan="9">
      <div class="empty-state"><div class="icon"><i class="ph ph-chat-teardrop-text"></i></div><p>No student queries yet.</p></div>
    </td></tr>`;
    return;
  }

  const statusBadge = (s) => {
    const colors = { pending: '#f59e0b', reviewed: '#3b82f6', resolved: '#22c55e' };
    const labels = { pending: '⏳ Pending', reviewed: '👁️ Reviewed', resolved: '<i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Resolved' };
    return `<span style="display:inline-block;padding:0.25rem 0.6rem;border-radius:20px;font-size:0.75rem;font-weight:600;color:white;background:${colors[s] || '#94a3b8'}">${labels[s] || s}</span>`;
  };

  tbody.innerHTML = data.queries.map((q, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${q.name}</strong></td>
      <td>${q.department}</td>
      <td><a href="mailto:${q.email}" style="color:var(--accent)">${q.email}</a></td>
      <td>${q.phone}</td>
      <td style="max-width:200px;white-space:pre-wrap;font-size:0.83rem">${q.query_text}</td>
      <td>${statusBadge(q.status)}</td>
      <td style="font-size:0.8rem;color:var(--text-muted)">${new Date(q.created_at).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</td>
      <td>
        <div style="display:flex;gap:0.35rem;flex-wrap:wrap">
          ${q.status !== 'reviewed' ? `<button class="btn" style="font-size:0.72rem;padding:0.25rem 0.5rem;background:#3b82f6;color:white;border:none;border-radius:4px" onclick="updateQueryStatus(${q.id},'reviewed')">👁️ Review</button>` : ''}
          ${q.status !== 'resolved' ? `<button class="btn" style="font-size:0.72rem;padding:0.25rem 0.5rem;background:#22c55e;color:white;border:none;border-radius:4px" onclick="updateQueryStatus(${q.id},'resolved')"><i class="ph-fill ph-check-circle" style="color: #22c55e"></i> Resolve</button>` : ''}
          <button class="btn-danger-sm" style="font-size:0.72rem;padding:0.25rem 0.5rem" onclick="deleteQuery(${q.id})"><i class="ph ph-trash"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

async function updateQueryStatus(id, status) {
  const { ok, data } = await api(`/api/admin/queries/${id}`, 'PATCH', { status });
  if (!ok) { alert(data.message); return; }
  loadQueries();
}

async function deleteQuery(id) {
  if (!confirm('Delete this student query?')) return;
  const { ok, data } = await api(`/api/admin/queries/${id}`, 'DELETE');
  if (!ok) { alert(data.message); return; }
  loadQueries();
}

// ── Init ──

// ════════════════════════════════════════════
//  SHARED EDIT MODAL
// ════════════════════════════════════════════
function showEditModal(title, bodyHTML, onSave) {
  // Create or reuse the modal
  let modal = document.getElementById('sharedEditModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'sharedEditModal';
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.5);align-items:center;justify-content:center;padding:1rem;';
    modal.innerHTML = `
      <div id="sharedEditBox" style="background:#fff;border-radius:14px;padding:2rem;max-width:600px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,0.25);max-height:90vh;overflow-y:auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;">
          <h3 id="sharedEditTitle" style="margin:0;font-size:1.1rem;color:#1e293b;"></h3>
          <button onclick="closeEditModal()" style="background:none;border:none;font-size:1.4rem;cursor:pointer;color:#64748b;line-height:1;">&#x2715;</button>
        </div>
        <div id="sharedEditAlert" style="margin-bottom:0.75rem;"></div>
        <div id="sharedEditBody"></div>
        <div style="display:flex;justify-content:flex-end;gap:0.75rem;margin-top:1.5rem;">
          <button onclick="closeEditModal()" class="btn" style="background:#f1f5f9;color:#475569;border:1px solid #e2e8f0;">Cancel</button>
          <button id="sharedEditSaveBtn" class="btn btn-primary" style="gap:0.4rem;"><i class="ph ph-floppy-disk"></i> Save Changes</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }
  document.getElementById('sharedEditTitle').textContent = title;
  document.getElementById('sharedEditBody').innerHTML = bodyHTML;
  document.getElementById('sharedEditAlert').innerHTML = '';
  modal.style.display = 'flex';

  const saveBtn = document.getElementById('sharedEditSaveBtn');
  // Remove old listener
  const newBtn = saveBtn.cloneNode(true);
  saveBtn.parentNode.replaceChild(newBtn, saveBtn);
  newBtn.addEventListener('click', async () => {
    newBtn.disabled = true;
    newBtn.innerHTML = '<i class="ph ph-spinner"></i> Saving…';
    const success = await onSave();
    newBtn.disabled = false;
    newBtn.innerHTML = '<i class="ph ph-floppy-disk"></i> Save Changes';
    if (success) closeEditModal();
  });
}

function closeEditModal() {
  const m = document.getElementById('sharedEditModal');
  if (m) m.style.display = 'none';
}

function showEditAlert(msg) {
  const el = document.getElementById('sharedEditAlert');
  if (el) el.innerHTML = `<div class="alert alert-error" style="margin-bottom:0.5rem">${msg}</div>`;
}

(async function init() {
  await checkSession();
  loadStats();
  loadDashAssignments();
})();
