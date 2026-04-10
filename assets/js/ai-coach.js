/**
 * CODINGRIM CAREER - AI Career Coach
 */
const AICoach = {
    async render() {
        const c = document.getElementById('page-content');
        c.innerHTML = `
            <div class="mb-8 animate-fade-in">
                <h1 class="text-3xl font-extrabold text-white gradient-text">AI Career Coach</h1>
                <p class="text-blue-200/60 mt-2 text-lg">Personalized AI-powered guidance to accelerate your professional growth.</p>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                <div class="card card-hover glass card-glow text-center cursor-pointer animate-slide-up stagger-1 p-8" onclick="AICoach.showCareerPath()">
                    <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/20">
                        <i data-lucide="compass" class="w-8 h-8 text-white"></i>
                    </div>
                    <h3 class="font-bold text-lg text-white">Career Path</h3>
                    <p class="text-sm text-blue-200/60 mt-2">Personalized roadmaps matching your unique skills</p>
                </div>
                
                <div class="card card-hover glass card-glow text-center cursor-pointer animate-slide-up stagger-2 p-8" onclick="AICoach.showResumeForm()">
                    <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/20">
                        <i data-lucide="file-check" class="w-8 h-8 text-white"></i>
                    </div>
                    <h3 class="font-bold text-lg text-white">Resume Advice</h3>
                    <p class="text-sm text-blue-200/60 mt-2">Get a match score and expert optimization tips</p>
                </div>
                
                <div class="card card-hover glass card-glow text-center cursor-pointer animate-slide-up stagger-3 p-8" onclick="AICoach.showInterviewForm('technical')">
                    <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/20">
                        <i data-lucide="code-2" class="w-8 h-8 text-white"></i>
                    </div>
                    <h3 class="font-bold text-lg text-white">Technical Prep</h3>
                    <p class="text-sm text-blue-200/60 mt-2">Practice coding and system design concepts</p>
                </div>
                
                <div class="card card-hover glass card-glow text-center cursor-pointer animate-slide-up stagger-4 p-8" onclick="AICoach.showInterviewForm('behavioral')">
                    <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-amber-500/20">
                        <i data-lucide="users" class="w-8 h-8 text-white"></i>
                    </div>
                    <h3 class="font-bold text-lg text-white">Behavioral Prep</h3>
                    <p class="text-sm text-blue-200/60 mt-2">Master the STAR method for soft skills</p>
                </div>
            </div>

            <div id="ai-output" class="hidden animate-fade-in">
                <div class="card glass border-indigo-500/30 overflow-hidden">
                    <div class="flex items-center justify-between mb-6 pb-4 border-b border-surface-700/20">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center">
                                <i data-lucide="sparkles" class="w-5 h-5 text-indigo-400"></i>
                            </div>
                            <div>
                                <h3 class="font-bold text-lg text-white">Expert AI Analysis</h3>
                                <p class="text-xs text-blue-200/60">Powered by Google Gemini Pro</p>
                            </div>
                        </div>
                        <button onclick="document.getElementById('ai-output').classList.add('hidden')" class="btn btn-ghost btn-sm">
                            <i data-lucide="x" class="w-4 h-4"></i>
                        </button>
                    </div>
                    <div id="ai-content" class="md-content"></div>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    },

    async showCareerPath() {
        if (!App.user) {
            localStorage.setItem('redirectAfterLogin', '/ai-coach');
            App.navigate('/login');
            return;
        }
        this.showLoading('Analyzing your profile to build custom roadmaps...');
        try {
            const res = await api('api/ai-coach.php?action=career-path', 'POST', {});
            this.showResult(res.recommendations);
        } catch (e) {
            this.showError(e.message);
        }
    },

    showResumeForm() {
        openModal(`
            <div class="p-8">
                <div class="flex items-center gap-4 mb-6">
                    <div class="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                        <i data-lucide="file-check" class="w-6 h-6 text-emerald-400"></i>
                    </div>
                    <h3 class="text-xl font-bold text-white">Resume Optimizer</h3>
                </div>
                
                <div class="mb-6">
                    <label class="form-label mb-2">Target Job ID (Recommended)</label>
                    <p class="text-xs text-blue-200/60 mb-3">Entering a Job ID allows the AI to provide a highly accurate match score and specific gaps.</p>
                    <input type="number" id="ai-job-id" class="form-input" placeholder="e.g. 101">
                </div>
                
                <div class="bg-indigo-500/5 rounded-xl p-4 mb-6 border border-indigo-500/10">
                    <p class="text-sm text-surface-300 leading-relaxed text-indigo-200">
                        <i data-lucide="info" class="w-4 h-4 inline-block mr-1 mb-1"></i>
                        The AI will analyze your latest profile skills and projects against the job requirements.
                    </p>
                </div>
                
                <button onclick="AICoach.getResumeAdviceFromModal()" class="btn btn-primary w-full py-4 text-lg">
                    <span>Generate Analysis</span>
                    <i data-lucide="zap" class="w-5 h-5 ml-2"></i>
                </button>
            </div>
        `);
        if (window.lucide) lucide.createIcons();
    },

    async getResumeAdviceFromModal() {
        const jobId = document.getElementById('ai-job-id')?.value || 0;
        closeModal();
        await this.getResumeAdvice(jobId);
    },

    async getResumeAdvice(jobId) {
        if (!App.user) {
            localStorage.setItem('redirectAfterLogin', jobId ? `/job/${jobId}` : '/ai-coach');
            App.navigate('/login');
            return;
        }
        this.showLoading('Calculating match score and analyzing requirements...');
        try {
            const res = await api('api/ai-coach.php?action=resume-advice', 'POST', { job_id: jobId });
            this.showResult(res.advice);
        } catch (e) {
            this.showError(e.message);
        }
    },

    showInterviewForm(type) {
        const title = type === 'technical' ? 'Technical Interview' : 'Behavioral Interview';
        const icon = type === 'technical' ? 'code-2' : 'users';
        const color = type === 'technical' ? 'blue' : 'amber';

        openModal(`
            <div class="p-8">
                <div class="flex items-center gap-4 mb-6">
                    <div class="w-12 h-12 rounded-xl bg-${color}-500/10 flex items-center justify-center">
                        <i data-lucide="${icon}" class="w-6 h-6 text-${color}-400"></i>
                    </div>
                    <h3 class="text-xl font-bold text-white">${title} Prep</h3>
                </div>
                
                <div class="mb-8">
                    <label class="form-label mb-2">Job ID (Optional)</label>
                    <input type="number" id="ai-int-job" class="form-input" placeholder="Enter Job ID for tailored questions">
                </div>
                
                <button onclick="AICoach.getInterviewPrepFromModal('${type}')" class="btn btn-primary w-full py-4 text-lg">
                    <span>Generate Questions</span>
                    <i data-lucide="arrow-right" class="w-5 h-5 ml-2"></i>
                </button>
            </div>
        `);
        if (window.lucide) lucide.createIcons();
    },

    async getInterviewPrepFromModal(type) {
        const jobId = document.getElementById('ai-int-job')?.value || 0;
        closeModal();
        await this.getInterviewPrep(jobId, type);
    },

    async getInterviewPrep(jobId, type) {
        if (!App.user) {
            localStorage.setItem('redirectAfterLogin', jobId ? `/job/${jobId}` : '/ai-coach');
            App.navigate('/login');
            return;
        }
        this.showLoading(`Generating custom ${type} questions...`);
        try {
            const res = await api('api/ai-coach.php?action=interview-prep', 'POST', { job_id: jobId, type });
            this.showResult(res.questions);
        } catch (e) {
            this.showError(e.message);
        }
    },

    async getQuizFeedback(attemptId) {
        if (document.getElementById('ai-output')) this.showLoading('Analyzing your performance...');
        else toast('Getting AI feedback...', 'info');
        try {
            const res = await api('api/ai-coach.php?action=quiz-feedback', 'POST', { attempt_id: attemptId });
            if (document.getElementById('ai-output')) this.showResult(res.feedback);
            else {
                openModal(`
                    <div class="p-8">
                        <div class="flex items-center gap-3 mb-6">
                            <i data-lucide="sparkles" class="w-6 h-6 text-indigo-400"></i>
                            <h3 class="text-xl font-bold text-white">AI Quiz Feedback</h3>
                        </div>
                        <div class="md-content prose prose-invert overflow-y-auto max-h-[60vh]">${typeof marked !== 'undefined' ? marked.parse(res.feedback) : res.feedback}</div>
                        <button onclick="closeModal()" class="btn btn-primary w-full mt-8">Understood</button>
                    </div>
                `);
                if (window.lucide) lucide.createIcons();
            }
        } catch (e) { toast(e.message, 'error'); }
    },

    showLoading(text = 'AI is thinking...') {
        const out = document.getElementById('ai-output');
        if (out) {
            out.classList.remove('hidden');
            document.getElementById('ai-content').innerHTML = `
                <div class="flex flex-col items-center justify-center py-12">
                    <div class="spinner mb-4 w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-500"></div>
                    <span class="text-surface-300 font-medium animate-pulse">${text}</span>
                </div>
            `;
            out.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    },

    showResult(text) {
        const out = document.getElementById('ai-output');
        if (out) {
            out.classList.remove('hidden');
            const content = typeof marked !== 'undefined' ? marked.parse(text) : `<pre class="whitespace-pre-wrap">${escHtml(text)}</pre>`;
            document.getElementById('ai-content').innerHTML = `
                <div class="animate-fade-in py-2">
                    ${content}
                </div>
            `;
            out.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (window.lucide) lucide.createIcons();
        }
    },

    showError(msg) {
        const out = document.getElementById('ai-output');
        if (out) {
            out.classList.remove('hidden');
            document.getElementById('ai-content').innerHTML = `
                <div class="bg-red-500/10 border border-red-500/20 rounded-xl p-6 text-center">
                    <div class="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i data-lucide="alert-circle" class="w-6 h-6 text-red-500"></i>
                    </div>
                    <h4 class="text-red-400 font-bold mb-1">Analysis Failed</h4>
                    <p class="text-red-400/80 text-sm">${escHtml(msg)}</p>
                    <button onclick="AICoach.render()" class="btn btn-secondary btn-sm mt-4">Try Again</button>
                </div>
            `;
            if (window.lucide) lucide.createIcons();
        }
    }
};
