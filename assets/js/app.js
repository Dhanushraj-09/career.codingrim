/**
 * CODINGRIM CAREER - Main Application (SPA Router & Core)
 */

const App = {
    user: null,
    currentPage: '',

    async init() {
        // Check session
        await this.checkSession();

        // Listen for history changes (popstate)
        window.addEventListener('popstate', () => this.route());

        // Global click listener for internal links
        document.addEventListener('click', e => {
            const link = e.target.closest('a');
            if (link && link.getAttribute('href')?.startsWith('/') && !link.getAttribute('target')) {
                e.preventDefault();
                this.navigate(link.getAttribute('href'));
            }
        });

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
        // Get path from location.pathname
        let path = window.location.pathname;

        // Subdirectory support: If we're in /ctscareer/ (XAMPP), strip it
        const base = '/ctscareer';
        if (path.startsWith(base)) {
            path = path.substring(base.length);
        }

        // Remove trailing/leading slashes and get clean path
        path = path.replace(/^\/|\/$/g, '') || '';
        const [page, ...params] = path.split('/');

        if (!this.user && page !== 'login' && page !== '' && page !== 'jobs' && page !== 'job') {
            // Save current target for redirect after login
            localStorage.setItem('redirectAfterLogin', '/' + path);
            this.navigate('/login');
            return;
        }

        if (this.user && (page === 'login' || page === '')) {
            const home = this.user.role === 'admin' ? '/admin-dashboard' : '/dashboard';
            this.navigate(home);
            return;
        }

        this.currentPage = page;
        const app = document.getElementById('app');

        switch (page) {
            case '':
                if (!this.user) {
                    Landing.render();
                } else {
                    const home = this.user.role === 'admin' ? '/admin-dashboard' : '/dashboard';
                    this.navigate(home);
                }
                break;
            case 'login':
                if (params[0] === 'admin') {
                    Auth.renderLogin(app, 'admin');
                } else {
                    Auth.renderLogin(app);
                }
                break;
            case 'dashboard':
                this.renderWithLayout(app, () => StudentDashboard.render());
                break;
            case 'profile':
                this.renderWithLayout(app, () => StudentDashboard.renderProfile());
                break;
            case 'jobs':
                if (!this.user) {
                    this.renderPublicLayout(app, () => Jobs.renderList());
                } else {
                    this.renderWithLayout(app, () => Jobs.renderList());
                }
                break;
            case 'job':
                if (!this.user) {
                    // Public job detail (maybe limited)
                    this.renderPublicLayout(app, () => Jobs.renderDetail(params[0]));
                } else {
                    this.renderWithLayout(app, () => Jobs.renderDetail(params[0]));
                }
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
            case 'admin':
                this.navigate('/admin-dashboard');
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
            case 'admin-applications':
                this.renderWithLayout(app, () => Admin.renderApplications());
                break;
            case 'admin-job-applications':
                this.renderWithLayout(app, () => Admin.renderJobApplications(params[0]));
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
            case 'admin-admins':
                this.renderWithLayout(app, () => Admin.renderAdmins());
                break;
            default:
                app.innerHTML = this.render404();
        }

        // Update icons
        setTimeout(() => { if (window.lucide) lucide.createIcons(); }, 100);
    },

    renderPublicLayout(container, contentFn) {
        container.innerHTML = `
            <div class="min-h-screen bg-[#16213e] text-white font-sans">
                <!-- Simple Public Header -->
                <nav class="sticky top-0 z-[100] glass border-b border-blue-500/20 px-6 py-4">
                    <div class="max-w-7xl mx-auto flex items-center justify-between">
                        <div class="flex items-center gap-3 cursor-pointer" onclick="App.navigate('/')">
                            <img src="assets/img/logo.png?v=1.2" alt="Logo" class="w-8 h-8 object-contain">
                            <h1 class="font-bold text-lg gradient-text">CODINGRIM CAREER</h1>
                        </div>
                        <div class="flex items-center gap-4">
                            <a href="/login" class="btn btn-primary btn-sm px-6">Login to Apply</a>
                        </div>
                    </div>
                </nav>
                <div class="max-w-7xl mx-auto p-6" id="page-content"></div>
                <!-- Footer -->
                <footer class="py-12 px-6 border-t border-blue-500/20 mt-20">
                    <div class="max-w-7xl mx-auto text-center text-surface-500 text-sm">
                       © 2026 CODINGRIM CAREER .Developed by Codingrim Technology solutions.
                    </div>
                </footer>
            </div>
        `;
        const pageContent = document.getElementById('page-content');
        contentFn(pageContent);
    },

    renderWithLayout(container, contentFn) {
        const isAdmin = this.user?.role === 'admin';
        container.innerHTML = `
            <div class="sidebar-overlay" id="sidebar-overlay" onclick="App.toggleSidebar()"></div>
            <aside class="sidebar" id="sidebar">
                <div class="p-5 border-b border-surface-700/20">
                    <div class="flex items-center justify-center">
                        <img src="assets/img/logo.png?v=1.2" alt="Logo" class="${isAdmin ? 'w-32 h-16' : 'w-10 h-10'} object-contain">
                        ${isAdmin ? '' : `
                        <div>
                            <h1 class="text-lg font-bold gradient-text">CODINGRIM CAREER</h1>
                            <p class="text-xs text-blue-200/60">Career Portal</p>
                        </div>
                        `}
                    </div>
                </div>
                <nav class="p-4 flex flex-col gap-1">
                    ${isAdmin ? this.adminNav() : this.studentNav()}
                </nav>
                <div class="absolute bottom-0 left-0 right-0 p-4 border-t border-surface-700/20">
                    <div class="flex items-center gap-3 mb-3">
                        <div class="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center text-sm font-bold text-white">
                            ${(this.user?.name || this.user?.email || '?')[0].toUpperCase()}
                        </div>
                        <div class="flex-1 min-w-0">
                            <p class="text-sm font-medium text-blue-100 truncate">${this.user?.name || 'User'}</p>
                            <p class="text-xs text-surface-500 truncate">${this.user?.email || ''}</p>
                        </div>
                    </div>
                    <button onclick="App.logout()" class="btn btn-ghost w-full text-sm">
                        <i data-lucide="log-out" class="w-4 h-4"></i> Sign Out
                    </button>
                </div>
            </aside>
            <main class="main-content">
                <header class="sticky top-0 z-50 glass border-b border-blue-500/20 px-6 py-4 flex items-center">
                    <button onclick="App.toggleSidebar()" class="mobile-menu-btn btn btn-ghost p-2 lg:hidden">
                        <i data-lucide="menu" class="w-5 h-5"></i>
                    </button>
                    <div class="flex-1"></div>
                    <div class="flex items-center gap-3">
                        ${isAdmin ? `
                            <div class="dropdown-container">
                                <button onclick="App.toggleQuickAction(event)" class="btn btn-ghost p-2 relative text-blue-200/60 hover:text-white" title="Quick Actions">
                                    <i data-lucide="plus" class="w-5 h-5"></i>
                                </button>
                                <div id="quick-action-dropdown" class="dropdown-menu">
                                    <div class="px-4 py-2 border-b border-white/5 mb-1">
                                        <p class="text-[10px] font-bold text-surface-500 uppercase tracking-widest">Quick Actions</p>
                                    </div>
                                    <a href="#" onclick="Admin.showJobForm(); App.toggleQuickAction(); return false;" class="dropdown-item">
                                        <i data-lucide="briefcase"></i> Add New Job
                                    </a>
                                    <a href="#" onclick="Admin.showStudentForm(); App.toggleQuickAction(); return false;" class="dropdown-item">
                                        <i data-lucide="users"></i> Add New Student
                                    </a>
                                    <a href="#" onclick="Admin.showQuizForm(); App.toggleQuickAction(); return false;" class="dropdown-item">
                                        <i data-lucide="brain"></i> Add New Quiz
                                    </a>
                                </div>
                            </div>
                        ` : ''}
                        <a href="/notifications" class="btn btn-ghost p-2 relative" onclick="App.navigate('/notifications'); return false;">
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
            if (href === '/' + this.currentPage) {
                link.classList.add('nav-link-active');
            }
        });

        const pageContent = document.getElementById('page-content');
        contentFn(pageContent);

        this.loadNotifBadge();
    },

    studentNav() {
        return `
            <a href="/dashboard" class="nav-link"><i data-lucide="layout-dashboard" class="w-5 h-5"></i> Dashboard</a>
            <a href="/profile" class="nav-link"><i data-lucide="user" class="w-5 h-5"></i> My Profile</a>
            <a href="/jobs" class="nav-link"><i data-lucide="briefcase" class="w-5 h-5"></i> Job Portal</a>
            <a href="/my-applications" class="nav-link"><i data-lucide="file-text" class="w-5 h-5"></i> My Applications</a>
            <a href="/my-quizzes" class="nav-link"><i data-lucide="brain" class="w-5 h-5"></i> Assessments</a>
            <a href="/ai-coach" class="nav-link"><i data-lucide="sparkles" class="w-5 h-5"></i> AI Coach</a>
            <a href="/notifications" class="nav-link"><i data-lucide="bell" class="w-5 h-5"></i> Notifications</a>
        `;
    },

    adminNav() {
        return `
            <a href="/admin-dashboard" class="nav-link"><i data-lucide="layout-dashboard" class="w-5 h-5"></i> Dashboard</a>
            <a href="/admin-students" class="nav-link"><i data-lucide="users" class="w-5 h-5"></i> Students</a>
            <a href="/admin-jobs" class="nav-link"><i data-lucide="briefcase" class="w-5 h-5"></i> Jobs</a>
            <a href="/admin-applications" class="nav-link"><i data-lucide="file-check" class="w-5 h-5"></i> Applications</a>
            <a href="/admin-quizzes" class="nav-link"><i data-lucide="brain" class="w-5 h-5"></i> Quizzes</a>
            <a href="/admin-notifications" class="nav-link"><i data-lucide="send" class="w-5 h-5"></i> Notifications</a>
            <a href="/admin-templates" class="nav-link"><i data-lucide="mail" class="w-5 h-5"></i> Email Templates</a>
            <a href="/admin-admins" class="nav-link"><i data-lucide="shield-check" class="w-5 h-5"></i> Admins</a>
        `;
    },

    toggleQuickAction(e) {
        if (e) e.stopPropagation();
        const drop = document.getElementById('quick-action-dropdown');
        if (drop) {
            drop.classList.toggle('show');
            // Close on click outside
            const closer = (ev) => {
                if (!drop.contains(ev.target)) {
                    drop.classList.remove('show');
                    document.removeEventListener('click', closer);
                }
            };
            if (drop.classList.contains('show')) {
                setTimeout(() => document.addEventListener('click', closer), 0);
            }
        }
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
                            <div class="card card-hover relative group ${!n.is_read ? 'notif-card-unread' : 'opacity-60'} animate-fade-in" 
                                 onclick="App.viewNotification(${n.id}, \`${escHtml(n.title)}\`, \`${escHtml(n.message)}\`)">
                                ${n.is_broadcast && App.user.role !== 'admin' ? '' : `
                                    <button onclick="App.deleteUserNotification(${n.id}, event)" 
                                            class="absolute top-3 right-3 p-2 rounded-lg text-surface-500 hover:text-red-400 hover:bg-red-500/10 transition-colors z-10 opacity-0 group-hover:opacity-100" 
                                            title="Delete Notification">
                                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                                    </button>
                                `}
                                <div class="flex items-start gap-4">
                                    <div class="w-10 h-10 rounded-lg flex items-center justify-center ${n.type === 'success' ? 'bg-green-500/15 text-green-400' :
                    n.type === 'warning' ? 'bg-yellow-500/15 text-yellow-400' :
                        n.type === 'alert' ? 'bg-red-500/15 text-red-400' :
                            'bg-blue-500/15 text-blue-400'
                }">
                                        <i data-lucide="${n.type === 'success' ? 'check-circle' : n.type === 'warning' ? 'alert-triangle' : n.type === 'alert' ? 'x-circle' : 'info'}" class="w-5 h-5"></i>
                                    </div>
                                    <div class="flex-1 pr-8">
                                        <div class="flex items-start justify-between">
                                            <h4 class="text-sm font-semibold text-blue-100">${escHtml(n.title)}</h4>
                                            ${!n.is_read ? '<span class="w-2 h-2 rounded-full bg-accent-500"></span>' : ''}
                                        </div>
                                        <p class="text-sm text-blue-200/60 mt-1 line-clamp-1">${escHtml(n.message)}</p>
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

    async viewNotification(id, title, message) {
        openModal(`
            <div class="p-6">
                <div class="flex items-center gap-3 mb-4">
                    <div class="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center text-white">
                        <i data-lucide="bell" class="w-5 h-5"></i>
                    </div>
                    <h3 class="text-xl font-bold text-white">${title}</h3>
                </div>
                <div class="bg-[#0a0f1d] p-5 rounded-xl border border-blue-500/10 mb-6">
                    <p class="text-blue-100 leading-relaxed whitespace-pre-wrap">${message}</p>
                </div>
                <div class="flex justify-end">
                    <button onclick="closeModal()" class="btn btn-primary px-8">Close</button>
                </div>
            </div>
        `);

        try {
            await api('api/admin/notifications.php?action=mark-read', 'POST', { notification_id: id });
            this.loadNotifBadge();
            // Refresh the current view if we are on the notifications page
            if (location.pathname.includes('/notifications')) {
                const cards = document.querySelectorAll('.card');
                cards.forEach(c => {
                    if (c.getAttribute('onclick')?.includes(`App.viewNotification(${id}`)) {
                        c.classList.remove('notif-card-unread');
                        c.classList.add('opacity-60');
                        c.querySelector('.bg-accent-500')?.remove();
                    }
                });
            }
        } catch (e) { }
    },

    async deleteUserNotification(id, e) {
        if (e) e.stopPropagation();
        if (!confirm('Delete this notification?')) return;
        try {
            await api('api/admin/notifications.php?action=delete', 'POST', { id });
            toast('Notification deleted', 'success');
            this.renderNotifications();
            this.loadNotifBadge();
        } catch (e) { toast(e.message, 'error'); }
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
        this.navigate('/login');
    },

    navigate(path) {
        // Subdirectory support: If we're in /ctscareer/ (XAMPP), prepend it
        const base = '/ctscareer';
        const fullPath = (path.startsWith('/') && !path.startsWith(base)) ? base + path : path;

        history.pushState(null, null, fullPath);
        this.route();
    },

    render404() {
        return `
            <div class="min-h-screen flex items-center justify-center">
                <div class="text-center">
                    <h1 class="text-8xl font-black gradient-text mb-4">404</h1>
                    <p class="text-xl text-blue-200/60 mb-6">Page not found</p>
                    <a href="/dashboard" class="btn btn-primary" onclick="App.navigate('/dashboard'); return false;">Go Home</a>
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
