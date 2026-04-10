/**
 * CODINGRIM CAREER - Quiz Engine
 */

const Quiz = {
    timer: null,
    timeLeft: 0,
    attemptId: null,
    questions: [],
    answers: {},

    async renderStart(quizId) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const check = await api(`api/quiz.php?action=check-retake&id=${quizId}`);
            if (check.already_passed) {
                c.innerHTML = `<div class="max-w-lg mx-auto card text-center animate-scale-in"><div class="w-16 h-16 rounded-full bg-green-500/15 flex items-center justify-center mx-auto mb-4"><i data-lucide="check-circle" class="w-8 h-8 text-green-400"></i></div><h2 class="text-xl font-bold text-white mb-2">Already Passed!</h2><p class="text-blue-200/60">You scored ${check.score}%</p><a href="/jobs" class="btn btn-primary mt-4">Back to Jobs</a></div>`;
                if (window.lucide) lucide.createIcons(); return;
            }
            if (!check.can_take) {
                c.innerHTML = `<div class="max-w-lg mx-auto card text-center animate-scale-in"><div class="w-16 h-16 rounded-full bg-yellow-500/15 flex items-center justify-center mx-auto mb-4"><i data-lucide="clock" class="w-8 h-8 text-yellow-400"></i></div><h2 class="text-xl font-bold text-white mb-2">Cooldown Period</h2><p class="text-blue-200/60">You can retake in ${check.days_remaining} day(s)</p><p class="text-sm text-surface-500 mt-1">Last score: ${check.last_score}%</p><a href="/jobs" class="btn btn-primary mt-4">Back to Jobs</a></div>`;
                if (window.lucide) lucide.createIcons(); return;
            }
            // Show start screen
            const res = await api(`api/quiz.php?action=start&id=${quizId}`);
            this.attemptId = res.attempt_id;
            this.questions = res.questions;
            this.answers = {};
            this.timeLeft = res.quiz.duration_minutes * 60;
            this.renderQuiz(c, res.quiz);
            this.startTimer();
        } catch (e) {
            c.innerHTML = `<div class="max-w-lg mx-auto card text-center"><p class="text-red-400">${e.message}</p><a href="/jobs" class="btn btn-primary mt-4">Back to Jobs</a></div>`;
        }
    },

    renderQuiz(c, quiz) {
        c.innerHTML = `
            <div class="max-w-3xl mx-auto">
                <div class="flex items-center justify-between mb-6 animate-fade-in">
                    <div><h1 class="text-xl font-bold text-white">${escHtml(quiz.title)}</h1><p class="text-sm text-blue-200/60">${quiz.total_questions} questions • ${quiz.passing_score}% to pass</p></div>
                    <div class="quiz-timer quiz-timer-safe" id="quiz-timer"><i data-lucide="clock" class="w-5 h-5"></i><span id="timer-display">${this.formatTime(this.timeLeft)}</span></div>
                </div>
                <div class="mb-4"><div class="h-2 rounded-full bg-[#0a0f1d] overflow-hidden"><div id="quiz-progress" class="h-full gradient-primary rounded-full transition-all duration-300" style="width:0%"></div></div><p class="text-xs text-surface-500 mt-1"><span id="answered-count">0</span>/${quiz.total_questions} answered</p></div>
                <div id="quiz-questions" class="space-y-4">${this.questions.map((q, i) => this.renderQuestion(q, i)).join('')}</div>
                <button onclick="Quiz.submitQuiz()" id="btn-submit-quiz" class="btn btn-primary btn-lg w-full mt-6"><i data-lucide="send" class="w-5 h-5"></i> Submit Answers</button>
            </div>`;
        if (window.lucide) lucide.createIcons();
    },

    renderQuestion(q, idx) {
        const type = q.type || 'mcq';
        const currentAnswer = this.answers[q.id];

        let answerHtml = '';
        if (type === 'mcq') {
            answerHtml = `<div class="space-y-2">${(q.options || []).map((opt, oi) => `
                <label class="flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all hover:bg-surface-700/50 border border-transparent ${currentAnswer === oi ? 'border-primary-500 bg-blue-500/10' : ''}" onclick="Quiz.selectAnswer(${q.id},${oi})">
                    <div class="w-5 h-5 rounded-full border-2 ${currentAnswer === oi ? 'border-primary-500 bg-primary-500' : 'border-surface-500'} flex items-center justify-center"><div class="${currentAnswer === oi ? 'w-2 h-2 rounded-full bg-[#0a0f1d]' : ''}"></div></div>
                    <span class="text-sm ${currentAnswer === oi ? 'text-blue-100' : 'text-blue-200/60'}">${escHtml(opt)}</span>
                </label>
            `).join('')}</div>`;
        } else if (type === 'fill_blank') {
            answerHtml = `
                <div class="mt-2">
                    <input type="text" class="form-input" placeholder="Type your answer here..." 
                           oninput="Quiz.selectAnswer(${q.id}, this.value)" 
                           value="${escHtml(currentAnswer || '')}">
                </div>`;
        } else if (type === 'open_response') {
            answerHtml = `
                <div class="mt-2">
                    <textarea class="form-input font-mono text-sm min-h-[200px]" 
                              placeholder="Write your response or code here..." 
                              oninput="Quiz.selectAnswer(${q.id}, this.value)"
                              onpaste="toast('Copy-paste is disabled for this question', 'warning'); return false;"
                              oncopy="return false;"
                              oncontextmenu="return false;">${escHtml(currentAnswer || '')}</textarea>
                    <p class="text-[10px] text-surface-500 mt-2 flex items-center gap-1"><i data-lucide="info" class="w-3 h-3"></i> Copy-paste and right-click are disabled to ensure integrity.</p>
                </div>`;
        }

        return `
            <div class="card animate-slide-up stagger-${Math.min(idx + 1, 6)}" id="q-${q.id}">
                <p class="font-medium text-blue-100 mb-3"><span class="text-blue-400 font-bold mr-2">Q${idx + 1}.</span>${escHtml(q.question)} ${type === 'open_response' ? '<span class="badge badge-info ml-2">Blank Page</span>' : ''}</p>
                ${answerHtml}
            </div>`;
    },

    selectAnswer(qId, value) {
        this.answers[qId] = value;
        const q = this.questions.find(q => q.id === qId);
        // Only rerender if it's MCQ to show selection state. For text inputs, rerendering on every strike would be painful.
        if (q.type === 'mcq' || !q.type) {
            const idx = this.questions.findIndex(q => q.id === qId);
            const qDiv = document.getElementById(`q-${qId}`);
            if (qDiv) { qDiv.outerHTML = this.renderQuestion(q, idx); }
            if (window.lucide) lucide.createIcons();
        }

        const answered = Object.keys(this.answers).filter(k => {
            const val = this.answers[k];
            return val !== undefined && val !== null && val !== '';
        }).length;
        const el = document.getElementById('answered-count'); if (el) el.textContent = answered;
        const prog = document.getElementById('quiz-progress'); if (prog) prog.style.width = `${(answered / this.questions.length) * 100}%`;
    },

    startTimer() {
        if (this.timer) clearInterval(this.timer);
        this.timer = setInterval(() => {
            this.timeLeft--;
            const display = document.getElementById('timer-display');
            const timerEl = document.getElementById('quiz-timer');
            if (display) display.textContent = this.formatTime(this.timeLeft);
            if (timerEl) {
                timerEl.className = `quiz-timer ${this.timeLeft > 300 ? 'quiz-timer-safe' : this.timeLeft > 60 ? 'quiz-timer-warning' : 'quiz-timer-danger'}`;
            }
            if (this.timeLeft <= 0) { clearInterval(this.timer); toast('Time is up! Submitting...', 'warning'); this.submitQuiz(); }
        }, 1000);
    },

    formatTime(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; },

    async submitQuiz() {
        if (this.timer) clearInterval(this.timer);
        const btn = document.getElementById('btn-submit-quiz');
        if (btn) { btn.disabled = true; btn.innerHTML = '<div class="spinner"></div> Submitting...'; }
        try {
            const res = await api('api/quiz.php?action=submit', 'POST', { attempt_id: this.attemptId, answers: this.answers });
            const c = document.getElementById('page-content');
            c.innerHTML = `
                <div class="max-w-lg mx-auto card text-center animate-scale-in">
                    <div class="w-20 h-20 rounded-full ${res.passed ? 'bg-green-500/15' : 'bg-yellow-500/15'} flex items-center justify-center mx-auto mb-4">
                        <i data-lucide="${res.passed ? 'trophy' : 'target'}" class="w-10 h-10 ${res.passed ? 'text-green-400' : 'text-yellow-400'}"></i>
                    </div>
                    <h2 class="text-2xl font-bold ${res.passed ? 'text-green-400' : 'text-yellow-400'} mb-2">${res.passed ? 'Quiz Passed! 🎉' : 'Quiz Completed'}</h2>
                    <div class="text-5xl font-black gradient-text my-4">${res.score}%</div>
                    <p class="text-blue-200/60">${res.correct_answers}/${res.total_questions} correct answers</p>
                    <div class="mt-4 p-3 rounded-lg bg-[#0a0f1d]0 border border-blue-500/20"><p class="text-sm text-blue-200/60"><i data-lucide="clock" class="w-4 h-4 inline"></i> Detailed results available after 24 hours</p></div>
                    <div class="flex gap-3 mt-6 justify-center">
                        <a href="/jobs" class="btn btn-secondary">Browse Jobs</a>
                        <button onclick="AICoach.getQuizFeedback(${this.attemptId})" class="btn btn-primary"><i data-lucide="sparkles" class="w-4 h-4"></i> Get AI Feedback</button>
                    </div>
                </div>`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { toast(e.message || 'Submit failed', 'error'); }
    },

    async renderResult(attemptId) {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api(`api/quiz.php?action=result&id=${attemptId}`);
            const r = res.result;
            c.innerHTML = `
                <a href="/my-quizzes" class="btn btn-ghost btn-sm mb-4"><i data-lucide="arrow-left" class="w-4 h-4"></i> Back</a>
                <div class="max-w-3xl mx-auto">
                    <div class="card mb-6 animate-slide-up"><div class="flex items-center justify-between"><div><h2 class="text-xl font-bold text-white">${escHtml(r.quiz_title)}</h2><p class="text-sm text-blue-200/60">Completed ${timeAgo(r.completed_at)}</p></div><div class="text-right"><div class="text-3xl font-black ${r.passed ? 'text-green-400' : 'text-yellow-400'}">${r.score}%</div><p class="text-sm ${r.passed ? 'text-green-400' : 'text-red-400'}">${r.passed ? 'Passed ✓' : 'Not Passed'}</p></div></div></div>
                    ${!r.is_visible ? `<div class="card text-center py-10"><i data-lucide="lock" class="w-10 h-10 text-surface-500 mx-auto mb-3"></i><h3 class="text-lg font-semibold text-surface-300">Results Locked</h3><p class="text-blue-200/60 mt-1">Detailed breakdown available at ${new Date(r.result_visible_at).toLocaleString()}</p></div>` : `
                        <div class="space-y-3">${(r.breakdown || []).map((b, i) => `
                            <div class="card animate-slide-up">
                                <p class="font-medium text-blue-100 mb-2"><span class="text-blue-400 mr-2">Q${i + 1}.</span>${escHtml(b.question)}</p>
                                ${b.type === 'mcq' || !b.type ? `
                                    <div class="space-y-1">${b.options.map((o, oi) => `
                                        <div class="flex items-center gap-2 p-2 rounded text-sm ${oi === b.correct_answer ? 'bg-green-500/10 text-green-400' : oi === b.user_answer && !b.is_correct ? 'bg-red-500/10 text-red-400' : 'text-blue-200/60'}">
                                            <span>${oi === b.correct_answer ? '✓' : oi === b.user_answer ? '✗' : '○'}</span><span>${escHtml(o)}</span>
                                        </div>`).join('')}
                                    </div>
                                ` : `
                                    <div class="p-3 rounded-lg bg-[#0a0f1d] border ${b.is_correct ? 'border-green-500/20' : 'border-red-500/20'}">
                                        <div class="flex justify-between text-xs mb-2">
                                            <span class="text-surface-500">Your Answer:</span>
                                            <span class="${b.is_correct ? 'text-green-400' : 'text-red-400'} font-bold">${b.is_correct ? 'GRADED CORRECT' : 'INCORRECT'}</span>
                                        </div>
                                        <p class="text-sm ${b.is_correct ? 'text-green-100' : 'text-red-100'} font-mono">${escHtml(b.user_answer || '(Empty)')}</p>
                                        ${!b.is_correct && b.correct_text ? `
                                            <div class="mt-2 pt-2 border-t border-surface-700/30">
                                                <span class="text-xs text-surface-500">Correct Answer:</span>
                                                <p class="text-sm text-green-400 font-mono">${escHtml(b.correct_text)}</p>
                                            </div>
                                        ` : ''}
                                    </div>
                                `}
                            </div>`).join('')}</div>
                    `}
                    ${r.ai_feedback ? `<div class="card mt-6 animate-fade-in"><h3 class="font-semibold text-blue-100 mb-3 flex items-center gap-2"><i data-lucide="sparkles" class="w-5 h-5 text-accent-400"></i> AI Feedback</h3><div class="md-content">${typeof marked !== 'undefined' ? marked.parse(r.ai_feedback) : r.ai_feedback}</div></div>` : ''}
                </div>`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<div class="text-center py-20"><p class="text-red-400">${e.message}</p></div>`; }
    },

    async renderMyAttempts() {
        const c = document.getElementById('page-content');
        c.innerHTML = `<div class="flex items-center justify-center py-20"><div class="spinner spinner-lg"></div></div>`;
        try {
            const res = await api('api/quiz.php?action=my-attempts');
            const attempts = res.attempts || [];
            c.innerHTML = `
                <div class="mb-6"><h1 class="text-2xl font-bold text-white">My Assessments</h1><p class="text-blue-200/60 mt-1">Your quiz history and results</p></div>
                ${attempts.length === 0 ? `<div class="empty-state"><div class="empty-state-icon">📝</div><p class="empty-state-title">No quizzes taken yet</p><p class="empty-state-text">Take assessments to unlock job applications</p><a href="/jobs" class="btn btn-primary mt-4">Browse Jobs</a></div>` : `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${attempts.map((a, i) => `
                        <div class="card card-hover animate-slide-up stagger-${Math.min(i + 1, 6)} cursor-pointer" onclick="App.navigate('/quiz-result/${a.id}')">
                            <div class="flex items-center justify-between mb-3"><h3 class="font-semibold text-blue-100">${escHtml(a.quiz_title)}</h3><span class="badge ${a.passed ? 'badge-success' : 'badge-danger'}">${a.passed ? 'Passed' : 'Failed'}</span></div>
                            <div class="flex items-center gap-6 text-sm text-blue-200/60"><span>Score: <strong class="${a.passed ? 'text-green-400' : 'text-red-400'}">${a.score}%</strong></span><span>${a.correct_answers}/${a.total_questions} correct</span></div>
                            <div class="flex items-center justify-between mt-3 text-xs text-surface-500"><span>${timeAgo(a.completed_at)}</span><span>${a.is_visible ? '📊 Results available' : '🔒 Results in 24h'}</span></div>
                        </div>`).join('')}</div>`}`;
            if (window.lucide) lucide.createIcons();
        } catch (e) { c.innerHTML = `<div class="text-center py-20"><p class="text-red-400">${e.message}</p></div>`; }
    }
};
