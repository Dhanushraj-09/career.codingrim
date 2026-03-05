/**
 * FXI Global Career - Admin Panel
 */
const Admin = {
    // ====================== DASHBOARD ======================
    async renderDashboard() {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api('api/admin/dashboard.php?action=stats');
            const s = res.stats;
            const activity = res.recent_activity || [];
            c.innerHTML = `
                <div class="mb-6 animate-fade-in"><h1 class="text-2xl font-bold text-surface-100">Admin Dashboard</h1><p class="text-surface-400 mt-1">Overview of your platform</p></div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    ${this.statCard('users', 'Users', s.total_students, 'Total students', 'primary')}
                    ${this.statCard('briefcase', 'Jobs', s.total_jobs, `${s.active_jobs || 0} active`, 'green')}
                    ${this.statCard('file-text', 'Applications', s.total_applications, `${s.pending_applications || 0} pending`, 'yellow')}
                    ${this.statCard('brain', 'Quiz Attempts', s.total_quiz_attempts, `${Math.round(s.avg_quiz_score || 0)}% avg`, 'accent')}
                </div>
                <div class="grid grid-cols-1 lg:grid-cols-5 gap-3 mb-8">${[{ l: 'Applied', v: s.applied || 0, cl: 'blue' }, { l: 'Under Review', v: s.under_review || 0, cl: 'yellow' }, { l: 'Shortlisted', v: s.shortlisted || 0, cl: 'purple' }, { l: 'Selected', v: s.selected || 0, cl: 'green' }, { l: 'Rejected', v: s.rejected || 0, cl: 'red' }]
                    .map(i => `<div class="card p-4 text-center"><div class="text-2xl font-bold text-${i.cl}-400">${i.v}</div><div class="text-xs text-surface-400 mt-1">${i.l}</div></div>`).join('')
                }</div>
                <div class="card animate-fade-in"><h3 class="text-lg font-semibold text-surface-200 mb-4">Recent Activity</h3>
                    ${activity.length === 0 ? '<p class="text-surface-400 text-sm">No recent activity</p>' : `
                    <div class="space-y-3">${activity.map(a => `
                        <div class="flex items-center gap-3 p-3 rounded-lg bg-surface-900/30"><div class="w-8 h-8 rounded-lg bg-primary-500/15 flex items-center justify-center"><i data-lucide="${a.icon || 'activity'}" class="w-4 h-4 text-primary-400"></i></div><div class="flex-1"><p class="text-sm text-surface-300">${escHtml(a.message)}</p><p class="text-xs text-surface-500">${timeAgo(a.created_at)}</p></div></div>
                    `).join('')}</div>`}
                </div>`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    statCard(icon, title, value, sub, color) {
        return `<div class="card stat-card animate-slide-up"><div class="flex items-center justify-between mb-3"><div class="stat-icon bg-${color}-500/15 text-${color}-400"><i data-lucide="${icon}" class="w-5 h-5"></i></div></div><div class="stat-value text-surface-100">${value || 0}</div><div class="stat-label">${title}</div><p class="text-xs text-surface-500 mt-1">${sub}</p></div>`;
    },

    // ====================== STUDENTS ======================
    async renderStudents(page = 1) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/admin/students.php?action=list&page=${page}`);
            const students = res.students || [];
            c.innerHTML = `
                <div class="flex items-center justify-between mb-6"><div><h1 class="text-2xl font-bold text-surface-100">Students</h1><p class="text-surface-400 mt-1">Manage student accounts</p></div></div>
                ${students.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">👥</div><p class="empty-state-title">No students yet</p></div>' : `
                <div class="card overflow-x-auto"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Applications</th><th>Quizzes</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead><tbody>
                    ${students.map(s => `<tr>
                        <td class="font-medium text-surface-200">${escHtml(s.name || '—')}</td>
                        <td class="text-surface-400">${escHtml(s.email)}</td>
                        <td>${s.application_count || 0}</td>
                        <td>${s.quiz_count || 0}</td>
                        <td><span class="badge ${s.is_blocked ? 'badge-danger' : 'badge-success'}">${s.is_blocked ? 'Blocked' : 'Active'}</span></td>
                        <td class="text-surface-500 text-sm">${timeAgo(s.created_at)}</td>
                        <td><div class="flex gap-1">
                            <button onclick="Admin.viewStudent(${s.id})" class="btn btn-ghost btn-sm">View</button>
                            <button onclick="Admin.toggleBlock(${s.id},${s.is_blocked})" class="btn btn-ghost btn-sm ${s.is_blocked ? 'text-green-400' : 'text-red-400'}">${s.is_blocked ? 'Unblock' : 'Block'}</button>
                        </div></td>
                    </tr>`).join('')}
                </tbody></table></div>
                ${renderPagination(res.pagination, 'Admin.renderStudents')}`}`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    viewStudent(id) { window.location.hash = `#admin-student/${id}`; },

    async renderStudentDetail(id) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/admin/students.php?action=detail&id=${id}`);
            const s = res.student;
            c.innerHTML = `
            <a href="#admin-students" class="btn btn-ghost btn-sm mb-4"><i data-lucide="arrow-left" class="w-4 h-4"></i> Back</a>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Left Sidebar: Basic Info & Resume -->
                <div class="space-y-4">
                    <div class="card animate-slide-up">
                        <div class="text-center">
                            <div class="w-16 h-16 rounded-full gradient-primary flex items-center justify-center text-2xl font-bold text-white mx-auto mb-3">
                                ${(s.name || s.email || '?')[0].toUpperCase()}
                            </div>
                            <h3 class="text-lg font-semibold text-surface-200">${escHtml(s.name || '—')}</h3>
                            <p class="text-sm text-surface-400">${escHtml(s.email)}</p>
                            <span class="badge ${s.is_blocked ? 'badge-danger' : 'badge-success'} mt-2">${s.is_blocked ? 'Blocked' : 'Active'}</span>
                        </div>
                        <hr class="my-4 border-surface-700/50">
                        <div class="space-y-2 text-sm">
                            ${s.phone ? `<p class="text-surface-400 flex items-center gap-2"><i data-lucide="phone" class="w-4 h-4"></i> ${escHtml(s.phone)}</p>` : ''}
                            <p class="text-surface-400 flex items-center gap-2"><i data-lucide="calendar" class="w-4 h-4"></i> Joined ${timeAgo(s.created_at)}</p>
                            ${s.location ? `<p class="text-surface-400 flex items-center gap-2"><i data-lucide="map-pin" class="w-4 h-4"></i> ${escHtml(s.location)}</p>` : ''}
                        </div>
                        <div class="flex flex-wrap gap-2 mt-4">
                            ${s.linkedin_url ? `<a href="${escHtml(s.linkedin_url)}" target="_blank" class="p-2 rounded-lg bg-surface-900 border border-surface-700 hover:border-primary-500 transition-colors" title="LinkedIn"><i data-lucide="linkedin" class="w-4 h-4"></i></a>` : ''}
                            ${s.github_url ? `<a href="${escHtml(s.github_url)}" target="_blank" class="p-2 rounded-lg bg-surface-900 border border-surface-700 hover:border-primary-500 transition-colors" title="GitHub"><i data-lucide="github" class="w-4 h-4"></i></a>` : ''}
                            ${s.portfolio_url ? `<a href="${escHtml(s.portfolio_url)}" target="_blank" class="p-2 rounded-lg bg-surface-900 border border-surface-700 hover:border-primary-500 transition-colors" title="Portfolio"><i data-lucide="globe" class="w-4 h-4"></i></a>` : ''}
                        </div>
                        <div class="flex gap-2 mt-6">
                            <button onclick="Admin.toggleBlock(${s.id},${s.is_blocked})" class="btn ${s.is_blocked ? 'btn-primary' : 'btn-danger'} btn-sm flex-1">${s.is_blocked ? 'Unblock' : 'Block'}</button>
                            <button onclick="Admin.deleteStudent(${s.id})" class="btn btn-ghost btn-sm text-red-400">Delete</button>
                        </div>
                    </div>

                    ${s.resume_url ? `
                        <div class="card bg-primary-500/5 border-primary-500/20">
                            <h3 class="font-semibold text-surface-200 mb-3 flex items-center gap-2"><i data-lucide="file-text" class="w-4 h-4 text-primary-400"></i> Resume</h3>
                            <a href="${s.resume_url}" target="_blank" class="btn btn-primary w-full flex items-center justify-center gap-2">
                                <i data-lucide="download" class="w-4 h-4"></i> View / Download
                            </a>
                        </div>
                    ` : `
                        <div class="card border-dashed border-2 border-surface-700">
                             <p class="text-xs text-center text-surface-500">No resume uploaded Yet</p>
                        </div>
                    `}
                </div>

                <!-- Right Column: Profile Full Details -->
                <div class="lg:col-span-2 space-y-6">
                    <div class="card">
                        <h3 class="font-semibold text-surface-200 mb-4 flex items-center gap-2"><i data-lucide="briefcase" class="w-5 h-5 text-primary-400"></i> Professional Profile</h3>
                        ${s.summary ? `<div class="mb-6"><p class="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-2">Summary</p><p class="text-sm text-surface-400 leading-relaxed">${escHtml(s.summary)}</p></div>` : ''}
                        
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <p class="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-2">Skills</p>
                                <div class="flex flex-wrap gap-2">
                                    ${(s.skills || []).length > 0 ? (s.skills || []).map(skill => `<span class="chip">${escHtml(skill)}</span>`).join('') : '<p class="text-xs text-surface-500 italic">No skills listed</p>'}
                                </div>
                            </div>
                            <div>
                                <p class="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-2">Education</p>
                                <div class="space-y-2">
                                    ${(s.education || []).length > 0 ? (s.education || []).map(edu => `<div class="text-sm"><p class="text-surface-200">${escHtml(edu.degree)}</p><p class="text-xs text-surface-400">${escHtml(edu.institution)} • ${escHtml(edu.year)}</p></div>`).join('') : '<p class="text-xs text-surface-500 italic">No education details</p>'}
                                </div>
                            </div>
                        </div>

                        ${(s.projects || []).length > 0 ? `
                            <div class="mt-6">
                                <p class="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-3">Projects</p>
                                <div class="space-y-3">
                                    ${(s.projects || []).map(p => `<div class="p-3 rounded-xl bg-surface-900/50 border border-surface-800"><p class="text-sm font-semibold text-surface-200">${escHtml(p.name)}</p><p class="text-xs text-surface-400 mt-1">${escHtml(p.description)}</p></div>`).join('')}
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="card">
                        <h3 class="font-semibold text-surface-200 mb-3">Job Applications</h3>
                        ${(s.applications || []).length === 0 ? '<p class="text-surface-400 text-sm">No applications</p>' : `<div class="space-y-2">${(s.applications || []).map(a => `<div class="flex items-center justify-between p-3 rounded-lg bg-surface-900/30"><div><p class="font-medium text-surface-200 text-sm">${escHtml(a.job_title)}</p><p class="text-xs text-surface-500">${escHtml(a.company)}</p></div><div class="flex items-center gap-2"><select onchange="Admin.updateAppStatus(${a.id},this.value)" class="form-input text-xs py-1 px-2 w-auto">${['applied', 'under_review', 'shortlisted', 'selected', 'rejected'].map(st => `<option value="${st}" ${a.status === st ? 'selected' : ''}>${st.replace(/_/g, ' ')}</option>`).join('')}</select></div></div>`).join('')}</div>`}
                    </div>

                    <div class="card">
                        <h3 class="font-semibold text-surface-200 mb-3">Quiz Attempts</h3>
                        ${(s.quiz_attempts || []).length === 0 ? '<p class="text-surface-400 text-sm">No attempts</p>' : `<div class="space-y-2">${(s.quiz_attempts || []).map(q => `<div class="flex items-center justify-between p-3 rounded-lg bg-surface-900/30"><div><p class="font-medium text-surface-200 text-sm">${escHtml(q.quiz_title)}</p><p class="text-xs text-surface-500">${timeAgo(q.completed_at)}</p></div><span class="badge ${q.passed ? 'badge-success' : 'badge-danger'}">${q.score}%</span></div>`).join('')}</div>`}
                    </div>
                </div>
            </div>`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    async toggleBlock(id, currentlyBlocked) {
        const action = currentlyBlocked ? 'unblock' : 'block';
        try { await api(`api/admin/students.php?action=${action}`, 'POST', { id }); toast(`Student ${action}ed`, 'success'); App.route(); } catch (e) { toast(e.message, 'error'); }
    },

    async deleteStudent(id) {
        if (!confirm('Permanently delete this student?')) return;
        try { await api('api/admin/students.php?action=delete', 'POST', { id }); toast('Student deleted', 'success'); window.location.hash = '#admin-students'; } catch (e) { toast(e.message, 'error'); }
    },

    async updateAppStatus(appId, status) {
        try { await api('api/admin/students.php?action=update-status', 'POST', { application_id: appId, status }); toast('Status updated', 'success'); } catch (e) { toast(e.message, 'error'); }
    },

    // ====================== JOBS ======================
    async renderJobs(page = 1) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/admin/jobs.php?action=list&page=${page}`);
            const jobs = res.jobs || [];
            c.innerHTML = `
                <div class="flex items-center justify-between mb-6"><div><h1 class="text-2xl font-bold text-surface-100">Jobs</h1><p class="text-surface-400 mt-1">Manage job postings</p></div><button onclick="Admin.showJobForm()" class="btn btn-primary"><i data-lucide="plus" class="w-4 h-4"></i> New Job</button></div>
                ${jobs.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">💼</div><p class="empty-state-title">No jobs yet</p></div>' : `
                <div class="card overflow-x-auto"><table class="data-table"><thead><tr><th>Title</th><th>Company</th><th>Type</th><th>Status</th><th>Apps</th><th>Actions</th></tr></thead><tbody>
                    ${jobs.map(j => `<tr><td class="font-medium text-surface-200">${escHtml(j.title)}</td><td>${escHtml(j.company)}</td><td>${statusBadge(j.type)}</td><td>${statusBadge(j.status)}</td><td>${j.application_count || 0}</td><td><div class="flex gap-1"><button onclick="Admin.showJobForm(${j.id})" class="btn btn-ghost btn-sm">Edit</button><button onclick="Admin.deleteJob(${j.id})" class="btn btn-ghost btn-sm text-red-400">Delete</button></div></td></tr>`).join('')}
                </tbody></table></div>
                ${renderPagination(res.pagination, 'Admin.renderJobs')}`}`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    async showJobForm(id) {
        let job = { title: '', company: '', type: 'full-time', location: '', salary_range: '', description: '', requirements: '', responsibilities: '', status: 'active', quiz_id: '' };
        if (id) { try { const r = await api(`api/admin/jobs.php?action=list&id=${id}`); const found = (r.jobs || []).find(j => j.id == id); if (found) job = found; } catch (e) { } }
        openModal(`<div class="p-6 max-h-[80vh] overflow-y-auto"><h3 class="text-lg font-bold text-surface-100 mb-4">${id ? 'Edit' : 'New'} Job</h3>
            <div class="space-y-3">
                <div class="grid grid-cols-2 gap-3"><div><label class="form-label">Title</label><input type="text" id="jf-title" class="form-input" value="${escHtml(job.title)}"></div><div><label class="form-label">Company</label><input type="text" id="jf-company" class="form-input" value="${escHtml(job.company)}"></div></div>
                <div class="grid grid-cols-3 gap-3"><div><label class="form-label">Type</label><select id="jf-type" class="form-input"><option value="full-time" ${job.type === 'full-time' ? 'selected' : ''}>Full-time</option><option value="part-time" ${job.type === 'part-time' ? 'selected' : ''}>Part-time</option><option value="internship" ${job.type === 'internship' ? 'selected' : ''}>Internship</option></select></div><div><label class="form-label">Location</label><input type="text" id="jf-location" class="form-input" value="${escHtml(job.location || '')}"></div><div><label class="form-label">Salary</label><input type="text" id="jf-salary" class="form-input" value="${escHtml(job.salary_range || '')}"></div></div>
                <div><label class="form-label">Description</label><textarea id="jf-desc" class="form-input" rows="3">${escHtml(job.description || '')}</textarea></div>
                <div><label class="form-label">Requirements</label><textarea id="jf-req" class="form-input" rows="2">${escHtml(job.requirements || '')}</textarea></div>
                <div class="grid grid-cols-2 gap-3"><div><label class="form-label">Status</label><select id="jf-status" class="form-input"><option value="active" ${job.status === 'active' ? 'selected' : ''}>Active</option><option value="closed" ${job.status === 'closed' ? 'selected' : ''}>Closed</option><option value="draft" ${job.status === 'draft' ? 'selected' : ''}>Draft</option></select></div><div><label class="form-label">Quiz ID (optional)</label><input type="number" id="jf-quiz" class="form-input" value="${job.quiz_id || ''}"></div></div>
                <div class="flex gap-2">
                    <button onclick="Admin.saveJob(${id || 0})" class="btn btn-primary flex-1">${id ? 'Update' : 'Create'} Job</button>
                    <button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
                </div>
            </div></div>`);
    },

    async saveJob(id) {
        const data = { title: document.getElementById('jf-title').value, company: document.getElementById('jf-company').value, type: document.getElementById('jf-type').value, location: document.getElementById('jf-location').value, salary_range: document.getElementById('jf-salary').value, description: document.getElementById('jf-desc').value, requirements: document.getElementById('jf-req').value, status: document.getElementById('jf-status').value, quiz_id: document.getElementById('jf-quiz').value || null };
        try {
            if (id) { data.id = id; await api('api/admin/jobs.php?action=update', 'POST', data); }
            else { await api('api/admin/jobs.php?action=create', 'POST', data); }
            closeModal(); toast(`Job ${id ? 'updated' : 'created'}!`, 'success'); this.renderJobs();
        } catch (e) { toast(e.message, 'error'); }
    },

    async deleteJob(id) {
        if (!confirm('Delete this job?')) return;
        try { await api('api/admin/jobs.php?action=delete', 'POST', { id }); toast('Job deleted', 'success'); this.renderJobs(); } catch (e) { toast(e.message, 'error'); }
    },

    // ====================== QUIZZES ======================
    async renderQuizzes(page = 1) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/admin/quizzes.php?action=list&page=${page}`);
            const quizzes = res.quizzes || [];
            c.innerHTML = `
                <div class="flex items-center justify-between mb-6"><div><h1 class="text-2xl font-bold text-surface-100">Quizzes</h1><p class="text-surface-400 mt-1">Manage assessments</p></div><button onclick="Admin.showQuizForm()" class="btn btn-primary"><i data-lucide="plus" class="w-4 h-4"></i> New Quiz</button></div>
                ${quizzes.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">📝</div><p class="empty-state-title">No quizzes yet</p></div>' : `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${quizzes.map((q, i) => `
                    <div class="card card-hover animate-slide-up stagger-${Math.min(i + 1, 6)}"><div class="flex items-center justify-between mb-2"><h3 class="font-semibold text-surface-200"><span class="px-2 py-0.5 rounded bg-primary-500/10 text-primary-400 text-xs font-mono mr-2">ID: ${q.id}</span> ${escHtml(q.title)}</h3><span class="badge ${q.is_active ? 'badge-success' : 'badge-danger'}">${q.is_active ? 'Active' : 'Inactive'}</span></div>
                    <p class="text-sm text-surface-400 mb-3">${q.total_questions || 0} questions • ${q.duration_minutes || 30} min • ${q.passing_score || 60}% to pass</p>
                    <div class="flex gap-2"><button onclick="Admin.showQuizForm(${q.id})" class="btn btn-secondary btn-sm flex-1">Edit</button><button onclick="Admin.deleteQuiz(${q.id})" class="btn btn-ghost btn-sm text-red-400">Delete</button></div></div>
                `).join('')}</div>`}`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    async showQuizForm(id) {
        let quiz = { title: '', description: '', duration_minutes: 30, passing_score: 60, is_active: true, questions: [] };
        if (id) { try { const r = await api(`api/admin/quizzes.php?action=detail&id=${id}`); quiz = r.quiz; } catch (e) { } }
        this._editQuiz = quiz;
        this._editQuiz.questions = quiz.questions || [];
        openModal(`<div class="p-6 max-h-[80vh] overflow-y-auto">
            <div class="flex items-center justify-between mb-4">
                <h3 class="text-xl font-bold text-surface-100">${id ? 'Edit Quiz' : 'New Quiz'}</h3>
                ${id ? `<div class="flex items-center gap-2 bg-primary-500/10 border border-primary-500/20 px-3 py-1.5 rounded-xl">
                    <span class="text-xs font-semibold text-primary-400 uppercase tracking-wider">Quiz ID:</span>
                    <span class="text-lg font-mono font-bold text-primary-300">#${id}</span>
                    <button onclick="navigator.clipboard.writeText('${id}'); toast('ID Copied!', 'success')" class="p-1.5 hover:bg-primary-500/20 rounded-lg text-primary-400 transition-colors" title="Copy ID">
                        <i data-lucide="copy" class="w-4 h-4"></i>
                    </button>
                </div>` : ''}
            </div>
            <div class="space-y-4">
                <div><label class="form-label">Title</label><input type="text" id="qf-title" class="form-input" value="${escHtml(quiz.title)}"></div>
                <div><label class="form-label">Description</label><textarea id="qf-desc" class="form-input" rows="2">${escHtml(quiz.description || '')}</textarea></div>
                <div class="grid grid-cols-3 gap-3"><div><label class="form-label">Duration (min)</label><input type="number" id="qf-dur" class="form-input" value="${quiz.duration_minutes}"></div><div><label class="form-label">Pass Score (%)</label><input type="number" id="qf-pass" class="form-input" value="${quiz.passing_score}"></div><div><label class="form-label">Active</label><select id="qf-active" class="form-input"><option value="1" ${quiz.is_active ? 'selected' : ''}>Yes</option><option value="0" ${!quiz.is_active ? 'selected' : ''}>No</option></select></div></div>
                
                <div class="card bg-primary-500/5 border-primary-500/20 mt-4 p-4">
                    <h4 class="text-sm font-semibold text-primary-400 mb-3 flex items-center gap-2"><i data-lucide="sparkles" class="w-4 h-4"></i> AI Quiz Generator</h4>
                    <div class="flex gap-2">
                        <input type="text" id="ai-q-topic" class="form-input flex-1" placeholder="Topic (e.g. PHP Basics)">
                        <input type="number" id="ai-q-count" class="form-input w-16" value="5" min="1" max="20">
                        <button onclick="Admin.generateWithAI()" id="ai-gen-btn" class="btn btn-primary btn-sm px-4">Generate</button>
                    </div>
                    <p class="text-[10px] text-surface-500 mt-2">AI will generate questions, options, and correct answers automatically.</p>
                </div>
                <hr class="border-surface-700/50">
                <div class="flex items-center justify-between mb-2">
                    <h4 class="font-semibold text-surface-200">Questions</h4>
                </div>
                <div id="qf-questions">${this._editQuiz.questions.map((q, i) => this.renderQuestionField(q, i)).join('')}</div>
                <button onclick="Admin.addQuestion()" class="btn btn-secondary btn-sm w-full"><i data-lucide="plus" class="w-4 h-4"></i> Add Single Question</button>
                <div class="flex gap-2 mt-4">
                    <button onclick="Admin.saveQuiz(${id || 0})" class="btn btn-primary flex-1">${id ? 'Update' : 'Create'} Quiz</button>
                    <button onclick="closeModal()" class="btn btn-ghost font-medium">Cancel</button>
                </div>
            </div></div>`);
        if (window.lucide) lucide.createIcons();
    },

    _editQuiz: null,

    renderQuestionField(q, idx) {
        return `<div class="p-3 rounded-lg bg-surface-900/50 mb-2" id="qfield-${idx}">
            <div class="flex justify-between mb-2"><span class="text-sm font-medium text-surface-300">Q${idx + 1}</span><button onclick="document.getElementById('qfield-${idx}').remove()" class="text-red-400 text-xs">Remove</button></div>
            <input type="text" class="form-input mb-2 qf-q" placeholder="Question text" value="${escHtml(q.question || '')}">
            <div class="grid grid-cols-2 gap-2">${(q.options || ['', '', '', '']).map((o, oi) => `<input type="text" class="form-input text-sm qf-opt-${idx}" placeholder="Option ${oi + 1}" value="${escHtml(o)}">`).join('')}</div>
            <div class="mt-2"><label class="form-label text-xs">Correct Answer (0-3)</label><input type="number" class="form-input text-sm qf-correct" value="${q.correct_answer !== undefined ? q.correct_answer : 0}" min="0" max="3"></div>
        </div>`;
    },

    addQuestion() {
        const container = document.getElementById('qf-questions');
        const idx = container.children.length;
        const div = document.createElement('div');
        div.innerHTML = this.renderQuestionField({}, idx);
        container.appendChild(div.firstChild);
    },

    addQuestion() {
        const container = document.getElementById('qf-questions');
        const idx = container.children.length;
        const div = document.createElement('div');
        div.innerHTML = this.renderQuestionField({}, idx);
        container.appendChild(div.firstChild);
    },

    async generateWithAI() {
        const topic = document.getElementById('ai-q-topic').value.trim();
        const count = parseInt(document.getElementById('ai-q-count').value || 5);
        const btn = document.getElementById('ai-gen-btn');

        if (!topic) return toast('Please enter a topic', 'error');

        btn.disabled = true;
        btn.innerHTML = '<div class="spinner spinner-xs"></div>';

        try {
            const res = await api('api/ai-coach.php?action=generate-quiz', 'POST', { topic, count });
            const container = document.getElementById('qf-questions');

            // Append generated questions
            res.questions.forEach(q => {
                const idx = container.children.length;
                const div = document.createElement('div');
                div.innerHTML = this.renderQuestionField(q, idx);
                container.appendChild(div.firstChild);
            });

            toast(`Generated ${res.questions.length} questions for "${topic}"`, 'success');
            if (window.lucide) lucide.createIcons();
        } catch (e) {
            toast(e.message || 'AI Generation failed', 'error');
        } finally {
            btn.disabled = false;
            btn.innerHTML = 'Generate';
        }
    },

    async saveQuiz(id) {
        const qFields = document.querySelectorAll('[id^="qfield-"]');
        const questions = Array.from(qFields).map((el, i) => {
            const q = el.querySelector('.qf-q')?.value || '';
            const opts = Array.from(el.querySelectorAll(`[class*="qf-opt"]`)).map(o => o.value);
            const correct = parseInt(el.querySelector('.qf-correct')?.value || 0);
            return { question: q, options: opts, correct: correct };
        });
        const data = {
            title: document.getElementById('qf-title').value,
            description: document.getElementById('qf-desc').value,
            duration_minutes: parseInt(document.getElementById('qf-dur').value),
            passing_score: parseInt(document.getElementById('qf-pass').value),
            is_active: document.getElementById('qf-active').value === '1',
            questions
        };
        try {
            if (id) {
                data.id = id;
                await api('api/admin/quizzes.php?action=update', 'POST', data);
                toast(`Quiz updated!`, 'success');
            } else {
                const res = await api('api/admin/quizzes.php?action=create', 'POST', data);
                toast(`Quiz created! (ID: ${res.quiz_id})`, 'success');
            }
            closeModal();
            this.renderQuizzes();
        } catch (e) { toast(e.message, 'error'); }
    },

    async deleteQuiz(id) {
        if (!confirm('Delete this quiz?')) return;
        try { await api('api/admin/quizzes.php?action=delete', 'POST', { id }); toast('Quiz deleted', 'success'); this.renderQuizzes(); } catch (e) { toast(e.message, 'error'); }
    },

    // ====================== NOTIFICATIONS ======================
    async renderNotifications() {
        const c = document.getElementById('page-content');
        c.innerHTML = `
            <div class="mb-6"><h1 class="text-2xl font-bold text-surface-100">Send Notifications</h1><p class="text-surface-400 mt-1">Communicate with students</p></div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div class="card animate-slide-up"><h3 class="font-semibold text-surface-200 mb-4">Send to Student</h3>
                    <div class="space-y-3"><div><label class="form-label">Student Email</label><input type="email" id="notif-email" class="form-input" placeholder="student@example.com"></div><div><label class="form-label">Title</label><input type="text" id="notif-title" class="form-input" placeholder="Notification title"></div><div><label class="form-label">Message</label><textarea id="notif-msg" class="form-input" rows="3" placeholder="Your message..."></textarea></div><div><label class="form-label">Type</label><select id="notif-type" class="form-input"><option value="info">Info</option><option value="success">Success</option><option value="warning">Warning</option><option value="alert">Alert</option></select></div><label class="flex items-center gap-2 text-sm text-surface-400"><input type="checkbox" id="notif-sendemail"> Also send email</label><button onclick="Admin.sendNotif()" class="btn btn-primary w-full">Send Notification</button></div>
                </div>
                <div class="card animate-slide-up stagger-2"><h3 class="font-semibold text-surface-200 mb-4">Broadcast to All</h3>
                    <div class="space-y-3"><div><label class="form-label">Title</label><input type="text" id="bc-title" class="form-input" placeholder="Broadcast title"></div><div><label class="form-label">Message</label><textarea id="bc-msg" class="form-input" rows="3" placeholder="Broadcast message..."></textarea></div><div><label class="form-label">Type</label><select id="bc-type" class="form-input"><option value="info">Info</option><option value="success">Success</option><option value="warning">Warning</option></select></div><button onclick="Admin.sendBroadcast()" class="btn btn-primary w-full">Send Broadcast</button></div>
                </div>
            </div>`;
        if (window.lucide) lucide.createIcons();
    },

    async sendNotif() {
        try {
            await api('api/admin/notifications.php?action=send', 'POST', {
                email: document.getElementById('notif-email').value,
                title: document.getElementById('notif-title').value,
                message: document.getElementById('notif-msg').value,
                type: document.getElementById('notif-type').value,
                send_email: document.getElementById('notif-sendemail').checked
            }); toast('Notification sent!', 'success');
        } catch (e) { toast(e.message, 'error'); }
    },

    async sendBroadcast() {
        try {
            await api('api/admin/notifications.php?action=broadcast', 'POST', {
                title: document.getElementById('bc-title').value,
                message: document.getElementById('bc-msg').value,
                type: document.getElementById('bc-type').value
            }); toast('Broadcast sent!', 'success');
        } catch (e) { toast(e.message, 'error'); }
    },

    // ====================== EMAIL TEMPLATES ======================
    async renderTemplates(page = 1) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/admin/email-templates.php?action=list&page=${page}`);
            const templates = res.templates || [];
            c.innerHTML = `
                <div class="flex items-center justify-between mb-6"><div><h1 class="text-2xl font-bold text-surface-100">Email Templates</h1><p class="text-surface-400 mt-1">Manage email communications</p></div><button onclick="Admin.showTemplateForm()" class="btn btn-primary"><i data-lucide="plus" class="w-4 h-4"></i> New Template</button></div>
                ${templates.length === 0 ? '<div class="empty-state"><div class="empty-state-icon">📧</div><p class="empty-state-title">No templates</p></div>' : `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${templates.map((t, i) => `
                    <div class="card card-hover animate-slide-up stagger-${Math.min(i + 1, 6)}"><div class="flex items-center justify-between mb-2"><h3 class="font-semibold text-surface-200">${escHtml(t.name)}</h3><span class="badge badge-neutral">${escHtml(t.slug)}</span></div>
                    <p class="text-sm text-surface-400 mb-3">${escHtml(t.subject)}</p>
                    <div class="flex gap-2"><button onclick="Admin.showTemplateForm(${t.id})" class="btn btn-secondary btn-sm flex-1">Edit</button><button onclick="Admin.deleteTemplate(${t.id})" class="btn btn-ghost btn-sm text-red-400">Delete</button></div></div>
                `).join('')}</div>`}`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    async showTemplateForm(id) {
        let tpl = { name: '', slug: '', subject: '', body: '' };
        if (id) { try { const r = await api(`api/admin/email-templates.php?action=list`); const f = (r.templates || []).find(t => t.id == id); if (f) tpl = f; } catch (e) { } }
        openModal(`<div class="p-6 max-h-[80vh] overflow-y-auto"><h3 class="text-lg font-bold text-surface-100 mb-4">${id ? 'Edit' : 'New'} Template</h3>
            <div class="space-y-3"><div><label class="form-label">Name</label><input type="text" id="tf-name" class="form-input" value="${escHtml(tpl.name)}"></div><div><label class="form-label">Slug</label><input type="text" id="tf-slug" class="form-input" value="${escHtml(tpl.slug)}"></div><div><label class="form-label">Subject</label><input type="text" id="tf-subject" class="form-input" value="${escHtml(tpl.subject)}"></div><div><label class="form-label">Body (HTML)</label><textarea id="tf-body" class="form-input font-mono text-sm" rows="8">${escHtml(tpl.body)}</textarea></div>
            <div class="flex gap-2">
                <button onclick="Admin.saveTemplate(${id || 0})" class="btn btn-primary flex-1">${id ? 'Update' : 'Create'} Template</button>
                <button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
            </div></div></div>`);
    },

    async saveTemplate(id) {
        const data = { name: document.getElementById('tf-name').value, slug: document.getElementById('tf-slug').value, subject: document.getElementById('tf-subject').value, body: document.getElementById('tf-body').value };
        try {
            if (id) { data.id = id; await api('api/admin/email-templates.php?action=update', 'POST', data); }
            else { await api('api/admin/email-templates.php?action=create', 'POST', data); }
            closeModal(); toast(`Template ${id ? 'updated' : 'created'}!`, 'success'); this.renderTemplates();
        } catch (e) { toast(e.message, 'error'); }
    },

    async deleteTemplate(id) {
        if (!confirm('Delete this template?')) return;
        try { await api('api/admin/email-templates.php?action=delete', 'POST', { id }); toast('Template deleted', 'success'); this.renderTemplates(); } catch (e) { toast(e.message, 'error'); }
    }
};
