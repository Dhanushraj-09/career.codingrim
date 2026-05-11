/**
 * CODINGRIM CAREER - Job Portal (Search, Detail, Apply)
 */
const Jobs = {
    currentPage: 1, currentType: '', currentSearch: '',

    async renderList() {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            let url = `api/jobs.php?action=list&page=${this.currentPage}`;
            if (this.currentType) url += `&type=${this.currentType}`;
            if (this.currentSearch) url += `&search=${encodeURIComponent(this.currentSearch)}`;
            const res = await api(url);
            const jobs = res.jobs || [];
            const pg = res.pagination;
            c.innerHTML = `
                <div class="mb-6 animate-fade-in"><h1 class="text-2xl font-bold text-white">Job Portal</h1><p class="text-blue-200/60 mt-1">Discover opportunities matching your skills</p></div>
                <div class="card mb-6 animate-slide-up">
                    <div class="flex flex-col md:flex-row gap-4">
                        <div class="flex-1 relative"><i data-lucide="search" class="w-4 h-4 text-blue-200/60 absolute left-4 top-1/2 -translate-y-1/2"></i><input type="text" id="job-search" class="form-input pl-10" placeholder="Search jobs, companies..." value="${escHtml(this.currentSearch)}" onkeydown="if(event.key==='Enter')Jobs.search()"></div>
                        <div class="tab-nav">
                            <button class="tab-btn ${!this.currentType ? 'tab-btn-active' : ''}" onclick="Jobs.filterType('')">All</button>
                            <button class="tab-btn ${this.currentType === 'full-time' ? 'tab-btn-active' : ''}" onclick="Jobs.filterType('full-time')">Full-time</button>
                            <button class="tab-btn ${this.currentType === 'part-time' ? 'tab-btn-active' : ''}" onclick="Jobs.filterType('part-time')">Part-time</button>
                            <button class="tab-btn ${this.currentType === 'internship' ? 'tab-btn-active' : ''}" onclick="Jobs.filterType('internship')">Internship</button>
                        </div>
                    </div>
                </div>
                ${jobs.length === 0 ? `<div class="empty-state"><div class="empty-state-icon">🔍</div><p class="empty-state-title">No jobs found</p><p class="empty-state-text">Try adjusting your search or filters</p></div>` : `
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${jobs.map((j, i) => `
                    <div class="card card-hover card-glow animate-slide-up stagger-${Math.min(i + 1, 6)} cursor-pointer" onclick="App.navigate('/job/${j.slug || j.id}')">
                        <div class="flex items-start justify-between mb-3">
                            <div class="flex-1">
                                <div class="flex items-center gap-2 mb-1">
                                    <h3 class="text-lg font-semibold text-blue-100">${escHtml(j.title)}</h3>
                                    <span class="text-[10px] font-bold bg-surface-700 text-blue-200/60 px-1.5 py-0.5 rounded border border-surface-600">ID: ${j.id}</span>
                                </div>
                                <div class="flex items-center gap-2 text-sm text-blue-200/60">
                                    <i data-lucide="building-2" class="w-4 h-4"></i><span>${escHtml(j.company)}</span>
                                </div>
                            </div>
                            ${statusBadge(j.type)}
                        </div>
                        <p class="text-sm text-blue-200/60 line-clamp-2 mb-4">${escHtml((j.description || '').substring(0, 150))}...</p>
                        <div class="flex items-center justify-between text-sm"><div class="flex items-center gap-4 text-surface-500">${j.location ? `<span class="flex items-center gap-1"><i data-lucide="map-pin" class="w-3 h-3"></i>${escHtml(j.location)}</span>` : ''} ${j.salary_range ? `<span class="flex items-center gap-1"><i data-lucide="indian-rupee" class="w-3 h-3"></i>${escHtml(j.salary_range)}</span>` : ''}</div>
                        <div class="flex items-center gap-2">${j.quiz_id ? '<span class="badge badge-warning text-[10px]">📝 Quiz</span>' : ''}${j.application_status ? statusBadge(j.application_status) : ''}</div></div>
                    </div>`).join('')}</div>${renderPagination(pg, 'Jobs.goPage')}`}`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    search() { this.currentSearch = document.getElementById('job-search').value.trim(); this.currentPage = 1; this.renderList(); },
    filterType(t) { this.currentType = t; this.currentPage = 1; this.renderList(); },
    goPage(p) { this.currentPage = p; this.renderList(); window.scrollTo(0, 0); },

    async renderDetail(jobId) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/jobs.php?action=detail&id=${jobId}`);
            const j = res.job;
            c.innerHTML = `
                <a href="/jobs" class="btn btn-ghost btn-sm mb-4 animate-fade-in"><i data-lucide="arrow-left" class="w-4 h-4"></i> Back to Jobs</a>
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div class="lg:col-span-2 space-y-6">
                        <div class="card animate-slide-up">
                            <div class="flex items-start justify-between mb-4">
                                <div>
                                    <div class="flex items-center gap-3 mb-2">
                                        <h1 class="text-2xl font-bold text-white">${escHtml(j.title)}</h1>
                                        <span class="text-xs font-bold bg-surface-700 text-surface-300 px-2 py-1 rounded border border-surface-600">JOB ID: ${j.id}</span>
                                    </div>
                                    <div class="flex items-center gap-3 text-blue-200/60">
                                        <span class="flex items-center gap-1"><i data-lucide="building-2" class="w-4 h-4"></i>${escHtml(j.company)}</span>
                                        ${j.location ? `<span class="flex items-center gap-1"><i data-lucide="map-pin" class="w-4 h-4"></i>${escHtml(j.location)}</span>` : ''}
                                    </div>
                                </div>
                                ${statusBadge(j.type)}
                            </div>
                            <div class="flex flex-wrap gap-3 mb-6">${j.salary_range ? `<span class="badge badge-success"><i data-lucide="indian-rupee" class="w-3 h-3"></i>${escHtml(j.salary_range)}</span>` : ''}<span class="badge badge-info">${j.applicant_count || 0} applicants</span></div>
                            <h3 class="text-lg font-semibold text-blue-100 mb-2">Description</h3><p class="text-blue-200/60 whitespace-pre-line">${escHtml(j.description)}</p>
                            ${j.requirements ? `<h3 class="text-lg font-semibold text-blue-100 mt-6 mb-2">Requirements</h3><p class="text-blue-200/60 whitespace-pre-line">${escHtml(j.requirements)}</p>` : ''}
                        </div>
                    </div>
                    <div class="space-y-4">
                        <div class="card animate-slide-right stagger-2">
                            ${j.my_application ? `
                                ${j.quiz_id && !j.quiz_passed ? `
                                    <div class="text-center">
                                        <div class="w-14 h-14 rounded-full bg-green-500/15 flex items-center justify-center mx-auto mb-3"><i data-lucide="check-circle" class="w-7 h-7 text-green-400"></i></div>
                                        <h3 class="font-semibold text-blue-100">Application Submitted ✅</h3>
                                        <p class="text-sm text-blue-200/60 mt-1 mb-4">Now complete the assessment to process your application.</p>
                                        <a href="/quiz/${j.quiz_id}" class="btn btn-primary w-full btn-lg"><i data-lucide="brain" class="w-5 h-5"></i> Take Assessment</a>
                                        <a href="/application/${j.my_application.id}" class="btn btn-ghost btn-sm w-full mt-2">Track Status</a>
                                    </div>
                                ` : `
                                    <div class="text-center">
                                        <div class="w-14 h-14 rounded-full bg-green-500/15 flex items-center justify-center mx-auto mb-3"><i data-lucide="check-circle" class="w-7 h-7 text-green-400"></i></div>
                                        <h3 class="font-semibold text-blue-100">Already Applied</h3>
                                        <p class="text-sm text-blue-200/60 mt-1">Status: ${statusBadge(j.my_application.status)}</p>
                                        ${j.quiz_id && j.quiz_passed ? '<p class="text-sm text-green-400 mt-2">✅ Assessment passed!</p>' : ''}
                                        <a href="/application/${j.my_application.id}" class="btn btn-primary w-full mt-4">Track Application</a>
                                    </div>
                                `}
                            ` : `
                                <div class="text-center space-y-4">
                                    <div>
                                        <h3 class="font-semibold text-blue-100 mb-2">Step 1: Apply</h3>
                                        <a href="/apply/${j.id}" class="btn btn-primary w-full btn-lg shadow-lg shadow-primary-500/20"><i data-lucide="send" class="w-5 h-5"></i> Apply Now</a>
                                    </div>
                                    ${j.quiz_id ? `
                                        <div class="pt-3 border-t border-surface-700/30">
                                            <h3 class="font-semibold text-blue-100 mb-2">Step 2: Assessment</h3>
                                            <button class="btn btn-secondary w-full btn-lg opacity-50 cursor-not-allowed" disabled><i data-lucide="brain" class="w-5 h-5"></i> Take Assessment</button>
                                            <p class="text-[11px] text-surface-500 mt-2">Apply first to unlock the assessment</p>
                                        </div>
                                    ` : ''}
                                </div>
                            `}
                        </div>
                        <div class="card animate-slide-right stagger-3"><h3 class="font-semibold text-blue-100 mb-3 flex items-center gap-2"><i data-lucide="sparkles" class="w-4 h-4 text-accent-400"></i> AI Coach</h3><div class="space-y-2"><button onclick="AICoach.getResumeAdvice(${j.id})" class="btn btn-secondary w-full btn-sm">Resume Tips</button><button onclick="AICoach.getInterviewPrep(${j.id},'technical')" class="btn btn-secondary w-full btn-sm">Interview Prep</button></div></div>
                    </div>
                </div>`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    async renderApply(jobId) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/jobs.php?action=detail&id=${jobId}`);
            const j = res.job;
            c.innerHTML = `
                <a href="/job/${jobId}" class="btn btn-ghost btn-sm mb-4"><i data-lucide="arrow-left" class="w-4 h-4"></i> Back</a>
                <div class="max-w-2xl mx-auto"><div class="card animate-slide-up">
                    <div class="text-center mb-6"><div class="w-14 h-14 rounded-xl gradient-primary flex items-center justify-center mx-auto mb-3"><i data-lucide="send" class="w-7 h-7 text-white"></i></div><h2 class="text-xl font-bold text-white">Apply for ${escHtml(j.title)}</h2><p class="text-blue-200/60">${escHtml(j.company)}</p></div>
                    <div class="space-y-4"><div><label class="form-label">Professional Summary</label><textarea id="apply-summary" class="form-input" rows="4" placeholder="Describe your relevant experience..."></textarea></div><div><label class="form-label">Cover Letter (Optional)</label><textarea id="apply-cover" class="form-input" rows="5" placeholder="Write a cover letter..."></textarea></div>
                    <button onclick="Jobs.submitApplication(${j.id}, ${j.quiz_id || 'null'})" id="btn-submit-app" class="btn btn-primary btn-lg w-full"><i data-lucide="send" class="w-5 h-5"></i> Submit</button></div>
                </div></div>`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    },

    async submitApplication(jobId, quizId) {
        const btn = document.getElementById('btn-submit-app');
        btn.disabled = true; btn.innerHTML = `<div class="spinner spinner-xs"></div> Submitting...`;
        try {
            await api('api/jobs.php?action=apply', 'POST', { job_id: jobId, professional_summary: document.getElementById('apply-summary').value, cover_letter: document.getElementById('apply-cover').value });
            toast('Application submitted! 🎉', 'success');

            if (quizId) {
                setTimeout(() => App.navigate(`/quiz/${quizId}`), 1000);
            } else {
                App.navigate('/my-applications');
            }
        } catch (e) { toast(e.message || 'Failed', 'error'); btn.disabled = false; btn.innerHTML = '<i data-lucide="send" class="w-5 h-5"></i> Submit'; if (window.lucide) lucide.createIcons(); }
    },

    async renderMyApplications() {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api('api/jobs.php?action=my-applications');
            const apps = res.applications || [];
            c.innerHTML = `
                <div class="mb-6 animate-fade-in"><h1 class="text-2xl font-bold text-white">My Applications</h1><p class="text-blue-200/60 mt-1">Track all your applications</p></div>
                ${apps.length === 0 ? `<div class="empty-state"><div class="empty-state-icon">📋</div><p class="empty-state-title">No applications yet</p><a href="/jobs" class="btn btn-primary mt-4">Browse Jobs</a></div>` : `
                <div class="grid grid-cols-1 gap-4">${apps.map((a, i) => `
                    <div class="card card-hover animate-slide-up stagger-${Math.min(i + 1, 6)} cursor-pointer" onclick="App.navigate('/application/${a.id}')">
                        <div class="flex items-center justify-between"><div class="flex items-center gap-4"><div class="w-12 h-12 rounded-xl ${a.status === 'selected' ? 'bg-green-500/15' : a.status === 'rejected' ? 'bg-red-500/15' : 'bg-surface-700/50'} flex items-center justify-center"><i data-lucide="${a.status === 'selected' ? 'trophy' : a.status === 'rejected' ? 'x-circle' : 'briefcase'}" class="w-5 h-5 ${a.status === 'selected' ? 'text-green-400' : a.status === 'rejected' ? 'text-red-400' : 'text-blue-200/60'}"></i></div>
                        <div>
                            <div class="flex items-center gap-2">
                                <h3 class="font-semibold text-blue-100">${escHtml(a.job_title)}</h3>
                                <span class="text-[9px] font-bold bg-surface-700 text-blue-200/60 px-1.5 py-0.5 rounded border border-surface-600">ID: ${a.job_id}</span>
                            </div>
                            <p class="text-sm text-blue-200/60">${escHtml(a.company)}</p>
                        </div></div>
                        <div class="text-right">${statusBadge(a.status)}<p class="text-xs text-surface-500 mt-2">${timeAgo(a.applied_at)}</p></div></div>
                    </div>`).join('')}</div>`}`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<p class="text-red-400 text-center py-20">${e.message}</p>`; }
    }
};
