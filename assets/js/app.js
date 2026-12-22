const STORE_KEY = 'communityReportSystem';

const seed = {
    currentUser: null,
    users: [
        { id: 1, fullname: 'ผู้ดูแลระบบ', username: 'admin', password: 'admin123', phone: '0800000000', role: 'admin' },
        { id: 2, fullname: 'สมชาย ใจดี', username: 'somchai', password: '123456', phone: '0812345678', role: 'user' }
    ],
    categories: [
        { id: 1, name: 'ถนน', icon: 'bi-signpost-2' },
        { id: 2, name: 'ไฟฟ้า', icon: 'bi-lightning-charge' },
        { id: 3, name: 'ขยะ', icon: 'bi-trash3' },
        { id: 4, name: 'น้ำ', icon: 'bi-droplet' },
        { id: 5, name: 'สาธารณูปโภค', icon: 'bi-tools' },
        { id: 6, name: 'อื่น ๆ', icon: 'bi-three-dots' }
    ],
    reports: [
        { id: 101, userId: 2, categoryId: 1, title: 'ถนนเป็นหลุมบริเวณหน้าปากซอย', description: 'หลุมลึกประมาณ 20 เซนติเมตร อาจเกิดอันตรายแก่รถจักรยานยนต์', location: 'ซอยประชาสรรค์ 12', image: '', status: 'รอรับเรื่อง', createdAt: '2026-12-20T09:30:00' },
        { id: 102, userId: 2, categoryId: 3, title: 'ถังขยะเต็มไม่ได้รับการเก็บ', description: 'ถังขยะหน้าโรงเรียนมีขยะล้นและมีกลิ่นไม่พึงประสงค์', location: 'หน้ารร.บ้านชุมชน', image: '', status: 'กำลังดำเนินการ', createdAt: '2026-12-19T14:10:00' },
        { id: 103, userId: 2, categoryId: 2, title: 'ไฟส่องสว่างดับติดต่อกัน', description: 'เสาไฟฟ้าสาธารณะดับตั้งแต่คืนที่ผ่านมา', location: 'ถนนสายหลัก หมู่ 3', image: '', status: 'แก้ไขเรียบร้อย', createdAt: '2026-12-18T20:45:00' }
    ]
};

function loadState() {
    try {
        const stored = JSON.parse(localStorage.getItem(STORE_KEY));
        const next = stored ? stored : structuredClone(seed);

        const defaultAdmin = seed.users.find(user => user.username === 'admin');
        const adminIndex = next.users.findIndex(user => user.username === 'admin');
        if (adminIndex === -1) {
            next.users.push({ ...defaultAdmin });
        } else {
            next.users[adminIndex].role = 'admin';
            next.users[adminIndex].password = 'admin123';
        }

        return next;
    } catch {
        return structuredClone(seed);
    }
}
function saveState() {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
}
function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[c]));
}
function phoneInput(value = '') {
    return `<input type="tel" class="form-control" name="phone" value="${esc(value)}" inputmode="numeric" autocomplete="tel-national" maxlength="10" pattern="0[0-9]{9}" title="กรอกเบอร์โทรศัพท์ 10 หลัก โดยขึ้นต้นด้วย 0" required>`;
}
function reportBelongsToCurrentUser(report) {
    return report.username
        ? report.username === state.currentUser.username
        : report.userId === state.currentUser.id;
}
function formatDate(value) {
    return new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

let state = loadState();
saveState();
const app = document.getElementById('app');
document.addEventListener('input', event => {
    if (!(event.target instanceof HTMLInputElement) || event.target.name !== 'phone') return;
    event.target.value = event.target.value.replace(/[^0-9]/g, '').slice(0, 10);
});

function toast(message, title = 'แจ้งเตือน') {
    document.getElementById('toastTitle').textContent = title;
    document.getElementById('toastMessage').textContent = message;
    bootstrap.Toast.getOrCreateInstance(document.getElementById('appToast')).show();
}

function statusBadge(status) {
    const map = {
        'รอรับเรื่อง': ['warning', 'hourglass-split'],
        'กำลังดำเนินการ': ['info', 'gear'],
        'แก้ไขเรียบร้อย': ['success', 'check-circle'],
        'ไม่สามารถดำเนินการได้': ['secondary', 'x-circle']
    };
    const [color, icon] = map[status] || ['secondary', 'circle'];
    return `<span class="badge bg-${color}-subtle text-${color} status-badge"><i class="bi bi-${icon} me-1"></i>${esc(status)}</span>`;
}

function topbar() {
    const user = state.currentUser;
    return `
    <header class="topbar d-flex align-items-center px-3 px-lg-4">
        <button class="btn btn-light d-lg-none me-2" id="menuButton"><i class="bi bi-list fs-4"></i></button>
        <a class="navbar-brand d-flex align-items-center text-decoration-none" href="#home" data-route="home">
            <span class="brand-mark"><i class="bi bi-megaphone-fill"></i></span>
            <span class="ms-2 fw-bold text-dark d-none d-sm-inline">ระบบแจ้งปัญหาชุมชน</span>
        </a>
        ${user ? `
        <div class="ms-auto d-flex align-items-center gap-2">
            <span class="text-secondary d-none d-md-inline"><i class="bi bi-person-circle me-1"></i>${esc(user.fullname)}</span>
            <button class="btn btn-outline-primary btn-sm" onclick="logout()"><i class="bi bi-box-arrow-right me-1"></i>ออกจากระบบ</button>
        </div>` : `
        <div class="ms-auto">
            <button class="btn btn-outline-primary me-1" onclick="openAuth('login')">เข้าสู่ระบบ</button>
            <button class="btn btn-primary d-none d-sm-inline" onclick="openAuth('register')">สมัครสมาชิก</button>
        </div>`}
    </header>`;
}

function sidebar() {
    if (!state.currentUser) return '';
    const admin = state.currentUser.role === 'admin';
    const route = location.hash.slice(1) || 'home';
    const link = (id, icon, label) => `<a class="nav-link ${route === id ? 'active' : ''}" href="#${id}" data-route="${id}"><i class="bi ${icon}"></i><span>${label}</span></a>`;
    return `
    <div class="mobile-backdrop" id="mobileBackdrop"></div>
    <aside class="sidebar" id="sidebar">
        <div class="sidebar-label">${admin ? 'เมนูผู้ดูแลระบบ' : 'เมนูสมาชิก'}</div>
        <nav class="nav flex-column">
            ${admin ? link('admin-dashboard','bi-grid-1x2-fill','ภาพรวม') + link('admin-reports','bi-file-earmark-text-fill','จัดการเรื่องแจ้งปัญหา') + link('admin-categories','bi-tags-fill','ประเภทปัญหา') + link('admin-users','bi-people-fill','จัดการสมาชิก') + link('admin-summary','bi-bar-chart-fill','สรุปรายงาน') :
            link('dashboard','bi-grid-1x2-fill','ภาพรวม') + link('report','bi-plus-circle-fill','แจ้งปัญหา') + link('my-reports','bi-list-check','รายการของฉัน') + link('profile','bi-person-fill','ข้อมูลส่วนตัว')}
        </nav>
    </aside>`;
}

function layout(content) {
    app.innerHTML = topbar() + sidebar() + content;
    const menu = document.getElementById('menuButton');
    const sidebarEl = document.getElementById('sidebar');
    const backdrop = document.getElementById('mobileBackdrop');
    if (menu) menu.onclick = () => { sidebarEl?.classList.add('open'); backdrop?.classList.add('show'); };
    if (backdrop) backdrop.onclick = () => { sidebarEl?.classList.remove('open'); backdrop.classList.remove('show'); };
}

function homePage() {
    return `
    <main class="hero d-flex align-items-center">
        <div class="container py-5">
            <div class="row align-items-center g-5">
                <div class="col-lg-7">
                    <span class="badge rounded-pill text-primary bg-primary-subtle px-3 py-2 mb-3">ร่วมสร้างชุมชนที่ดีขึ้น</span>
                    <h1 class="display-5 fw-bold mb-3">แจ้งปัญหาในชุมชน<br><span class="text-primary">ติดตามจนแก้ไขสำเร็จ</span></h1>
                    <p class="lead text-secondary mb-4">แจ้งปัญหา ถนน ไฟฟ้า ขยะ น้ำ และสาธารณูปโภค เพื่อให้เจ้าหน้าที่รับทราบและแก้ไขได้อย่างเป็นระบบ</p>
                    <button class="btn btn-primary btn-lg px-4 me-2" onclick="${state.currentUser ? "navigate('report')" : "openAuth('login')"}"><i class="bi bi-plus-circle me-2"></i>แจ้งปัญหา</button>
                    ${state.currentUser ? '' : '<button class="btn btn-outline-primary btn-lg px-4" onclick="openAuth(\'login\')">เข้าสู่ระบบ</button>'}
                </div>
                <div class="col-lg-5"><div class="hero-visual shadow-sm"><i class="bi bi-geo-alt-fill"></i></div></div>
            </div>
        </div>
    </main>
    <section class="bg-white py-5"><div class="container">
        <h2 class="h4 fw-bold text-center mb-4">ประเภทปัญหาที่แจ้งได้</h2>
        <div class="row g-3">${state.categories.map(c => `<div class="col-6 col-md-4 col-lg-2"><div class="card h-100 py-4 text-center"><i class="bi ${esc(c.icon)} fs-2 text-primary mb-2"></i><strong>${esc(c.name)}</strong></div></div>`).join('')}</div>
    </div></section>`;
}

function openAuth(type) {
    const body = document.getElementById('authModalBody');
    if (type === 'register') {
        body.innerHTML = `
        <div class="text-center mb-4"><span class="brand-mark mb-3"><i class="bi bi-person-plus-fill"></i></span><h2 class="h4 fw-bold">สร้างบัญชีสมาชิก</h2><p class="text-secondary">ลงทะเบียนเพื่อแจ้งและติดตามปัญหา</p></div>
        <form id="registerForm">
            <div class="mb-3"><label class="form-label">ชื่อ-นามสกุล</label><input class="form-control" name="fullname" required></div>
            <div class="mb-3"><label class="form-label">Username</label><input class="form-control" name="username" minlength="4" required></div>
            <div class="mb-3"><label class="form-label">Password</label><input type="password" class="form-control" name="password" minlength="6" required></div>
            <div class="mb-4"><label class="form-label">เบอร์โทรศัพท์</label>${phoneInput()}</div>
            <button class="btn btn-primary w-100" type="submit">สมัครสมาชิก</button>
        </form><p class="text-center mt-3 mb-0">มีบัญชีอยู่แล้ว <button class="btn btn-link p-0" onclick="openAuth('login')">เข้าสู่ระบบ</button></p>`;
        document.getElementById('registerForm').onsubmit = register;
    } else {
        body.innerHTML = `
        <div class="text-center mb-4"><span class="brand-mark mb-3"><i class="bi bi-person-circle"></i></span><h2 class="h4 fw-bold">เข้าสู่ระบบ</h2><p class="text-secondary">ระบบแจ้งปัญหาชุมชน</p></div>
        <form id="loginForm">
            <div class="mb-3"><label class="form-label">Username</label><input class="form-control" name="username" required></div>
            <div class="mb-4"><label class="form-label">Password</label><input type="password" class="form-control" name="password" required></div>
            <button class="btn btn-primary w-100" type="submit">เข้าสู่ระบบ</button>
        </form><p class="text-center mt-3 mb-0">ยังไม่มีบัญชี <button class="btn btn-link p-0" onclick="openAuth('register')">สมัครสมาชิก</button></p>
        <div class="small text-secondary text-center mt-3">ทดสอบ Admin: admin / admin123</div>`;
        document.getElementById('loginForm').onsubmit = login;
    }
    bootstrap.Modal.getOrCreateInstance(document.getElementById('authModal')).show();
}

function login(event) {
    event.preventDefault();
    const data = new FormData(event.target);
    const user = state.users.find(u => u.username === data.get('username') && u.password === data.get('password'));
    if (!user) return toast('Username หรือ Password ไม่ถูกต้อง', 'เข้าสู่ระบบไม่สำเร็จ');
    state.currentUser = { ...user };
    saveState();
    bootstrap.Modal.getInstance(document.getElementById('authModal'))?.hide();
    toast(`ยินดีต้อนรับ ${user.fullname}`, 'เข้าสู่ระบบสำเร็จ');
    navigate(user.role === 'admin' ? 'admin-dashboard' : 'dashboard');
}

function register(event) {
    event.preventDefault();
    const data = new FormData(event.target);
    const username = String(data.get('username')).trim();
    if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) return toast('Username นี้ถูกใช้งานแล้ว', 'สมัครสมาชิกไม่สำเร็จ');
    const user = { id: Date.now(), fullname: String(data.get('fullname')).trim(), username, password: String(data.get('password')), phone: String(data.get('phone')).trim(), role: 'user' };
    state.users.push(user);
    saveState();
    bootstrap.Modal.getInstance(document.getElementById('authModal'))?.hide();
    toast('สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ', 'สำเร็จ');
}

function logout() {
    state.currentUser = null;
    saveState();
    navigate('home');
}

function requireUser(admin = false) {
    if (!state.currentUser) {
        navigate('home');
        openAuth('login');
        return false;
    }
    if (admin && state.currentUser.role !== 'admin') {
        navigate('dashboard');
        return false;
    }
    if (!admin && state.currentUser.role !== 'user') {
        navigate('admin-dashboard');
        return false;
    }
    return true;
}

function dashboardPage() {
    if (!requireUser()) return '';
    const reports = state.reports.filter(reportBelongsToCurrentUser);
    const count = status => reports.filter(r => r.status === status).length;
    const cards = [
        ['ทั้งหมด', reports.length, 'primary', 'bi-folder'],
        ['รอดำเนินการ', count('รอรับเรื่อง'), 'warning', 'bi-hourglass-split'],
        ['กำลังดำเนินการ', count('กำลังดำเนินการ'), 'info', 'bi-gear'],
        ['แก้ไขแล้ว', count('แก้ไขเรียบร้อย'), 'success', 'bi-check-circle']
    ];
    return `<main class="main-content"><div class="d-flex justify-content-between align-items-center mb-4">
        <div><h1 class="h3 fw-bold mb-1">สวัสดี, ${esc(state.currentUser.fullname)}</h1><p class="text-secondary mb-0">ภาพรวมเรื่องแจ้งปัญหาของคุณ</p></div>
        <button class="btn btn-primary" onclick="navigate('report')"><i class="bi bi-plus-lg me-1"></i>แจ้งปัญหา</button>
    </div>
    <div class="row g-3 mb-4">${cards.map(([label, value, color, icon]) => `<div class="col-6 col-xl-3"><div class="card h-100"><div class="card-body d-flex align-items-center justify-content-between"><div><div class="text-secondary small">${label}</div><div class="fs-3 fw-bold">${value}</div></div><div class="stat-icon bg-${color}-subtle text-${color}"><i class="bi ${icon}"></i></div></div></div></div>`).join('')}</div>
    ${reportsTable(reports.slice(-5).reverse(), false)}</main>`;
}

function reportsTable(reports, admin) {
    if (!reports.length) return `<div class="card"><div class="card-body text-center text-secondary py-5">ยังไม่มีรายการแจ้งปัญหา</div></div>`;
    return `<div class="card"><div class="card-header bg-white d-flex justify-content-between align-items-center py-3"><h2 class="h6 fw-bold mb-0">${admin ? 'รายการแจ้งปัญหาทั้งหมด' : 'รายการแจ้งปัญหาล่าสุด'}</h2>${admin ? '' : '<button class="btn btn-sm btn-outline-primary" onclick="navigate(\'my-reports\')">ดูทั้งหมด</button>'}</div>
    <div class="table-responsive"><table class="table mb-0"><thead><tr><th>หัวข้อ</th><th>ประเภท</th>${admin ? '<th>ผู้แจ้ง</th>' : ''}<th>สถานะ</th><th>วันที่แจ้ง</th><th></th></tr></thead><tbody>
    ${reports.map(r => {
        const category = state.categories.find(c => c.id === r.categoryId);
        const user = state.users.find(u => u.id === r.userId);
        return `<tr><td class="fw-semibold">${esc(r.title)}</td><td>${esc(r.categoryName || category?.name)}</td>${admin ? `<td>${esc(r.reporterName || user?.fullname)}</td>` : ''}<td>${statusBadge(r.status)}</td><td>${formatDate(r.createdAt)}</td><td><button class="btn btn-sm btn-light" title="ดูรายละเอียด" onclick="viewReport('${esc(r.id)}')"><i class="bi bi-eye"></i></button></td></tr>`;
    }).join('')}</tbody></table></div></div>`;
}

function reportPage() {
    if (!requireUser()) return '';
    return `<main class="main-content"><div class="d-flex align-items-center mb-4"><div><h1 class="h3 fw-bold mb-1">แจ้งปัญหาใหม่</h1><p class="text-secondary mb-0">กรอกรายละเอียดให้ครบถ้วนเพื่อให้เจ้าหน้าที่ดำเนินการ</p></div></div>
    <div class="card"><div class="card-body p-4"><form id="reportForm">
        <div class="row g-3">
            <div class="col-md-8"><label class="form-label">หัวข้อปัญหา</label><input class="form-control" name="title" required maxlength="200"></div>
            <div class="col-md-4"><label class="form-label">ประเภทปัญหา</label><select class="form-select" name="categoryId" required>${state.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
            <div class="col-md-7"><label class="form-label">สถานที่เกิดเหตุ</label><input class="form-control" name="location" maxlength="500" required></div>
            <div class="col-md-5"><label class="form-label">รูปภาพประกอบ (ถ้ามี)</label><input type="file" class="form-control" name="image" accept="image/jpeg,image/png,image/webp" ${GoogleSheetsApi.isConfigured() ? 'disabled' : ''}>${GoogleSheetsApi.isConfigured() ? '<small class="text-secondary">Google Sheets ไม่ได้จัดเก็บรูปภาพ</small>' : ''}</div>
            <div class="col-12"><label class="form-label">รายละเอียดปัญหา</label><textarea class="form-control" name="description" rows="5" maxlength="5000" required></textarea></div>
        </div>
        <div class="d-flex justify-content-end gap-2 mt-4"><button type="button" class="btn btn-light" onclick="navigate('dashboard')">ยกเลิก</button><button class="btn btn-primary" type="submit"><i class="bi bi-send me-1"></i>ส่งข้อมูล</button></div>
    </form></div></div></main>`;
}

function myReportsPage() {
    if (!requireUser()) return '';
    return `<main class="main-content"><div class="d-flex align-items-center justify-content-between mb-4"><div><h1 class="h3 fw-bold mb-1">รายการแจ้งปัญหาของฉัน</h1><p class="text-secondary mb-0">ค้นหาและติดตามสถานะการดำเนินงาน</p></div></div>
    <div class="card mb-3"><div class="card-body"><div class="row g-2">
        <div class="col-md-8"><input class="form-control" id="reportSearch" placeholder="ค้นหาหัวข้อหรือสถานที่..." oninput="filterMyReports()"></div>
        <div class="col-md-4"><select class="form-select" id="reportStatusFilter" onchange="filterMyReports()"><option value="">สถานะทั้งหมด</option><option>รอรับเรื่อง</option><option>กำลังดำเนินการ</option><option>แก้ไขเรียบร้อย</option><option>ไม่สามารถดำเนินการได้</option></select></div>
    </div></div></div><div id="myReportsTable"></div></main>`;
}

function filterMyReports() {
    const query = document.getElementById('reportSearch')?.value.toLowerCase() || '';
    const status = document.getElementById('reportStatusFilter')?.value || '';
    const reports = state.reports.filter(r => reportBelongsToCurrentUser(r) &&
        (!status || r.status === status) &&
        (!query || r.title.toLowerCase().includes(query) || r.location.toLowerCase().includes(query)));
    document.getElementById('myReportsTable').innerHTML = reportsTable(reports, false);
}

function detailPage() {
    if (!requireUser()) return '';
    const id = sessionStorage.getItem('selectedReportId');
    const r = state.reports.find(x => String(x.id) === String(id));
    if (!r) return `<main class="main-content"><div class="card"><div class="card-body text-center py-5">ไม่พบรายการนี้</div></div></main>`;
    if (state.currentUser.role !== 'admin' && !reportBelongsToCurrentUser(r)) return `<main class="main-content"><div class="alert alert-danger">คุณไม่มีสิทธิ์ดูรายการนี้</div></main>`;
    const category = state.categories.find(c => c.id === r.categoryId);
    const user = state.users.find(u => u.id === r.userId);
    return `<main class="main-content"><button class="btn btn-light mb-3" onclick="navigate('${state.currentUser.role === 'admin' ? 'admin-reports' : 'my-reports'}')"><i class="bi bi-arrow-left me-1"></i>กลับ</button>
    <div class="row g-3"><div class="col-lg-8"><div class="card"><div class="card-body p-4">
        <div class="d-flex justify-content-between align-items-start mb-3"><div><h1 class="h4 fw-bold">${esc(r.title)}</h1><span class="text-secondary"><i class="bi bi-calendar3 me-1"></i>${formatDate(r.createdAt)}</span></div>${statusBadge(r.status)}</div>
        ${r.image ? `<img class="report-image mb-4" src="${esc(r.image)}" alt="${esc(r.title)}">` : `<div class="report-image mb-4 d-flex align-items-center justify-content-center text-secondary"><i class="bi bi-image fs-1"></i></div>`}
        <h2 class="h6 fw-bold">รายละเอียด</h2><p class="text-secondary">${esc(r.description).replace(/\n/g, '<br>')}</p>
    </div></div></div><div class="col-lg-4"><div class="card"><div class="card-body">
        <h2 class="h6 fw-bold mb-3">ข้อมูลการแจ้ง</h2>
        <dl class="mb-0"><dt class="text-secondary small">ประเภทปัญหา</dt><dd>${esc(r.categoryName || category?.name)}</dd><dt class="text-secondary small">สถานที่</dt><dd>${esc(r.location)}</dd><dt class="text-secondary small">ผู้แจ้ง</dt><dd>${esc(r.reporterName || user?.fullname)}</dd><dt class="text-secondary small">สถานะปัจจุบัน</dt><dd>${statusBadge(r.status)}</dd></dl>
    </div></div></div></div></main>`;
}

function profilePage() {
    if (!requireUser()) return '';
    const u = state.users.find(x => x.id === state.currentUser.id);
    return `<main class="main-content"><h1 class="h3 fw-bold mb-4">ข้อมูลส่วนตัว</h1><div class="row g-3"><div class="col-lg-7"><div class="card"><div class="card-body p-4"><form id="profileForm">
        <div class="mb-3"><label class="form-label">ชื่อ-นามสกุล</label><input class="form-control" name="fullname" value="${esc(u.fullname)}" required></div>
        <div class="mb-3"><label class="form-label">Username</label><input class="form-control" value="${esc(u.username)}" disabled></div>
        <div class="mb-4"><label class="form-label">เบอร์โทรศัพท์</label>${phoneInput(u.phone)}</div>
        <button class="btn btn-primary" type="submit">บันทึกข้อมูล</button>
    </form></div></div></div><div class="col-lg-5"><div class="card"><div class="card-body p-4"><h2 class="h6 fw-bold">เปลี่ยนรหัสผ่าน</h2><form id="passwordForm">
        <div class="mb-3"><label class="form-label">รหัสผ่านใหม่</label><input type="password" class="form-control" name="password" minlength="6" required></div>
        <div class="mb-3"><label class="form-label">ยืนยันรหัสผ่าน</label><input type="password" class="form-control" name="confirm" minlength="6" required></div>
        <button class="btn btn-outline-primary" type="submit">เปลี่ยนรหัสผ่าน</button>
    </form></div></div></div></div></main>`;
}

function adminDashboardPage() {
    if (!requireUser(true)) return '';
    const all = state.reports.length;
    const count = status => state.reports.filter(r => r.status === status).length;
    const cards = [['ทั้งหมด',all,'primary','bi-folder'],['รอรับเรื่อง',count('รอรับเรื่อง'),'warning','bi-hourglass-split'],['กำลังดำเนินการ',count('กำลังดำเนินการ'),'info','bi-gear'],['แก้ไขเรียบร้อย',count('แก้ไขเรียบร้อย'),'success','bi-check-circle']];
    return `<main class="main-content"><div class="mb-4"><h1 class="h3 fw-bold mb-1">ภาพรวมผู้ดูแลระบบ</h1><p class="text-secondary mb-0">สรุปสถานะเรื่องแจ้งปัญหาทั้งหมด</p></div>
    <div class="row g-3 mb-4">${cards.map(([label,value,color,icon]) => `<div class="col-6 col-xl-3"><div class="card h-100"><div class="card-body d-flex justify-content-between align-items-center"><div><div class="text-secondary small">${label}</div><div class="fs-3 fw-bold">${value}</div></div><div class="stat-icon bg-${color}-subtle text-${color}"><i class="bi ${icon}"></i></div></div></div></div>`).join('')}</div>
    ${reportsTable(state.reports.slice(-5).reverse(), true)}</main>`;
}

function adminReportsPage() {
    if (!requireUser(true)) return '';
    return `<main class="main-content"><div class="mb-4"><h1 class="h3 fw-bold mb-1">จัดการเรื่องแจ้งปัญหา</h1><p class="text-secondary mb-0">ค้นหา แก้ไข และอัปเดตสถานะรายการ</p></div>
    <div class="card mb-3"><div class="card-body"><div class="row g-2"><div class="col-md-5"><input class="form-control" id="adminSearch" placeholder="ค้นหาชื่อผู้แจ้ง หรือสถานที่..." oninput="filterAdminReports()"></div><div class="col-md-3"><select class="form-select" id="adminCategoryFilter" onchange="filterAdminReports()"><option value="">ทุกประเภท</option>${state.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div><div class="col-md-4"><select class="form-select" id="adminStatusFilter" onchange="filterAdminReports()"><option value="">ทุกสถานะ</option><option>รอรับเรื่อง</option><option>กำลังดำเนินการ</option><option>แก้ไขเรียบร้อย</option><option>ไม่สามารถดำเนินการได้</option></select></div></div></div></div><div id="adminReportsTable"></div></main>`;
}

function filterAdminReports() {
    const query = document.getElementById('adminSearch')?.value.toLowerCase() || '';
    const category = document.getElementById('adminCategoryFilter')?.value || '';
    const status = document.getElementById('adminStatusFilter')?.value || '';
    const selectedCategory = state.categories.find(item => item.id === Number(category));
    const reports = state.reports.filter(r => {
        const u = state.users.find(x => x.id === r.userId);
        const reporterName = r.reporterName || u?.fullname || '';
        const matchesCategory = !category || (r.categoryName ? r.categoryName === selectedCategory?.name : r.categoryId === Number(category));
        return matchesCategory && (!status || r.status === status) && (!query || r.title.toLowerCase().includes(query) || r.location.toLowerCase().includes(query) || reporterName.toLowerCase().includes(query));
    });
    document.getElementById('adminReportsTable').innerHTML = adminReportsTable(reports);
}

function adminReportsTable(reports) {
    if (!reports.length) return `<div class="card"><div class="card-body text-center text-secondary py-5">ไม่พบรายการที่ค้นหา</div></div>`;
    return `<div class="card"><div class="table-responsive"><table class="table mb-0"><thead><tr><th>หัวข้อ</th><th>ผู้แจ้ง</th><th>ประเภท</th><th>สถานะ</th><th>วันที่แจ้ง</th><th class="text-end">จัดการ</th></tr></thead><tbody>${reports.map(r => {
        const u = state.users.find(x => x.id === r.userId);
        const c = state.categories.find(x => x.id === r.categoryId);
        const reportId = esc(r.id);
        return `<tr><td class="fw-semibold">${esc(r.title)}<div class="small text-secondary">${esc(r.location)}</div></td><td>${esc(r.reporterName || u?.fullname)}</td><td>${esc(r.categoryName || c?.name)}</td>
        <td><select class="form-select form-select-sm" style="min-width:150px" onchange="changeReportStatus('${reportId}', this.value)"><option ${r.status === 'รอรับเรื่อง' ? 'selected' : ''}>รอรับเรื่อง</option><option ${r.status === 'กำลังดำเนินการ' ? 'selected' : ''}>กำลังดำเนินการ</option><option ${r.status === 'แก้ไขเรียบร้อย' ? 'selected' : ''}>แก้ไขเรียบร้อย</option><option ${r.status === 'ไม่สามารถดำเนินการได้' ? 'selected' : ''}>ไม่สามารถดำเนินการได้</option></select></td>
        <td>${formatDate(r.createdAt)}</td><td class="text-end text-nowrap"><button class="btn btn-sm btn-light me-1" title="ดูรายละเอียด" onclick="viewReport('${reportId}')"><i class="bi bi-eye"></i></button><button class="btn btn-sm btn-outline-primary me-1" title="แก้ไข" onclick="editReport('${reportId}')"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger" title="ลบ" onclick="deleteReport('${reportId}')"><i class="bi bi-trash"></i></button></td></tr>`;
    }).join('')}</tbody></table></div></div>`;
}

async function changeReportStatus(id, status) {
    const report = state.reports.find(r => String(r.id) === String(id));
    if (!report) return;
    try {
        if (GoogleSheetsApi.isConfigured()) await GoogleSheetsApi.post('update', { id: report.id, status });
        report.status = status;
        saveState();
        toast(`เปลี่ยนสถานะเป็น "${status}" แล้ว`, 'อัปเดตสำเร็จ');
    } catch (error) {
        filterAdminReports();
        toast(`อัปเดตสถานะไม่สำเร็จ: ${error.message}`, 'ผิดพลาด');
    }
}

function editReport(id) {
    const r = state.reports.find(x => String(x.id) === String(id));
    if (!r) return;
    const body = document.getElementById('authModalBody');
    body.innerHTML = `<h2 class="h4 fw-bold mb-4">แก้ไขรายการแจ้งปัญหา</h2><form id="editReportForm">
        <div class="mb-3"><label class="form-label">หัวข้อปัญหา</label><input class="form-control" name="title" value="${esc(r.title)}" required></div>
        <div class="mb-3"><label class="form-label">ประเภทปัญหา</label><select class="form-select" name="categoryId">${state.categories.map(c => `<option value="${c.id}" ${c.id === r.categoryId || c.name === r.categoryName ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="mb-3"><label class="form-label">สถานที่</label><input class="form-control" name="location" value="${esc(r.location)}" required></div>
        <div class="mb-4"><label class="form-label">รายละเอียด</label><textarea class="form-control" name="description" rows="4" required>${esc(r.description)}</textarea></div>
        <button class="btn btn-primary w-100" type="submit">บันทึกการแก้ไข</button></form>`;
    document.getElementById('editReportForm').onsubmit = async event => {
        event.preventDefault();
        const data = new FormData(event.target);
        const categoryId = Number(data.get('categoryId'));
        const category = state.categories.find(item => item.id === categoryId);
        const updates = {
            id: r.id,
            title: String(data.get('title')).trim(),
            categoryId,
            categoryName: category?.name || '',
            location: String(data.get('location')).trim(),
            description: String(data.get('description')).trim()
        };
        try {
            if (GoogleSheetsApi.isConfigured()) await GoogleSheetsApi.post('update', updates);
        } catch (error) {
            toast(`บันทึกการแก้ไขไม่สำเร็จ: ${error.message}`, 'ผิดพลาด');
            return;
        }
        Object.assign(r, updates);
        saveState();
        bootstrap.Modal.getInstance(document.getElementById('authModal'))?.hide();
        filterAdminReports();
        toast('แก้ไขข้อมูลเรียบร้อย', 'สำเร็จ');
    };
    bootstrap.Modal.getOrCreateInstance(document.getElementById('authModal')).show();
}

async function deleteReport(id) {
    if (!confirm('ต้องการลบรายการแจ้งปัญหานี้หรือไม่?')) return;
    try {
        if (GoogleSheetsApi.isConfigured()) await GoogleSheetsApi.post('delete', { id });
    } catch (error) {
        toast(`ลบรายการไม่สำเร็จ: ${error.message}`, 'ผิดพลาด');
        return;
    }
    state.reports = state.reports.filter(r => String(r.id) !== String(id));
    saveState();
    filterAdminReports();
    toast('ลบรายการเรียบร้อย', 'สำเร็จ');
}

function adminCategoriesPage() {
    if (!requireUser(true)) return '';
    return `<main class="main-content"><div class="d-flex justify-content-between align-items-center mb-4"><div><h1 class="h3 fw-bold mb-1">จัดการประเภทปัญหา</h1><p class="text-secondary mb-0">เพิ่ม แก้ไข และลบประเภทปัญหา</p></div><button class="btn btn-primary" onclick="editCategory()"><i class="bi bi-plus-lg me-1"></i>เพิ่มประเภท</button></div>
    <div class="card"><div class="table-responsive"><table class="table mb-0"><thead><tr><th>ไอคอน</th><th>ชื่อประเภท</th><th class="text-end">จัดการ</th></tr></thead><tbody>${state.categories.map(c => `<tr><td><span class="category-icon" style="width:42px;height:42px;border-radius:10px"><i class="bi ${esc(c.icon)}"></i></span></td><td class="fw-semibold">${esc(c.name)}</td><td class="text-end"><button class="btn btn-sm btn-outline-primary me-1" onclick="editCategory(${c.id})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger" onclick="deleteCategory(${c.id})"><i class="bi bi-trash"></i></button></td></tr>`).join('')}</tbody></table></div></div></main>`;
}

function editCategory(id = null) {
    const c = id ? state.categories.find(x => x.id === id) : null;
    const body = document.getElementById('authModalBody');
    body.innerHTML = `<h2 class="h4 fw-bold mb-4">${c ? 'แก้ไขประเภทปัญหา' : 'เพิ่มประเภทปัญหา'}</h2><form id="categoryForm"><div class="mb-3"><label class="form-label">ชื่อประเภท</label><input class="form-control" name="name" value="${esc(c?.name)}" required></div><div class="mb-4"><label class="form-label">ไอคอน (Bootstrap Icons)</label><input class="form-control" name="icon" value="${esc(c?.icon || 'bi-question-circle')}" placeholder="เช่น bi-tools"></div><button class="btn btn-primary w-100" type="submit">บันทึก</button></form>`;
    document.getElementById('categoryForm').onsubmit = event => {
        event.preventDefault();
        const data = new FormData(event.target);
        const name = String(data.get('name')).trim();
        if (!name) return;
        if (c) { c.name = name; c.icon = String(data.get('icon')).trim() || 'bi-question-circle'; }
        else state.categories.push({ id: Date.now(), name, icon: String(data.get('icon')).trim() || 'bi-question-circle' });
        saveState();
        bootstrap.Modal.getInstance(document.getElementById('authModal'))?.hide();
        navigate('admin-categories');
        toast('บันทึกประเภทปัญหาเรียบร้อย', 'สำเร็จ');
    };
    bootstrap.Modal.getOrCreateInstance(document.getElementById('authModal')).show();
}

function deleteCategory(id) {
    const category = state.categories.find(c => c.id === id);
    if (state.reports.some(r => r.categoryName ? r.categoryName === category?.name : r.categoryId === id)) return toast('ไม่สามารถลบประเภทที่มีรายการแจ้งปัญหาใช้งานอยู่', 'ไม่สำเร็จ');
    if (!confirm('ต้องการลบประเภทปัญหานี้หรือไม่?')) return;
    state.categories = state.categories.filter(c => c.id !== id);
    saveState();
    navigate('admin-categories');
    toast('ลบประเภทปัญหาเรียบร้อย', 'สำเร็จ');
}

function adminUsersPage() {
    if (!requireUser(true)) return '';
    return `<main class="main-content"><div class="d-flex justify-content-between align-items-center mb-4"><div><h1 class="h3 fw-bold mb-1">จัดการสมาชิก</h1><p class="text-secondary mb-0">ดู ค้นหา และจัดการบัญชีสมาชิกและผู้ดูแลระบบ</p></div><button class="btn btn-primary" onclick="addAdmin()"><i class="bi bi-person-plus-fill me-1"></i>เพิ่มแอดมิน</button></div>
    <div class="card mb-3"><div class="card-body"><div class="row g-2"><div class="col-md-8"><input class="form-control" id="userSearch" placeholder="ค้นหาชื่อหรือ Username..." oninput="filterUsers()"></div><div class="col-md-4"><select class="form-select" id="userRoleFilter" onchange="filterUsers()"><option value="">ทุกบทบาท</option><option value="user">สมาชิก</option><option value="admin">ผู้ดูแลระบบ</option></select></div></div></div></div><div id="usersTable"></div></main>`;
}

function filterUsers() {
    const query = document.getElementById('userSearch')?.value.toLowerCase() || '';
    const role = document.getElementById('userRoleFilter')?.value || '';
    const users = state.users.filter(u =>
        (!role || u.role === role) &&
        (!query || u.fullname.toLowerCase().includes(query) || u.username.toLowerCase().includes(query))
    );
    document.getElementById('usersTable').innerHTML = `<div class="card"><div class="table-responsive"><table class="table mb-0"><thead><tr><th>ชื่อ-นามสกุล</th><th>Username</th><th>เบอร์โทรศัพท์</th><th>บทบาท</th><th class="text-end">จัดการ</th></tr></thead><tbody>${users.map(u => `<tr><td class="fw-semibold">${esc(u.fullname)}</td><td>${esc(u.username)}</td><td>${esc(u.phone)}</td><td>${u.role === 'admin' ? '<span class="badge bg-danger-subtle text-danger">ผู้ดูแลระบบ</span>' : '<span class="badge bg-primary-subtle text-primary">สมาชิก</span>'}</td><td class="text-end"><button class="btn btn-sm btn-outline-primary me-1" onclick="editUser(${u.id})"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger" onclick="deleteUser(${u.id})" ${u.id === state.currentUser.id ? 'disabled' : ''}><i class="bi bi-trash"></i></button></td></tr>`).join('')}</tbody></table></div></div>`;
}

function addAdmin() {
    const body = document.getElementById('authModalBody');
    body.innerHTML = `<h2 class="h4 fw-bold mb-4">เพิ่มบัญชีผู้ดูแลระบบ</h2><form id="addAdminForm">
        <div class="mb-3"><label class="form-label">ชื่อ-นามสกุล</label><input class="form-control" name="fullname" required></div>
        <div class="mb-3"><label class="form-label">Username</label><input class="form-control" name="username" minlength="4" maxlength="20" required></div>
        <div class="mb-3"><label class="form-label">Password</label><input type="password" class="form-control" name="password" minlength="6" required></div>
        <div class="mb-4"><label class="form-label">เบอร์โทรศัพท์</label>${phoneInput()}</div>
        <button class="btn btn-primary w-100" type="submit"><i class="bi bi-person-plus-fill me-1"></i>เพิ่มแอดมิน</button>
    </form>`;
    document.getElementById('addAdminForm').onsubmit = event => {
        event.preventDefault();
        const data = new FormData(event.target);
        const fullname = String(data.get('fullname')).trim();
        const username = String(data.get('username')).trim();
        const password = String(data.get('password'));
        const phone = String(data.get('phone')).trim();
        if (!/^[a-zA-Z0-9_.]{4,20}$/.test(username)) return toast('Username ใช้ตัวอักษร a-z, 0-9 และความยาว 4-20 ตัว', 'ข้อมูลไม่ถูกต้อง');
        if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) return toast('Username นี้ถูกใช้งานแล้ว', 'เพิ่มแอดมินไม่สำเร็จ');
        state.users.push({ id: Date.now(), fullname, username, password, phone, role: 'admin' });
        saveState();
        bootstrap.Modal.getInstance(document.getElementById('authModal'))?.hide();
        filterUsers();
        toast(`เพิ่มแอดมิน ${fullname} เรียบร้อย`, 'สำเร็จ');
    };
    bootstrap.Modal.getOrCreateInstance(document.getElementById('authModal')).show();
}

function editUser(id) {
    const u = state.users.find(x => x.id === id);
    if (!u) return;
    const body = document.getElementById('authModalBody');
    body.innerHTML = `<h2 class="h4 fw-bold mb-4">แก้ไขข้อมูลบัญชี</h2><form id="editUserForm"><div class="mb-3"><label class="form-label">ชื่อ-นามสกุล</label><input class="form-control" name="fullname" value="${esc(u.fullname)}" required></div><div class="mb-3"><label class="form-label">เบอร์โทรศัพท์</label>${phoneInput(u.phone)}</div><div class="mb-3"><label class="form-label">บทบาท</label><select class="form-select" name="role"><option value="user" ${u.role === 'user' ? 'selected' : ''}>สมาชิก</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>ผู้ดูแลระบบ</option></select></div><div class="mb-4"><label class="form-label">รหัสผ่านใหม่ (เว้นว่างไว้หากไม่เปลี่ยน)</label><input type="password" class="form-control" name="password" minlength="6"></div><button class="btn btn-primary w-100" type="submit">บันทึก</button></form>`;
    document.getElementById('editUserForm').onsubmit = async event => {
        event.preventDefault();
        const data = new FormData(event.target);
        const role = String(data.get('role'));
        const adminCount = state.users.filter(x => x.role === 'admin').length;
        if (u.role === 'admin' && role !== 'admin' && adminCount <= 1) return toast('ต้องมีผู้ดูแลระบบอย่างน้อยหนึ่งบัญชี', 'ไม่สามารถเปลี่ยนบทบาท');
        const fullname = String(data.get('fullname')).trim();
        try {
            if (GoogleSheetsApi.isConfigured() && fullname !== u.fullname) {
                await GoogleSheetsApi.post('updateReporterName', { username: u.username, reporterName: fullname });
            }
        } catch (error) {
            toast(`แก้ไขชื่อผู้แจ้งใน Google Sheets ไม่สำเร็จ: ${error.message}`, 'ผิดพลาด');
            return;
        }
        u.fullname = fullname;
        u.phone = String(data.get('phone')).trim();
        u.role = role;
        const password = String(data.get('password'));
        if (password) u.password = password;
        state.reports.forEach(report => {
            if (report.username === u.username) report.reporterName = fullname;
        });
        saveState();
        if (state.currentUser.id === u.id) state.currentUser.fullname = u.fullname;
        saveState();
        bootstrap.Modal.getInstance(document.getElementById('authModal'))?.hide();
        filterUsers();
        toast('แก้ไขข้อมูลสมาชิกเรียบร้อย', 'สำเร็จ');
    };
    bootstrap.Modal.getOrCreateInstance(document.getElementById('authModal')).show();
}

async function deleteUser(id) {
    if (id === state.currentUser.id) return toast('ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่', 'ไม่สามารถลบ');
    const target = state.users.find(u => u.id === id);
    if (!target) return;
    if (target?.role === 'admin') {
        const adminCount = state.users.filter(u => u.role === 'admin').length;
        if (adminCount <= 1) return toast('ต้องมีผู้ดูแลระบบอย่างน้อยหนึ่งบัญชี', 'ไม่สามารถลบ');
    }
    if (!confirm('ต้องการลบสมาชิกนี้และรายการแจ้งปัญหาทั้งหมดหรือไม่?')) return;
    try {
        if (GoogleSheetsApi.isConfigured()) await GoogleSheetsApi.post('deleteByUser', { username: target.username });
    } catch (error) {
        toast(`ลบสมาชิกไม่สำเร็จ: ${error.message}`, 'ผิดพลาด');
        return;
    }
    state.users = state.users.filter(u => u.id !== id);
    state.reports = state.reports.filter(r => r.username ? r.username !== target.username : r.userId !== id);
    saveState();
    filterUsers();
    toast('ลบสมาชิกเรียบร้อย', 'สำเร็จ');
}

function adminSummaryPage() {
    if (!requireUser(true)) return '';
    const categoryRows = state.categories.map(c => [c.name, state.reports.filter(r => r.categoryName ? r.categoryName === c.name : r.categoryId === c.id).length]);
    const statusRows = ['รอรับเรื่อง','กำลังดำเนินการ','แก้ไขเรียบร้อย','ไม่สามารถดำเนินการได้'].map(s => [s, state.reports.filter(r => r.status === s).length]);
    return `<main class="main-content"><div class="mb-4"><h1 class="h3 fw-bold mb-1">สรุปรายงานสถิติ</h1><p class="text-secondary mb-0">สรุปข้อมูลปัญหาตามประเภทและสถานะ</p></div>
    <div class="row g-3 mb-4"><div class="col-md-4"><div class="card h-100"><div class="card-body text-center"><div class="text-secondary">ปัญหาทั้งหมด</div><div class="display-5 fw-bold text-primary">${state.reports.length}</div></div></div></div>
    <div class="col-md-4"><div class="card h-100"><div class="card-body text-center"><div class="text-secondary">สมาชิกทั้งหมด</div><div class="display-5 fw-bold text-info">${state.users.filter(u => u.role === 'user').length}</div></div></div></div>
    <div class="col-md-4"><div class="card h-100"><div class="card-body text-center"><div class="text-secondary">ประเภทปัญหา</div><div class="display-5 fw-bold text-success">${state.categories.length}</div></div></div></div></div>
    <div class="row g-3"><div class="col-lg-6"><div class="card"><div class="card-header bg-white fw-bold py-3">แยกตามประเภท</div><div class="card-body">${categoryRows.map(([name,count]) => barRow(name,count,state.reports.length,'primary')).join('')}</div></div></div><div class="col-lg-6"><div class="card"><div class="card-header bg-white fw-bold py-3">แยกตามสถานะ</div><div class="card-body">${statusRows.map(([name,count]) => barRow(name,count,state.reports.length,'success')).join('')}</div></div></div></div></main>`;
}

function barRow(label, count, total, color) {
    const percent = total ? Math.round(count / total * 100) : 0;
    return `<div class="mb-3"><div class="d-flex justify-content-between mb-1"><span>${esc(label)}</span><strong>${count}</strong></div><div class="progress" style="height:10px"><div class="progress-bar bg-${color}" style="width:${percent}%"></div></div></div>`;
}

function viewReport(id) {
    sessionStorage.setItem('selectedReportId', String(id));
    navigate('report-detail');
}

function navigate(route) {
    location.hash = route;
}

let renderSequence = 0;
async function render() {
    const currentRender = ++renderSequence;
    const route = location.hash.slice(1) || 'home';
    const protectedRoutes = ['dashboard','report','my-reports','profile','report-detail','admin-dashboard','admin-reports','admin-categories','admin-users','admin-summary'];
    if (!state.currentUser && protectedRoutes.includes(route)) {
        navigate('home');
        openAuth('login');
        return;
    }
    const reportRoutes = ['dashboard','report','my-reports','report-detail','admin-dashboard','admin-reports','admin-categories','admin-users','admin-summary'];
    if (GoogleSheetsApi.isConfigured() && reportRoutes.includes(route)) {
        try {
            state.reports = await GoogleSheetsApi.listReports();
        } catch (error) {
            if (currentRender !== renderSequence) return;
            layout(`<main class="main-content"><div class="alert alert-danger" role="alert">เชื่อมต่อ Google Sheets ไม่สำเร็จ: ${esc(error.message)}</div></main>`);
            return;
        }
        if (currentRender !== renderSequence) return;
    }
    if (route === 'home') layout(homePage());
    else if (route === 'dashboard') layout(dashboardPage());
    else if (route === 'report') { layout(reportPage()); bindReportForm(); }
    else if (route === 'my-reports') { layout(myReportsPage()); filterMyReports(); }
    else if (route === 'report-detail') layout(detailPage());
    else if (route === 'profile') { layout(profilePage()); bindProfileForms(); }
    else if (route === 'admin-dashboard') layout(adminDashboardPage());
    else if (route === 'admin-reports') { layout(adminReportsPage()); filterAdminReports(); }
    else if (route === 'admin-categories') layout(adminCategoriesPage());
    else if (route === 'admin-users') { layout(adminUsersPage()); filterUsers(); }
    else if (route === 'admin-summary') layout(adminSummaryPage());
    else layout(`<main>${homePage()}</main>`);
    window.scrollTo(0, 0);
}

function bindReportForm() {
    const form = document.getElementById('reportForm');
    if (!form) return;
    form.onsubmit = async event => {
        event.preventDefault();
        const data = new FormData(form);
        const file = form.querySelector('[name=image]').files[0];
        const addReport = async imageData => {
            if (GoogleSheetsApi.isConfigured() && imageData) {
                toast('Google Sheets ไม่รองรับการจัดเก็บรูปภาพ กรุณาส่งรายงานโดยไม่แนบรูป', 'ไม่สามารถส่งรายงาน');
                return;
            }
            const categoryId = Number(data.get('categoryId'));
            const category = state.categories.find(item => item.id === categoryId);
            const report = {
                username: state.currentUser.username,
                reporterName: state.currentUser.fullname,
                categoryId,
                categoryName: category?.name || '',
                title: String(data.get('title')).trim(),
                location: String(data.get('location')).trim(),
                description: String(data.get('description')).trim(),
                status: 'รอรับเรื่อง',
                createdAt: new Date().toISOString()
            };
            try {
                if (GoogleSheetsApi.isConfigured()) {
                    state.reports.push(await GoogleSheetsApi.post('create', report));
                } else {
                    state.reports.push({
                        ...report,
                        id: Date.now(),
                        userId: state.currentUser.id,
                        image: imageData
                    });
                }
            } catch (error) {
                toast(`ส่งรายงานไม่สำเร็จ: ${error.message}`, 'ผิดพลาด');
                return;
            }
            saveState();
            toast('ส่งข้อมูลแจ้งปัญหาเรียบร้อย', 'สำเร็จ');
            navigate('my-reports');
        };
        if (file) {
            if (file.size > 5 * 1024 * 1024) return toast('ไฟล์รูปภาพต้องมีขนาดไม่เกิน 5 MB', 'ผิดพลาด');
            if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return toast('อนุญาตเฉพาะไฟล์ JPG, PNG และ WEBP', 'ผิดพลาด');
            const reader = new FileReader();
            reader.onload = () => addReport(reader.result);
            reader.onerror = () => toast('อ่านไฟล์รูปภาพไม่สำเร็จ', 'ผิดพลาด');
            reader.readAsDataURL(file);
        } else addReport('');
    };
}

function bindProfileForms() {
    const profile = document.getElementById('profileForm');
    if (profile) profile.onsubmit = async event => {
        event.preventDefault();
        const data = new FormData(profile);
        const u = state.users.find(x => x.id === state.currentUser.id);
        const fullname = String(data.get('fullname')).trim();
        try {
            if (GoogleSheetsApi.isConfigured() && fullname !== u.fullname) {
                await GoogleSheetsApi.post('updateReporterName', { username: u.username, reporterName: fullname });
            }
        } catch (error) {
            toast(`แก้ไขชื่อผู้แจ้งใน Google Sheets ไม่สำเร็จ: ${error.message}`, 'ผิดพลาด');
            return;
        }
        u.fullname = fullname;
        u.phone = String(data.get('phone')).trim();
        state.currentUser.fullname = u.fullname;
        state.currentUser.phone = u.phone;
        state.reports.forEach(report => {
            if (report.username === u.username) report.reporterName = fullname;
        });
        saveState();
        toast('บันทึกข้อมูลส่วนตัวเรียบร้อย', 'สำเร็จ');
        render();
    };
    const password = document.getElementById('passwordForm');
    if (password) password.onsubmit = event => {
        event.preventDefault();
        const data = new FormData(password);
        if (data.get('password') !== data.get('confirm')) return toast('รหัสผ่านยืนยันไม่ตรงกัน', 'ผิดพลาด');
        const u = state.users.find(x => x.id === state.currentUser.id);
        u.password = String(data.get('password'));
        saveState();
        toast('เปลี่ยนรหัสผ่านเรียบร้อย', 'สำเร็จ');
        password.reset();
    };
}

window.addEventListener('hashchange', render);
if (!GoogleSheetsApi.isConfigured()) {
    toast('Google Sheets ยังไม่เชื่อมต่อ ขณะนี้ข้อมูลรายงานเก็บในเบราว์เซอร์', 'โหมด localStorage');
}
render();
