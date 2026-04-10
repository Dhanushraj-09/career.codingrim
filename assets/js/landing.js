/**
 * CODINGRIM CAREER - Landing Page Component
 */
const Landing = {
    async render() {
        const app = document.getElementById('app');

        // Use a different layout for the landing page (no sidebar)
        app.innerHTML = `
            <div class="min-h-screen bg-[#0a0f1d] text-white font-sans selection:bg-primary-500/30">
                <!-- Navigation -->
                <nav class="fixed top-0 left-0 right-0 z-[100] glass border-b border-blue-500/20 px-6 py-4">
                    <div class="max-w-7xl mx-auto flex items-center justify-between">
                        <div class="flex items-center gap-3 cursor-pointer" onclick="App.navigate('/')">
                            <img src="assets/img/logo.png?v=1.2" alt="Logo" class="h-10 w-auto object-contain">
                        </div>
                        <div class="flex items-center gap-4">
                            <a href="/jobs" class="text-sm font-medium text-blue-200/60 hover:text-white transition-colors">Find Jobs</a>
                            <a href="/login" class="btn btn-primary btn-sm px-6">Login</a>
                        </div>
                    </div>
                </nav>

                <!-- Hero Section -->
                <section class="relative pt-32 pb-20 px-6 overflow-hidden">
                    <div class="decoration-blob w-[500px] h-[500px] bg-primary-200/30 -top-48 -left-48 blur-[100px]" style="position:absolute;"></div>
                    <div class="decoration-blob w-[400px] h-[400px] bg-accent-200/30 -bottom-24 -right-24 blur-[100px]" style="position:absolute;"></div>
                    
                    <div class="max-w-7xl mx-auto relative z-10 text-center">
                        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-primary-500/20 mb-6 animate-fade-in">
                            <i data-lucide="sparkles" class="w-4 h-4 text-blue-400"></i>
                            <span class="text-xs font-bold text-blue-400 uppercase tracking-wider">AI-Powered Career Growth</span>
                        </div>
                        <h1 class="text-3xl md:text-5xl font-black mb-6 leading-tight animate-slide-up text-white">
                            Learn in-demand skills, build real projects, and <br>
                            <span class="gradient-text">land your dream job faster.</span>
                        </h1>
                        <p class="text-lg text-blue-200/60 max-w-2xl mx-auto mb-10 animate-slide-up stagger-1 leading-relaxed">
                            CODINGRIM CAREER uses advanced AI to personalize your job search, 
                            verify your skills with assessments, and guide you with professional roadmaps.
                        </p>
                        <div class="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up stagger-2">
                            <a href="/login" class="btn btn-primary btn-lg px-10 rounded-2xl shadow-xl shadow-primary-500/20">
                                Get Started Now <i data-lucide="arrow-right" class="w-5 h-5 ml-2"></i>
                            </a>
                            <a href="/jobs" class="btn btn-ghost btn-lg px-8">
                                Browse 500+ Jobs
                            </a>
                        </div>
                    </div>
                </section>

                <!-- Stats Section -->
                <section class="py-12 px-6 border-y border-blue-500/20 bg-[#0a0f1d]">
                    <div class="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
                        <div class="text-center">
                            <div class="text-3xl font-black text-white mb-1">500+</div>
                            <div class="text-xs text-surface-500 uppercase tracking-widest font-bold">Active Jobs</div>
                        </div>
                        <div class="text-center">
                            <div class="text-3xl font-black text-white mb-1">10k+</div>
                            <div class="text-xs text-surface-500 uppercase tracking-widest font-bold">Students Joined</div>
                        </div>
                        <div class="text-center">
                            <div class="text-3xl font-black text-white mb-1">200+</div>
                            <div class="text-xs text-surface-500 uppercase tracking-widest font-bold">Assessments</div>
                        </div>
                        <div class="text-center">
                            <div class="text-3xl font-black text-white mb-1">95%</div>
                            <div class="text-xs text-surface-500 uppercase tracking-widest font-bold">Placement Rate</div>
                        </div>
                    </div>
                </section>

                <!-- Job Preview Section -->
                <section class="py-24 px-6 relative" id="jobs-section">
                    <div class="max-w-7xl mx-auto">
                        <div class="flex flex-col md:flex-row items-end justify-between mb-12 gap-6">
                            <div class="max-w-xl">
                                <h2 class="text-3xl font-extrabold text-white mb-4">New Openings</h2>
                                <p class="text-blue-200/60">Curated roles from top global companies, updated daily.</p>
                            </div>
                            <a href="/jobs" class="btn btn-secondary btn-sm group">
                                View Job Portal <i data-lucide="arrow-right" class="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform"></i>
                            </a>
                        </div>
                        
                        <div id="landing-jobs-container" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div class="col-span-full flex justify-center py-20">
                                <div class="spinner spinner-lg"></div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- Features Section -->
                <section class="py-24 px-6 bg-[#0a0f1d]/40 relative overflow-hidden">
                    <div class="max-w-7xl mx-auto">
                        <div class="text-center mb-16">
                            <h2 class="text-4xl font-black text-white mb-4">Why CODINGRIM CAREER?</h2>
                            <p class="text-blue-200/60 max-w-2xl mx-auto">We don't just list jobs; we build careers using state-of-the-art AI technology.</p>
                        </div>
                        
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div class="card glass p-8 group hover:-translate-y-2 transition-all duration-300 border-indigo-500/20">
                                <div class="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                    <i data-lucide="sparkles" class="w-7 h-7 text-indigo-400"></i>
                                </div>
                                <h3 class="text-xl font-bold text-white mb-3">AI Career Coach</h3>
                                <p class="text-blue-200/60 text-sm leading-relaxed mb-4">Get personalized career roadmaps and resume match scores powered by Google Gemini AI.</p>
                                <ul class="space-y-2 text-xs text-surface-500">
                                    <li class="flex items-center gap-2"><i data-lucide="check" class="w-3 h-3 text-indigo-400"></i> Skill Gap Analysis</li>
                                    <li class="flex items-center gap-2"><i data-lucide="check" class="w-3 h-3 text-indigo-400"></i> Personalized Roadmaps</li>
                                </ul>
                            </div>
                            
                            <div class="card glass p-8 group hover:-translate-y-2 transition-all duration-300 border-emerald-500/20">
                                <div class="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                    <i data-lucide="brain" class="w-7 h-7 text-emerald-400"></i>
                                </div>
                                <h3 class="text-xl font-bold text-white mb-3">Verified Assessments</h3>
                                <p class="text-blue-200/60 text-sm leading-relaxed mb-4">Prove your expertise with our rigorous assessments and get direct interviews for top roles.</p>
                                <ul class="space-y-2 text-xs text-surface-500">
                                    <li class="flex items-center gap-2"><i data-lucide="check" class="w-3 h-3 text-emerald-400"></i> Smart Quiz System</li>
                                    <li class="flex items-center gap-2"><i data-lucide="check" class="w-3 h-3 text-emerald-400"></i> Digital Verification</li>
                                </ul>
                            </div>
                            
                            <div class="card glass p-8 group hover:-translate-y-2 transition-all duration-300 border-primary-500/20">
                                <div class="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                    <i data-lucide="send" class="w-7 h-7 text-blue-400"></i>
                                </div>
                                <h3 class="text-xl font-bold text-white mb-3">One-Click Apply</h3>
                                <p class="text-blue-200/60 text-sm leading-relaxed mb-4">Track your applications in real-time with our advanced job tracking system.</p>
                                <ul class="space-y-2 text-xs text-surface-500">
                                    <li class="flex items-center gap-2"><i data-lucide="check" class="w-3 h-3 text-blue-400"></i> Real-time Tracking</li>
                                    <li class="flex items-center gap-2"><i data-lucide="check" class="w-3 h-3 text-blue-400"></i> Instant Notifications</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- Selection Process Section -->
                <section class="py-24 px-6 relative overflow-hidden">
                    <div class="max-w-7xl mx-auto">
                        <div class="text-center mb-16">
                            <h2 class="text-4xl font-black text-white mb-4">Your Path to Career Success</h2>
                            <p class="text-blue-200/60 max-w-2xl mx-auto">Follow our streamlined 5-step process to land your dream job at CODINGRIM.</p>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                            <div class="card glass p-6 border-primary-500/10 flex flex-col items-center text-center animate-fade-in stagger-1 group">
                                <div class="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                    <i data-lucide="send" class="w-6 h-6 text-blue-400"></i>
                                </div>
                                <span class="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-2">Step 1</span>
                                <h3 class="font-bold text-white mb-1">Apply</h3>
                                <p class="text-xs text-surface-500">Pick the best role and submit application.</p>
                            </div>

                            <div class="card glass p-6 border-indigo-500/10 flex flex-col items-center text-center animate-fade-in stagger-2 group">
                                <div class="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                    <i data-lucide="brain" class="w-6 h-6 text-indigo-400"></i>
                                </div>
                                <span class="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2">Step 2</span>
                                <h3 class="font-bold text-white mb-1">Assessment</h3>
                                <p class="text-xs text-surface-500">Verify your technical skills with a quiz.</p>
                            </div>

                            <div class="card glass p-6 border-emerald-500/10 flex flex-col items-center text-center animate-fade-in stagger-3 group">
                                <div class="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                    <i data-lucide="code" class="w-6 h-6 text-emerald-400"></i>
                                </div>
                                <span class="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-2">Step 3</span>
                                <h3 class="font-bold text-white mb-1">Technical Round</h3>
                                <p class="text-xs text-surface-500">Prove your coding skills to experts.</p>
                            </div>

                            <div class="card glass p-6 border-purple-500/10 flex flex-col items-center text-center animate-fade-in stagger-4 group">
                                <div class="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                    <i data-lucide="users" class="w-6 h-6 text-purple-400"></i>
                                </div>
                                <span class="text-[10px] font-bold text-purple-400 uppercase tracking-widest mb-2">Step 4</span>
                                <h3 class="font-bold text-white mb-1">HR Interview</h3>
                                <p class="text-xs text-surface-500">Culture fit and soft skills assessment.</p>
                            </div>

                            <div class="card glass p-6 border-red-500/10 flex flex-col items-center text-center animate-fade-in stagger-5 group">
                                <div class="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center mb-4 group-hover:scale-125 transition-transform animate-pulse">
                                    <i data-lucide="trophy" class="w-6 h-6 text-red-400"></i>
                                </div>
                                <span class="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-2">Finalist</span>
                                <h3 class="font-bold text-white mb-1">Finalist</h3>
                                <p class="text-xs text-surface-500 text-red-400/80 font-medium">Top tier candidates selected!</p>
                            </div>
                        </div>
                    </div>
                </section>


                <!-- Footer -->
                <footer class="py-12 px-6 border-t border-blue-500/20 bg-[#0a0f1d]">
                    <div class="max-w-7xl mx-auto flex flex-col items-center gap-4">
                        <div class="flex items-center gap-3">
                            <img src="assets/img/logo.png?v=1.1" alt="Logo" class="h-8 w-auto object-contain">
                        </div>
                        <p class="text-xs text-blue-200/60">© 2026 CODINGRIM CAREER. Developed by CODINGRIM TECHNOLOGY SOLUTIONS PVT LTD. </p>
                    </div>
                </footer>
            </div>
        `;

        if (window.lucide) lucide.createIcons();
        this.loadRecentJobs();
    },

    async loadRecentJobs() {
        const container = document.getElementById('landing-jobs-container');
        try {
            const res = await api('api/jobs.php?action=list&per_page=3');
            const jobs = res.jobs || [];

            if (jobs.length === 0) {
                container.innerHTML = `<div class="col-span-full text-center text-surface-500">No jobs posted yet.</div>`;
                return;
            }

            container.innerHTML = jobs.map((j, i) => `
                <div class="card glass card-hover card-glow animate-slide-up stagger-${i + 1} cursor-pointer group" onclick="App.navigate('/job/${j.slug || j.id}')">
                    <div class="flex items-start justify-between mb-4">
                        <div class="flex-1">
                            <div class="flex items-center gap-2 mb-1">
                                <h3 class="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">${escHtml(j.title)}</h3>
                            </div>
                            <div class="flex items-center gap-2 text-sm text-blue-200/60">
                                <i data-lucide="building-2" class="w-4 h-4"></i>
                                <span>${escHtml(j.company)}</span>
                            </div>
                        </div>
                        ${statusBadge(j.type)}
                    </div>
                    <p class="text-sm text-blue-200/60 line-clamp-2 mb-6">${escHtml(j.description).substring(0, 100)}...</p>
                    <div class="flex items-center justify-between mt-auto pt-4 border-t border-blue-500/20">
                        <div class="flex items-center gap-3 text-xs text-surface-500">
                             ${j.location ? `<span class="flex items-center gap-1"><i data-lucide="map-pin" class="w-3 h-3"></i>${escHtml(j.location)}</span>` : ''}
                             ${j.salary_range ? `<span class="flex items-center gap-1"><i data-lucide="banknote" class="w-3 h-3"></i>${escHtml(j.salary_range)}</span>` : ''}
                        </div>
                        <span class="text-blue-400 text-xs font-bold flex items-center gap-1 group-hover:underline">
                            Details <i data-lucide="chevron-right" class="w-3 h-3"></i>
                        </span>
                    </div>
                </div>
            `).join('');

            if (window.lucide) lucide.createIcons();
        } catch (e) {
            container.innerHTML = `<p class="col-span-full text-red-400 text-center">Failed to load jobs.</p>`;
        }
    }
};
