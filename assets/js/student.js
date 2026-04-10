/**
 * CODINGRIM CAREER - Student Dashboard & Profile
 */

const StudentDashboard = {
    async render() {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;

        try {
            const res = await api('api/student.php?action=dashboard');
            const a = res.applications || {};
            const q = res.quizzes || {};
            const recent = res.recent_applications || [];

            c.innerHTML = `
                <div class="mb-8 animate-fade-in">
                    <h1 class="text-2xl font-bold text-white">Welcome back, <span class="gradient-text">${escHtml(App.user?.name || 'Student')}</span>! 👋</h1>
                    <p class="text-blue-200/60 mt-1">Here's your career progress at a glance</p>
                </div>

                <!-- Stats Grid -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <div class="card stat-card animate-slide-up stagger-1">
                        <div class="flex items-center justify-between mb-3">
                            <div class="stat-icon bg-blue-500/15 text-blue-400"><i data-lucide="briefcase" class="w-5 h-5"></i></div>
                            <span class="badge badge-primary">${res.active_jobs || 0} Active</span>
                        </div>
                        <div class="stat-value text-white">${a.total_applications || 0}</div>
                        <div class="stat-label">Applications</div>
                    </div>
                    <div class="card stat-card animate-slide-up stagger-2">
                        <div class="flex items-center justify-between mb-3">
                            <div class="stat-icon bg-green-500/15 text-green-400"><i data-lucide="check-circle" class="w-5 h-5"></i></div>
                        </div>
                        <div class="stat-value text-green-400">${a.selected || 0}</div>
                        <div class="stat-label">Selected</div>
                    </div>
                    <div class="card stat-card animate-slide-up stagger-3">
                        <div class="flex items-center justify-between mb-3">
                            <div class="stat-icon bg-accent-500/15 text-accent-400"><i data-lucide="brain" class="w-5 h-5"></i></div>
                        </div>
                        <div class="stat-value text-white">${q.total_attempts || 0}</div>
                        <div class="stat-label">Quizzes Taken</div>
                    </div>
                    <div class="card stat-card animate-slide-up stagger-4">
                        <div class="flex items-center justify-between mb-3">
                            <div class="stat-icon bg-yellow-500/15 text-yellow-400"><i data-lucide="trending-up" class="w-5 h-5"></i></div>
                        </div>
                        <div class="stat-value text-yellow-400">${q.avg_score ? Math.round(q.avg_score) : 0}%</div>
                        <div class="stat-label">Avg Quiz Score</div>
                    </div>
                </div>

                <!-- Quick Actions -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <a href="/jobs" class="card card-hover p-5 animate-slide-up stagger-3 group cursor-pointer block">
                        <div class="flex items-center gap-4">
                            <div class="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center group-hover:scale-110 transition-transform">
                                <i data-lucide="search" class="w-6 h-6 text-white"></i>
                            </div>
                            <div>
                                <h3 class="font-semibold text-blue-100">Browse Jobs</h3>
                                <p class="text-sm text-blue-200/60">Find your next opportunity</p>
                            </div>
                        </div>
                    </a>
                    <a href="/my-quizzes" class="card card-hover p-5 animate-slide-up stagger-4 group cursor-pointer block">
                        <div class="flex items-center gap-4">
                            <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <i data-lucide="brain" class="w-6 h-6 text-white"></i>
                            </div>
                            <div>
                                <h3 class="font-semibold text-blue-100">Assessments</h3>
                                <p class="text-sm text-blue-200/60">View your quiz history</p>
                            </div>
                        </div>
                    </a>
                    <a href="/ai-coach" class="card card-hover p-5 animate-slide-up stagger-5 group cursor-pointer block">
                        <div class="flex items-center gap-4">
                            <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-accent-500 to-pink-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <i data-lucide="sparkles" class="w-6 h-6 text-white"></i>
                            </div>
                            <div>
                                <h3 class="font-semibold text-blue-100">AI Career Coach</h3>
                                <p class="text-sm text-blue-200/60">Get personalized guidance</p>
                            </div>
                        </div>
                    </a>
                </div>

                <!-- Application Status -->
                <div class="grid grid-cols-1 lg:grid-cols-5 gap-3 mb-8">
                    ${[
                    { label: 'Applied', count: a.applied || 0, color: 'bg-blue-500/15 text-blue-400' },
                    { label: 'Under Review', count: a.under_review || 0, color: 'bg-yellow-500/15 text-yellow-400' },
                    { label: 'Shortlisted', count: a.shortlisted || 0, color: 'bg-purple-500/15 text-purple-400' },
                    { label: 'Selected', count: a.selected || 0, color: 'bg-green-500/15 text-green-400' },
                    { label: 'Rejected', count: a.rejected || 0, color: 'bg-red-500/15 text-red-400' }
                ].map(s => `
                        <div class="card p-4 text-center">
                            <div class="text-2xl font-bold ${s.color.split(' ')[1]}">${s.count}</div>
                            <div class="text-xs text-blue-200/60 mt-1">${s.label}</div>
                        </div>
                    `).join('')}
                </div>

                <!-- Recent Applications -->
                <div class="card animate-fade-in">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-semibold text-blue-100">Recent Applications</h3>
                        <a href="/my-applications" class="btn btn-ghost btn-sm">View All →</a>
                    </div>
                    ${recent.length === 0 ? `
                        <div class="empty-state py-10">
                            <div class="empty-state-icon">📝</div>
                            <p class="empty-state-title">No applications yet</p>
                            <p class="empty-state-text">Start exploring jobs to begin your career journey</p>
                            <a href="/jobs" class="btn btn-primary mt-4 btn-sm">Browse Jobs</a>
                        </div>
                    ` : `
                        <div class="overflow-x-auto">
                            <table class="data-table">
                                <thead><tr><th>Job</th><th>Company</th><th>Type</th><th>Status</th><th>Date</th><th></th></tr></thead>
                                <tbody>
                                    ${recent.map(r => `
                                        <tr>
                                            <td class="font-medium text-blue-100">
                                                <div class="flex items-center gap-2">
                                                    ${escHtml(r.job_title)}
                                                    <span class="text-[9px] font-bold bg-surface-700 text-blue-200/60 px-1.5 py-0.5 rounded">#${r.job_id}</span>
                                                </div>
                                            </td>
                                            <td>${escHtml(r.company)}</td>
                                            <td>${statusBadge(r.job_type)}</td>
                                            <td>${statusBadge(r.status)}</td>
                                            <td class="text-blue-200/60 text-sm">${timeAgo(r.applied_at)}</td>
                                            <td><a href="/application/${r.id}" class="btn btn-ghost btn-sm">Track →</a></td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `}
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        } catch (e) {
            c.innerHTML = `<div class="text-center py-20"><p class="text-red-400">${e.message}</p></div>`;
        }
    },

    async renderProfile() {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;

        try {
            const res = await api('api/student.php?action=get');
            const p = res.profile;

            c.innerHTML = `
                <div class="mb-6 animate-fade-in">
                    <h1 class="text-2xl font-bold text-white">My Profile</h1>
                    <p class="text-blue-200/60 mt-1">Build your professional profile</p>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <!-- Profile Card -->
                    <div class="card animate-slide-up stagger-1">
                        <div class="text-center">
                            <div class="w-20 h-20 rounded-full gradient-primary flex items-center justify-center text-2xl font-bold text-white mx-auto mb-4">
                                ${(p.name || p.email || '?')[0].toUpperCase()}
                            </div>
                            <h3 class="text-lg font-semibold text-blue-100">${escHtml(p.name || 'Your Name')}</h3>
                            <p class="text-sm text-blue-200/60">${escHtml(p.email)}</p>
                            <p class="text-xs text-surface-500 mt-1">Member since ${timeAgo(p.member_since)}</p>
                        </div>
                        <div class="mt-6 border-t border-surface-700/20 pt-4">
                            <label class="form-label text-left mb-2 block">Resume</label>
                            <div id="resume-container" class="space-y-3">
                                ${p.resume_url ? `
                                    <div class="flex items-center justify-between p-3 rounded-xl bg-[#16213e]0 border border-blue-500/20">
                                        <div class="flex items-center gap-2 text-sm text-surface-300">
                                            <i data-lucide="file-text" class="w-5 h-5 text-blue-400"></i>
                                            <span class="truncate max-w-[140px]">My_Resume</span>
                                        </div>
                                        <div class="flex items-center gap-1">
                                            <a href="${p.resume_url}" target="_blank" class="p-1.5 hover:text-blue-400 transition-colors" title="View"><i data-lucide="external-link" class="w-4 h-4"></i></a>
                                            <button onclick="document.getElementById('resume-upload').click()" class="p-1.5 hover:text-blue-400 transition-colors" title="Replace"><i data-lucide="refresh-cw" class="w-4 h-4"></i></button>
                                        </div>
                                    </div>
                                ` : `
                                    <button onclick="document.getElementById('resume-upload').click()" class="w-full p-4 rounded-xl border-2 border-dashed border-blue-500/20 hover:border-primary-500 hover:bg-primary-500/5 transition-all text-sm text-blue-200/60 flex flex-col items-center gap-2 group">
                                        <div class="p-2 rounded-lg bg-[#16213e] group-hover:bg-blue-500/10"><i data-lucide="upload-cloud" class="w-5 h-5 group-hover:text-blue-400"></i></div>
                                        Upload Resume (PDF/Doc)
                                    </button>
                                `}
                                <input type="file" id="resume-upload" class="hidden" accept=".pdf,.doc,.docx" onchange="StudentDashboard.handleResumeUpload(this)">
                                <p class="text-[10px] text-surface-500 text-center uppercase tracking-wider">PDF, DOC, DOCX up to 5MB</p>
                            </div>
                        </div>
                        <hr class="my-4 border-surface-700/20">
                        <div class="space-y-3 text-sm">
                            ${p.phone ? `<div class="flex items-center gap-2 text-blue-200/60"><i data-lucide="phone" class="w-4 h-4"></i>${escHtml(p.phone)}</div>` : ''}
                            ${p.location ? `<div class="flex items-center gap-2 text-blue-200/60"><i data-lucide="map-pin" class="w-4 h-4"></i>${escHtml(p.location)}</div>` : ''}
                            ${p.linkedin_url ? `<div class="flex items-center gap-2 text-blue-200/60"><i data-lucide="linkedin" class="w-4 h-4"></i><a href="${escHtml(p.linkedin_url)}" target="_blank" class="text-blue-400 hover:underline">LinkedIn</a></div>` : ''}
                            ${p.github_url ? `<div class="flex items-center gap-2 text-blue-200/60"><i data-lucide="github" class="w-4 h-4"></i><a href="${escHtml(p.github_url)}" target="_blank" class="text-blue-400 hover:underline">GitHub</a></div>` : ''}
                        </div>
                    </div>

                    <!-- Profile Editor -->
                    <div class="lg:col-span-2 space-y-6">
                        <!-- Basic Info -->
                        <div class="card animate-slide-up stagger-2">
                            <h3 class="text-lg font-semibold text-blue-100 mb-4 flex items-center gap-2"><i data-lucide="user" class="w-5 h-5 text-blue-400"></i> Basic Information</h3>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><label class="form-label">Full Name</label><input type="text" id="p-name" class="form-input" value="${escHtml(p.name || '')}"></div>
                                <div><label class="form-label">Phone</label><input type="text" id="p-phone" class="form-input" value="${escHtml(p.phone || '')}"></div>
                                <div><label class="form-label">Location</label><input type="text" id="p-location" class="form-input" value="${escHtml(p.location || '')}"></div>
                                <div><label class="form-label">Date of Birth</label><input type="date" id="p-dob" class="form-input" value="${p.date_of_birth || ''}"></div>
                            </div>
                            <div class="mt-4"><label class="form-label">Professional Summary</label><textarea id="p-summary" class="form-input" rows="3">${escHtml(p.summary || '')}</textarea></div>
                            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                <div><label class="form-label">LinkedIn URL</label><input type="url" id="p-linkedin" class="form-input" value="${escHtml(p.linkedin_url || '')}"></div>
                                <div><label class="form-label">GitHub URL</label><input type="url" id="p-github" class="form-input" value="${escHtml(p.github_url || '')}"></div>
                                <div><label class="form-label">Portfolio URL</label><input type="url" id="p-portfolio" class="form-input" value="${escHtml(p.portfolio_url || '')}"></div>
                            </div>
                        </div>

                        <!-- Skills -->
                        <div class="card animate-slide-up stagger-3">
                            <h3 class="text-lg font-semibold text-blue-100 mb-4 flex items-center gap-2"><i data-lucide="star" class="w-5 h-5 text-yellow-400"></i> Skills</h3>
                            <div id="skills-list" class="flex flex-wrap gap-2 mb-3">
                                ${(p.skills || []).map(s => `<span class="chip chip-removable" onclick="StudentDashboard.removeSkill(this)">${escHtml(s)} ×</span>`).join('')}
                            </div>
                            <div class="flex gap-2">
                                <input type="text" id="new-skill" class="form-input flex-1" placeholder="Add a skill (e.g., JavaScript)" onkeydown="if(event.key==='Enter')StudentDashboard.addSkill()">
                                <button onclick="StudentDashboard.addSkill()" class="btn btn-secondary btn-sm">Add</button>
                            </div>
                        </div>

                        <!-- Education -->
                        <div class="card animate-slide-up stagger-4">
                            <h3 class="text-lg font-semibold text-blue-100 mb-4 flex items-center gap-2"><i data-lucide="graduation-cap" class="w-5 h-5 text-blue-400"></i> Education</h3>
                            <div id="edu-list" class="space-y-3 mb-4">
                                ${(p.education || []).map((e, i) => `
                                    <div class="p-3 rounded-lg bg-[#16213e]0 flex items-start justify-between">
                                        <div>
                                            <p class="font-medium text-blue-100">${escHtml(e.degree || e)}</p>
                                            ${e.institution ? `<p class="text-sm text-blue-200/60">${escHtml(e.institution)}</p>` : ''}
                                            ${e.year ? `<p class="text-xs text-surface-500">${e.year}</p>` : ''}
                                        </div>
                                        <button onclick="StudentDashboard.removeEdu(${i})" class="btn btn-ghost btn-sm text-red-400">×</button>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <input type="text" id="edu-degree" class="form-input" placeholder="Degree (e.g., B.Tech CS)">
                                <input type="text" id="edu-inst" class="form-input" placeholder="Institution">
                                <div class="flex gap-2">
                                    <input type="text" id="edu-year" class="form-input" placeholder="Year">
                                    <button onclick="StudentDashboard.addEdu()" class="btn btn-secondary btn-sm">Add</button>
                                </div>
                            </div>
                        </div>

                        <!-- Projects -->
                        <div class="card animate-slide-up stagger-5">
                            <h3 class="text-lg font-semibold text-blue-100 mb-4 flex items-center gap-2"><i data-lucide="folder" class="w-5 h-5 text-green-400"></i> Projects</h3>
                            <div id="proj-list" class="space-y-3 mb-4">
                                ${(p.projects || []).map((pr, i) => `
                                    <div class="p-3 rounded-lg bg-[#16213e]0 flex items-start justify-between">
                                        <div>
                                            <p class="font-medium text-blue-100">${escHtml(pr.name || pr)}</p>
                                            ${pr.description ? `<p class="text-sm text-blue-200/60">${escHtml(pr.description)}</p>` : ''}
                                            ${pr.url ? `<a href="${escHtml(pr.url)}" target="_blank" class="text-xs text-blue-400 hover:underline">${escHtml(pr.url)}</a>` : ''}
                                        </div>
                                        <button onclick="StudentDashboard.removeProject(${i})" class="btn btn-ghost btn-sm text-red-400">×</button>
                                    </div>
                                `).join('')}
                            </div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <input type="text" id="proj-name" class="form-input" placeholder="Project name">
                                <input type="text" id="proj-desc" class="form-input" placeholder="Short description">
                            </div>
                            <div class="flex gap-2 mt-3">
                                <input type="url" id="proj-url" class="form-input flex-1" placeholder="Project URL (optional)">
                                <button onclick="StudentDashboard.addProject()" class="btn btn-secondary btn-sm">Add</button>
                            </div>
                        </div>

                        <!-- Save -->
                        <button onclick="StudentDashboard.saveProfile()" id="btn-save-profile" class="btn btn-primary btn-lg w-full animate-slide-up stagger-6">
                            <i data-lucide="save" class="w-5 h-5"></i> Save Profile
                        </button>
                    </div>
                </div>
            `;
            this._profile = p;
            if (window.lucide) lucide.createIcons();
        } catch (e) {
            c.innerHTML = `<div class="text-center py-20"><p class="text-red-400">${e.message}</p></div>`;
        }
    },

    _profile: null,

    addSkill() {
        const input = document.getElementById('new-skill');
        const skill = input.value.trim();
        if (!skill) return;
        const list = document.getElementById('skills-list');
        list.innerHTML += `<span class="chip chip-removable" onclick="StudentDashboard.removeSkill(this)">${escHtml(skill)} ×</span>`;
        input.value = '';
    },

    removeSkill(el) { el.remove(); },

    addEdu() {
        const degree = document.getElementById('edu-degree').value.trim();
        const inst = document.getElementById('edu-inst').value.trim();
        const year = document.getElementById('edu-year').value.trim();
        if (!degree) { toast('Please enter degree', 'warning'); return; }
        const list = document.getElementById('edu-list');
        const idx = list.children.length;
        list.innerHTML += `
            <div class="p-3 rounded-lg bg-[#16213e]0 flex items-start justify-between">
                <div><p class="font-medium text-blue-100">${escHtml(degree)}</p>${inst ? `<p class="text-sm text-blue-200/60">${escHtml(inst)}</p>` : ''}${year ? `<p class="text-xs text-surface-500">${year}</p>` : ''}</div>
                <button onclick="this.parentElement.remove()" class="btn btn-ghost btn-sm text-red-400">×</button>
            </div>`;
        document.getElementById('edu-degree').value = '';
        document.getElementById('edu-inst').value = '';
        document.getElementById('edu-year').value = '';
    },

    removeEdu(idx) {
        if (!this._profile) return;
        this._profile.education.splice(idx, 1);
        this.renderProfile();
    },

    addProject() {
        const name = document.getElementById('proj-name').value.trim();
        const desc = document.getElementById('proj-desc').value.trim();
        const url = document.getElementById('proj-url').value.trim();
        if (!name) { toast('Please enter project name', 'warning'); return; }
        const list = document.getElementById('proj-list');
        list.innerHTML += `
            <div class="p-3 rounded-lg bg-[#16213e]0 flex items-start justify-between">
                <div><p class="font-medium text-blue-100">${escHtml(name)}</p>${desc ? `<p class="text-sm text-blue-200/60">${escHtml(desc)}</p>` : ''}${url ? `<a href="${escHtml(url)}" target="_blank" class="text-xs text-blue-400">${escHtml(url)}</a>` : ''}</div>
                <button onclick="this.parentElement.remove()" class="btn btn-ghost btn-sm text-red-400">×</button>
            </div>`;
        document.getElementById('proj-name').value = '';
        document.getElementById('proj-desc').value = '';
        document.getElementById('proj-url').value = '';
    },

    removeProject(idx) {
        if (!this._profile) return;
        this._profile.projects.splice(idx, 1);
        this.renderProfile();
    },

    async saveProfile() {
        const btn = document.getElementById('btn-save-profile');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Saving...';

        // Collect skills
        const skills = Array.from(document.querySelectorAll('#skills-list .chip')).map(c => c.textContent.replace(' ×', '').trim());

        // Collect education
        const eduItems = document.querySelectorAll('#edu-list > div');
        const education = Array.from(eduItems).map(el => {
            const texts = el.querySelectorAll('p');
            return {
                degree: texts[0]?.textContent || '',
                institution: texts[1]?.textContent || '',
                year: texts[2]?.textContent || ''
            };
        });

        // Collect projects
        const projItems = document.querySelectorAll('#proj-list > div');
        const projects = Array.from(projItems).map(el => {
            const nameEl = el.querySelector('p.font-medium');
            const descEl = el.querySelectorAll('p')[1];
            const urlEl = el.querySelector('a');
            return {
                name: nameEl?.textContent || '',
                description: descEl?.textContent || '',
                url: urlEl?.href || ''
            };
        });

        const data = {
            phone: document.getElementById('p-phone').value,
            location: document.getElementById('p-location').value,
            date_of_birth: document.getElementById('p-dob').value,
            summary: document.getElementById('p-summary').value,
            linkedin_url: document.getElementById('p-linkedin').value,
            github_url: document.getElementById('p-github').value,
            portfolio_url: document.getElementById('p-portfolio').value,
            skills, education, projects
        };

        const name = document.getElementById('p-name').value.trim();

        try {
            await api('api/student.php?action=update', 'POST', data);
            if (name && name !== App.user?.name) {
                await api('api/student.php?action=update-name', 'POST', { name });
                App.user.name = name;
            }
            toast('Profile saved successfully!', 'success');
        } catch (e) {
            toast(e.message || 'Failed to save', 'error');
        }

        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="save" class="w-5 h-5"></i> Save Profile';
        if (window.lucide) lucide.createIcons();
    },

    async handleResumeUpload(input) {
        if (!input.files || !input.files[0]) return;
        const file = input.files[0];

        // Basic validation
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
            toast('Invalid file type. Please upload PDF or Word document.', 'error');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast('File size exceeds 5MB limit.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('resume', file);

        const container = document.getElementById('resume-container');
        const oldHtml = container.innerHTML;
        container.innerHTML = `<div class="flex items-center justify-center py-4"><div class="spinner spinner-sm"></div></div>`;

        try {
            // We use fetch directly here because api() helper is set up for JSON
            const response = await fetch('api/upload.php', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();

            if (result.success) {
                toast('Resume uploaded successfully!', 'success');
                this.renderProfile(); // Re-render to show matching state
            } else {
                toast(result.message || 'Upload failed', 'error');
                container.innerHTML = oldHtml;
            }
        } catch (e) {
            toast('Upload failed: ' + e.message, 'error');
            container.innerHTML = oldHtml;
        }
    }
};
