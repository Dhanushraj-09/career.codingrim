/**
 * FXI Global Career - AI Career Coach
 */
const AICoach = {
    async render() {
        const c = document.getElementById('page-content');
        c.innerHTML = `
            <div class="mb-6 animate-fade-in"><h1 class="text-2xl font-bold text-surface-100">AI Career Coach</h1><p class="text-surface-400 mt-1">Powered by Google Gemini — personalized guidance for your career</p></div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div class="card card-hover text-center cursor-pointer animate-slide-up stagger-1" onclick="AICoach.showCareerPath()">
                    <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center mx-auto mb-3"><i data-lucide="compass" class="w-7 h-7 text-white"></i></div>
                    <h3 class="font-semibold text-surface-200">Career Path</h3><p class="text-xs text-surface-400 mt-1">Discover paths matching your skills</p>
                </div>
                <div class="card card-hover text-center cursor-pointer animate-slide-up stagger-2" onclick="AICoach.showResumeForm()">
                    <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center mx-auto mb-3"><i data-lucide="file-text" class="w-7 h-7 text-white"></i></div>
                    <h3 class="font-semibold text-surface-200">Resume Advice</h3><p class="text-xs text-surface-400 mt-1">Optimize for specific jobs</p>
                </div>
                <div class="card card-hover text-center cursor-pointer animate-slide-up stagger-3" onclick="AICoach.showInterviewForm('technical')">
                    <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mx-auto mb-3"><i data-lucide="code" class="w-7 h-7 text-white"></i></div>
                    <h3 class="font-semibold text-surface-200">Technical Prep</h3><p class="text-xs text-surface-400 mt-1">Practice coding questions</p>
                </div>
                <div class="card card-hover text-center cursor-pointer animate-slide-up stagger-4" onclick="AICoach.showInterviewForm('behavioral')">
                    <div class="w-14 h-14 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center mx-auto mb-3"><i data-lucide="message-circle" class="w-7 h-7 text-white"></i></div>
                    <h3 class="font-semibold text-surface-200">Behavioral Prep</h3><p class="text-xs text-surface-400 mt-1">STAR method questions</p>
                </div>
            </div>
            <div id="ai-output" class="card hidden animate-fade-in"><div class="flex items-center gap-2 mb-4"><i data-lucide="sparkles" class="w-5 h-5 text-accent-400"></i><h3 class="font-semibold text-surface-200">AI Response</h3></div><div id="ai-content" class="md-content"></div></div>
        `;
        if (window.lucide) lucide.createIcons();
    },

    async showCareerPath() {
        this.showLoading();
        try { const res = await api('api/ai-coach.php?action=career-path', 'POST', {}); this.showResult(res.recommendations); } catch (e) { this.showError(e.message); }
    },

    showResumeForm() {
        openModal(`<div class="p-6"><h3 class="text-lg font-bold text-surface-100 mb-4">Resume Advice</h3><label class="form-label">Job ID (optional - leave blank for general)</label><input type="number" id="ai-job-id" class="form-input mb-4" placeholder="Enter Job ID"><button onclick="AICoach.getResumeAdviceFromModal()" class="btn btn-primary w-full">Get AI Advice</button></div>`);
    },

    async getResumeAdviceFromModal() {
        const jobId = document.getElementById('ai-job-id')?.value || 0;
        closeModal(); await this.getResumeAdvice(jobId);
    },

    async getResumeAdvice(jobId) {
        this.showLoading();
        try { const res = await api('api/ai-coach.php?action=resume-advice', 'POST', { job_id: jobId }); this.showResult(res.advice); } catch (e) { this.showError(e.message); }
    },

    showInterviewForm(type) {
        openModal(`<div class="p-6"><h3 class="text-lg font-bold text-surface-100 mb-4">${type === 'technical' ? 'Technical' : 'Behavioral'} Interview Prep</h3><label class="form-label">Job ID (optional)</label><input type="number" id="ai-int-job" class="form-input mb-4" placeholder="Enter Job ID"><button onclick="AICoach.getInterviewPrepFromModal('${type}')" class="btn btn-primary w-full">Generate Questions</button></div>`);
    },

    async getInterviewPrepFromModal(type) {
        const jobId = document.getElementById('ai-int-job')?.value || 0;
        closeModal(); await this.getInterviewPrep(jobId, type);
    },

    async getInterviewPrep(jobId, type) {
        this.showLoading();
        try { const res = await api('api/ai-coach.php?action=interview-prep', 'POST', { job_id: jobId, type }); this.showResult(res.questions); } catch (e) { this.showError(e.message); }
    },

    async getQuizFeedback(attemptId) {
        if (document.getElementById('ai-output')) this.showLoading();
        else toast('Getting AI feedback...', 'info');
        try {
            const res = await api('api/ai-coach.php?action=quiz-feedback', 'POST', { attempt_id: attemptId });
            if (document.getElementById('ai-output')) this.showResult(res.feedback);
            else { openModal(`<div class="p-6"><h3 class="text-lg font-bold text-surface-100 mb-4 flex items-center gap-2"><i data-lucide="sparkles" class="w-5 h-5 text-accent-400"></i> AI Feedback</h3><div class="md-content">${typeof marked !== 'undefined' ? marked.parse(res.feedback) : res.feedback}</div><button onclick="closeModal()" class="btn btn-primary w-full mt-4">Close</button></div>`); }
        } catch (e) { toast(e.message, 'error'); }
    },

    showLoading() {
        const out = document.getElementById('ai-output');
        if (out) { out.classList.remove('hidden'); document.getElementById('ai-content').innerHTML = '<div class="flex items-center gap-3"><div class="spinner"></div><span class="text-surface-400">AI is thinking...</span></div>'; }
    },

    showResult(text) {
        const out = document.getElementById('ai-output');
        if (out) { out.classList.remove('hidden'); document.getElementById('ai-content').innerHTML = typeof marked !== 'undefined' ? marked.parse(text) : `<pre>${escHtml(text)}</pre>`; }
    },

    showError(msg) {
        const out = document.getElementById('ai-output');
        if (out) { out.classList.remove('hidden'); document.getElementById('ai-content').innerHTML = `<p class="text-red-400">${escHtml(msg)}</p>`; }
    }
};
