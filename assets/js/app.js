/**
 * FXI Global Career - Main Application (SPA Router & Core)
 */

const App = {
    user: null,
    currentPage: '',

    async init() {
        // Check session
        await this.checkSession();

        // Listen for hash changes
        window.addEventListener('hashchange', () => this.route());

        // Initial route
        this.route();

        // Hide loading screen
        setTimeout(() => {
            const ls = document.getElementById('loading-screen');
            if (ls) { ls.style.opacity = '0'; setTimeout(() => ls.remove(), 300); }
        }, 500);

        // Polling for notifications
        setInterval(() => this.loadNotifBadge(), 30000);
    },

    async checkSession() {
        try {
            const res = await api('api/auth.php?action=check-session');
            if (res.success && res.authenticated) {
                this.user = res.user;
            }
        } catch (e) { /* Not logged in */ }
    },

    route() {
        const hash = window.location.hash.slice(1) || '';
        const [page, ...params] = hash.split('/');

        if (!this.user && page !== 'login' && page !== '') {
            window.location.hash = '#login';
            return;
        }

        if (this.user && (page === 'login' || page === '')) {
            const home = this.user.role === 'admin' ? '#admin-dashboard' : '#dashboard';
            window.location.hash = home;
            return;
        }

        this.currentPage = page;
        const app = document.getElementById('app');

        switch (page) {
            case '':
            case 'login':
                Auth.renderLogin(app);
                break;
            case 'dashboard':
                this.renderWithLayout(app, () => StudentDashboard.render());
                break;
            case 'profile':
                this.renderWithLayout(app, () => StudentDashboard.renderProfile());
                break;
            case 'jobs':
                this.renderWithLayout(app, () => Jobs.renderList());
                break;
            case 'job':
                this.renderWithLayout(app, () => Jobs.renderDetail(params[0]));
                break;
            case 'apply':
                this.renderWithLayout(app, () => Jobs.renderApply(params[0]));
                break;
            case 'my-applications':
                this.renderWithLayout(app, () => Jobs.renderMyApplications());
                break;
            case 'application':
                this.renderWithLayout(app, () => Tracker.renderDetail(params[0]));
                break;
            case 'quiz':
                this.renderWithLayout(app, () => Quiz.renderStart(params[0]));
                break;
            case 'quiz-result':
                this.renderWithLayout(app, () => Quiz.renderResult(params[0]));
                break;
            case 'my-quizzes':
                this.renderWithLayout(app, () => Quiz.renderMyAttempts());
                break;
            case 'ai-coach':
                this.renderWithLayout(app, () => AICoach.render());
                break;
            case 'notifications':
                this.renderWithLayout(app, () => this.renderNotifications());
                break;
            // Admin routes
            case 'admin-dashboard':
                this.renderWithLayout(app, () => Admin.renderDashboard());
                break;
            case 'admin-students':
                this.renderWithLayout(app, () => Admin.renderStudents());
                break;
            case 'admin-student':
                this.renderWithLayout(app, () => Admin.renderStudentDetail(params[0]));
                break;
            case 'admin-jobs':
                this.renderWithLayout(app, () => Admin.renderJobs());
                break;
            case 'admin-quizzes':
                this.renderWithLayout(app, () => Admin.renderQuizzes());
                break;
            case 'admin-notifications':
                this.renderWithLayout(app, () => Admin.renderNotifications());
                break;
            case 'admin-templates':
                this.renderWithLayout(app, () => Admin.renderTemplates());
                break;
            default:
                app.innerHTML = this.render404();
        }

        // Update icons
        setTimeout(() => { if (window.lucide) lucide.createIcons(); }, 100);
    },

    renderWithLayout(container, contentFn) {
        const isAdmin = this.user?.role === 'admin';
        container.innerHTML = `
            <div class="sidebar-overlay" id="sidebar-overlay" onclick="App.toggleSidebar()"></div>
            <aside class="sidebar" id="sidebar">
                <div class="p-5 border-b border-surface-700/50">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                            <i data-lucide="zap" class="w-5 h-5 text-white"></i>
                        </div>
                        <div>
                            <h1 class="text-lg font-bold gradient-text">FXI Global Career</h1>
                            <p class="text-xs text-surface-400">${isAdmin ? 'Admin Panel' : 'Career Portal'}</p>
                        </div>
                    </div>
                </div>
                <nav class="p-4 flex flex-col gap-1">
                    ${isAdmin ? this.adminNav() : this.studentNav()}
                </nav>
                <div class="absolute bottom-0 left-0 right-0 p-4 border-t border-surface-700/50">
                    <div class="flex items-center gap-3 mb-3">
                        <div class="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center text-sm font-bold text-white">
                            ${(this.user?.name || this.user?.email || '?')[0].toUpperCase()}
                        </div>
                        <div class="flex-1 min-w-0">
                            <p class="text-sm font-medium text-surface-200 truncate">${this.user?.name || 'User'}</p>
                            <p class="text-xs text-surface-500 truncate">${this.user?.email || ''}</p>
                        </div>
                    </div>
                    <button onclick="App.logout()" class="btn btn-ghost w-full text-sm">
                        <i data-lucide="log-out" class="w-4 h-4"></i> Sign Out
                    </button>
                </div>
            </aside>
            <main class="main-content">
                <header class="sticky top-0 z-50 glass border-b border-surface-700/30 px-6 py-4 flex items-center justify-between">
                    <button onclick="App.toggleSidebar()" class="mobile-menu-btn btn btn-ghost p-2">
                        <i data-lucide="menu" class="w-5 h-5"></i>
                    </button>
                    <div class="flex items-center gap-3">
                        <a href="#notifications" class="btn btn-ghost p-2 relative">
                            <i data-lucide="bell" class="w-5 h-5"></i>
                            <span id="notif-badge" class="notif-dot hidden">0</span>
                        </a>
                    </div>
                </header>
                <div class="p-6" id="page-content"></div>
            </main>
        `;

        // Set active nav
        const navLinks = container.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (href === '#' + this.currentPage) {
                link.classList.add('nav-link-active');
            }
        });

        const pageContent = document.getElementById('page-content');
        contentFn(pageContent);

        this.loadNotifBadge();
    },

    studentNav() {
        return `
            <a href="#dashboard" class="nav-link"><i data-lucide="layout-dashboard" class="w-5 h-5"></i> Dashboard</a>
            <a href="#profile" class="nav-link"><i data-lucide="user" class="w-5 h-5"></i> My Profile</a>
            <a href="#jobs" class="nav-link"><i data-lucide="briefcase" class="w-5 h-5"></i> Job Portal</a>
            <a href="#my-applications" class="nav-link"><i data-lucide="file-text" class="w-5 h-5"></i> My Applications</a>
            <a href="#my-quizzes" class="nav-link"><i data-lucide="brain" class="w-5 h-5"></i> Assessments</a>
            <a href="#ai-coach" class="nav-link"><i data-lucide="sparkles" class="w-5 h-5"></i> AI Coach</a>
            <a href="#notifications" class="nav-link"><i data-lucide="bell" class="w-5 h-5"></i> Notifications</a>
        `;
    },

    adminNav() {
        return `
            <a href="#admin-dashboard" class="nav-link"><i data-lucide="layout-dashboard" class="w-5 h-5"></i> Dashboard</a>
            <a href="#admin-students" class="nav-link"><i data-lucide="users" class="w-5 h-5"></i> Students</a>
            <a href="#admin-jobs" class="nav-link"><i data-lucide="briefcase" class="w-5 h-5"></i> Jobs</a>
            <a href="#admin-quizzes" class="nav-link"><i data-lucide="brain" class="w-5 h-5"></i> Quizzes</a>
            <a href="#admin-notifications" class="nav-link"><i data-lucide="send" class="w-5 h-5"></i> Notifications</a>
            <a href="#admin-templates" class="nav-link"><i data-lucide="mail" class="w-5 h-5"></i> Email Templates</a>
        `;
    },

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');
        sidebar.classList.toggle('open');
        overlay.classList.toggle('active');
    },

    async loadNotifBadge() {
        try {
            const res = await api('api/admin/notifications.php?action=user-notifications');
            if (res.success) {
                const unread = res.notifications.filter(n => !n.is_read).length;
                const badge = document.getElementById('notif-badge');
                if (badge) {
                    if (unread > 0) { badge.textContent = unread > 9 ? '9+' : unread; badge.classList.remove('hidden'); }
                    else { badge.classList.add('hidden'); }
                }
            }
        } catch (e) { }
    },

    async renderNotifications() {
        const container = document.getElementById('page-content');
        container.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;

        try {
            const res = await api('api/admin/notifications.php?action=user-notifications');
            const notifs = res.notifications || [];

            container.innerHTML = `
                <div class="flex items-center justify-between mb-6">
                    <h2 class="text-2xl font-bold">Notifications</h2>
                    <button onclick="App.markAllRead()" class="btn btn-secondary btn-sm">Mark all as read</button>
                </div>
                ${notifs.length === 0 ? `
                    <div class="empty-state">
                        <div class="empty-state-icon">🔔</div>
                        <p class="empty-state-title">No notifications yet</p>
                        <p class="empty-state-text">You'll see notifications here when there are updates</p>
                    </div>
                ` : `
                    <div class="flex flex-col gap-3">
                        ${notifs.map(n => `
                            <div class="card ${n.is_read ? 'opacity-60' : ''} animate-fade-in">
                                <div class="flex items-start gap-4">
                                    <div class="w-10 h-10 rounded-lg flex items-center justify-center ${n.type === 'success' ? 'bg-green-500/15 text-green-400' :
                    n.type === 'warning' ? 'bg-yellow-500/15 text-yellow-400' :
                        n.type === 'alert' ? 'bg-red-500/15 text-red-400' :
                            'bg-primary-500/15 text-primary-400'
                }">
                                        <i data-lucide="${n.type === 'success' ? 'check-circle' : n.type === 'warning' ? 'alert-triangle' : n.type === 'alert' ? 'x-circle' : 'info'}" class="w-5 h-5"></i>
                                    </div>
                                    <div class="flex-1">
                                        <h4 class="text-sm font-semibold text-surface-200">${escHtml(n.title)}</h4>
                                        <p class="text-sm text-surface-400 mt-1">${escHtml(n.message)}</p>
                                        <p class="text-xs text-surface-500 mt-2">${timeAgo(n.created_at)}</p>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            `;
            if (window.lucide) lucide.createIcons();
        } catch (e) { container.innerHTML = `<p class="text-red-400">Failed to load notifications</p>`; }
    },

    async markAllRead() {
        try {
            await api('api/admin/notifications.php?action=mark-read', 'POST', { mark_all: true });
            toast('All notifications marked as read', 'success');
            this.renderNotifications();
            this.loadNotifBadge();
        } catch (e) { }
    },

    async logout() {
        try { await api('api/auth.php?action=logout', 'POST'); } catch (e) { }
        this.user = null;
        window.location.hash = '#login';
    },

    render404() {
        return `
            <div class="min-h-screen flex items-center justify-center">
                <div class="text-center">
                    <h1 class="text-8xl font-black gradient-text mb-4">404</h1>
                    <p class="text-xl text-surface-400 mb-6">Page not found</p>
                    <a href="#dashboard" class="btn btn-primary">Go Home</a>
                </div>
            </div>`;
    }
};

// ============================================================
// API Helper
// ============================================================
async function api(url, method = 'GET', body = null) {
    const opts = { method, headers: { 'Content-Type': 'application/json' }, credentials: 'include' };
    if (body && method !== 'GET') opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    const data = await res.json();
    if (!res.ok && !data.success) throw new Error(data.message || 'Request failed');
    return data;
}

// ============================================================
// Toast
// ============================================================
function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const icons = { success: 'check-circle', error: 'x-circle', warning: 'alert-triangle', info: 'info' };
    const t = document.createElement('div');
    t.className = `toast toast-${type}`;
    t.innerHTML = `<i data-lucide="${icons[type] || 'info'}" class="w-5 h-5 shrink-0"></i><span class="text-sm font-medium">${message}</span>`;
    container.appendChild(t);
    if (window.lucide) lucide.createIcons();
    setTimeout(() => { t.classList.add('toast-exit'); setTimeout(() => t.remove(), 300); }, 4000);
}

// ============================================================
// Modal
// ============================================================
function openModal(content) {
    const overlay = document.getElementById('modal-overlay');
    const mc = document.getElementById('modal-content');
    mc.innerHTML = content;
    overlay.classList.remove('hidden');
    mc.classList.add('animate-scale-in');
    if (window.lucide) lucide.createIcons();
}

function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
}

// ============================================================
// Utilities
// ============================================================
function escHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function timeAgo(dt) {
    if (!dt) return '';
    const diff = (Date.now() - new Date(dt).getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
    return new Date(dt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function statusBadge(status) {
    const map = {
        'applied': 'badge-info', 'under_review': 'badge-warning', 'shortlisted': 'badge-primary',
        'selected': 'badge-success', 'rejected': 'badge-danger',
        'active': 'badge-success', 'closed': 'badge-danger', 'draft': 'badge-neutral',
        'full-time': 'badge-primary', 'part-time': 'badge-warning', 'internship': 'badge-success'
    };
    const label = (status || '').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    return `<span class="badge ${map[status] || 'badge-neutral'}">${label}</span>`;
}

function renderPagination(p, onPage) {
    if (!p || p.total_pages <= 1) return '';
    let html = '<div class="pagination mt-6 justify-center">';
    html += `<button class="page-btn" onclick="${onPage}(${p.page - 1})" ${p.page <= 1 ? 'disabled' : ''}><i data-lucide="chevron-left" class="w-4 h-4"></i></button>`;
    for (let i = 1; i <= Math.min(p.total_pages, 7); i++) {
        html += `<button class="page-btn ${i === p.page ? 'page-btn-active' : ''}" onclick="${onPage}(${i})">${i}</button>`;
    }
    html += `<button class="page-btn" onclick="${onPage}(${p.page + 1})" ${p.page >= p.total_pages ? 'disabled' : ''}><i data-lucide="chevron-right" class="w-4 h-4"></i></button>`;
    html += '</div>';
    return html;
}
