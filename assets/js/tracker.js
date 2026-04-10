/**
 * CODINGRIM CAREER - Job Application Tracker
 */
const Tracker = {
    async renderDetail(appId) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/jobs.php?action=application-detail&id=${appId}`);
            const a = res.application;
            const steps = a.tracker_steps || [];
            const currentIdx = steps.filter(s => s.completed).length - 1;
            const progressPct = steps.length > 1 ? Math.max(0, (currentIdx / (steps.length - 1)) * 100) : 0;
            const isRejected = a.status === 'rejected';

            c.innerHTML = `
                <a href="/my-applications" class="btn btn-ghost btn-sm mb-4 animate-fade-in"><i data-lucide="arrow-left" class="w-4 h-4"></i> Back</a>
                <div class="max-w-3xl mx-auto">
                    <div class="card mb-6 animate-slide-up">
                        <div class="flex items-start justify-between mb-2">
                            <div>
                                <div class="flex items-center gap-2 mb-1">
                                    <h1 class="text-xl font-bold text-white">${escHtml(a.job_title)}</h1>
                                    <span class="text-[10px] font-bold bg-surface-700 text-surface-300 px-2 py-1 rounded">ID: ${a.job_id}</span>
                                </div>
                                <p class="text-blue-200/60">${escHtml(a.company)} • ${escHtml(a.location || '')}</p>
                            </div>
                            ${statusBadge(a.status)}
                        </div>
                        <p class="text-xs text-surface-500">Applied ${timeAgo(a.applied_at)}</p>
                    </div>

                    <!-- Tracker -->
                    <div class="card mb-6 animate-slide-up stagger-2">
                        <h3 class="font-semibold text-blue-100 mb-6 flex items-center gap-2"><i data-lucide="git-branch" class="w-5 h-5 text-blue-400"></i> Application Progress</h3>
                        ${isRejected ? `
                            <div class="text-center py-6"><div class="w-16 h-16 rounded-full bg-red-500/15 flex items-center justify-center mx-auto mb-3"><i data-lucide="x-circle" class="w-8 h-8 text-red-400"></i></div><p class="text-red-400 font-semibold">Application was not selected</p><p class="text-sm text-blue-200/60 mt-1">Don't be discouraged — keep applying!</p></div>
                        ` : `
                            <div class="tracker">
                                <div class="tracker-line"></div>
                                <div class="tracker-progress" style="width:${progressPct}%"></div>
                                ${steps.map((s, i) => `
                                    <div class="tracker-step">
                                        <div class="tracker-dot ${s.completed && i < currentIdx ? 'tracker-dot-completed' : s.completed ? 'tracker-dot-active' : 'tracker-dot-pending'}">
                                            ${s.completed && i < currentIdx ? '✓' : i + 1}
                                        </div>
                                        <span class="tracker-label ${s.completed && i < currentIdx ? 'tracker-label-completed' : s.completed ? 'tracker-label-active' : ''}">${s.label}</span>
                                    </div>
                                `).join('')}
                            </div>
                        `}
                    </div>

                    ${a.professional_summary ? `
                        <div class="card animate-slide-up stagger-3">
                            <h3 class="font-semibold text-blue-100 mb-2">Your Professional Summary</h3>
                            <p class="text-sm text-blue-200/60">${escHtml(a.professional_summary)}</p>
                        </div>
                    ` : ''}

                    <!-- AI Actions -->
                    <div class="card mt-4 animate-slide-up stagger-4">
                        <h3 class="font-semibold text-blue-100 mb-3 flex items-center gap-2"><i data-lucide="sparkles" class="w-5 h-5 text-accent-400"></i> AI Career Coach</h3>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button onclick="AICoach.getResumeAdvice(${a.job_id})" class="btn btn-secondary btn-sm">Resume Tips</button>
                            <button onclick="AICoach.getInterviewPrep(${a.job_id},'technical')" class="btn btn-secondary btn-sm">Technical Prep</button>
                        </div>
                    </div>
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<div class="text-center py-20"><p class="text-red-400">${e.message}</p></div>`; }
    }
};
