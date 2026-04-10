const Auth = {
    otpEmail: '',
    devOtp: '',
    resendTimer: 0,
    timerInterval: null,
    isAdminFlow: false,

    renderLogin(container, type = 'student') {
        this.isAdminFlow = (type === 'admin');
        container.innerHTML = `
            <div class="min-h-screen hero-gradient flex items-center justify-center p-4 relative overflow-hidden">
                <!-- Back Button -->
                <a href="/" class="absolute top-6 left-6 z-50 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0a0f1d]/80 border border-blue-500/20 text-blue-200/60 hover:text-white hover:bg-surface-100 transition-all group">
                    <i data-lucide="arrow-left" class="w-4 h-4 group-hover:-translate-x-1 transition-transform"></i>
                    <span class="text-sm font-medium">Back to Home</span>
                </a>

                <!-- Decorative blobs -->
                <div class="decoration-blob w-96 h-96 bg-primary-500 -top-48 -left-48" style="position:absolute;"></div>
                <div class="decoration-blob w-72 h-72 bg-accent-500 -bottom-36 -right-36" style="position:absolute;"></div>

                <div class="w-full max-w-md relative z-10">
                    <!-- Logo -->
                    <div class="text-center mb-8 animate-fade-in">
                        <img src="assets/img/logo.png" alt="Logo" class="w-20 h-20 mx-auto mb-4 animate-float object-contain">
                        <h1 class="text-3xl font-black gradient-text">CODINGRIM CAREER</h1>
                        <p class="text-blue-200/60 mt-2">Bridge the gap to your dream career</p>
                    </div>

                    <!-- Login Card -->
                    <div class="glass-card card-glow p-8 animate-slide-up stagger-2">
                        <!-- Tabs Hidden as per user request -->
                        <div class="tab-nav mb-6 hidden">
                            <button class="tab-btn ${type === 'student' ? 'tab-btn-active' : ''} flex-1" id="tab-student" onclick="Auth.switchTab('student')">Student Login</button>
                            <button class="tab-btn ${type === 'admin' ? 'tab-btn-active' : ''} flex-1" id="tab-admin" onclick="Auth.switchTab('admin')">Admin Login</button>
                        </div>

                        <!-- Student Login Form -->
                        <div id="form-student" class="${type !== 'student' ? 'hidden' : ''}">
                            <div id="step-email">
                                <h3 class="text-lg font-semibold text-blue-100 mb-1">Welcome back!</h3>
                                <p class="text-sm text-blue-200/60 mb-6">Enter your email to receive an OTP</p>
                                <div class="mb-4">
                                    <label class="form-label">Email Address</label>
                                    <input type="email" id="login-email" class="form-input" placeholder="you@example.com" onkeydown="if(event.key==='Enter')Auth.sendOTP()">
                                </div>
                                <button onclick="Auth.sendOTP()" id="btn-send-otp" class="btn btn-primary w-full btn-lg">
                                    Send OTP <i data-lucide="arrow-right" class="w-4 h-4"></i>
                                </button>
                            </div>

                            <div id="step-otp" class="hidden">
                                <h3 class="text-lg font-semibold text-blue-100 mb-1">Verify OTP</h3>
                                <p class="text-sm text-blue-200/60 mb-6">Enter the 6-digit code sent to <span id="otp-email-display" class="text-blue-400 font-medium"></span></p>
                                <div id="dev-otp-display" class="hidden mb-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-center">
                                    <p class="text-xs text-yellow-400 mb-1">Dev Mode OTP:</p>
                                    <p class="text-2xl font-bold text-yellow-300 tracking-widest" id="dev-otp-value"></p>
                                </div>
                                <div class="otp-container mb-6" id="otp-inputs"></div>
                                <button onclick="Auth.verifyOTP()" id="btn-verify-otp" class="btn btn-primary w-full btn-lg">
                                    Verify & Login <i data-lucide="check" class="w-4 h-4"></i>
                                </button>
                                
                                <div class="text-center mt-6">
                                    <p class="text-sm text-blue-200/60" id="timer-text">
                                        Didn't receive code? <span id="resend-countdown" class="text-blue-400 font-bold">00:00</span>
                                    </p>
                                    <button onclick="Auth.resendOTP()" id="btn-resend" class="text-blue-400 font-semibold text-sm hover:underline hidden">
                                        Resend OTP Code
                                    </button>
                                </div>

                                <button onclick="Auth.backToEmail()" class="btn btn-ghost w-full mt-4 text-sm">
                                    <i data-lucide="arrow-left" class="w-4 h-4"></i> Change email
                                </button>
                            </div>
                        </div>

                        <!-- Admin Login Form -->
                        <div id="form-admin" class="${type !== 'admin' ? 'hidden' : ''}">
                            <h3 class="text-lg font-semibold text-blue-100 mb-1">Admin Access</h3>
                            <p class="text-sm text-blue-200/60 mb-6">Login with admin credentials</p>
                            <div class="mb-4">
                                <label class="form-label">Admin Email</label>
                                <input type="email" id="admin-email" class="form-input" placeholder="admin@example.com" value="${type === 'admin' ? '' : ''}">
                            </div>
                            <div class="mb-4">
                                <label class="form-label">Password</label>
                                <input type="password" id="admin-password" class="form-input" placeholder="••••••••" onkeydown="if(event.key==='Enter')Auth.adminLogin()">
                            </div>
                            <button onclick="Auth.adminLogin()" id="btn-admin-login" class="btn btn-primary w-full btn-lg">
                                Next: Send OTP <i data-lucide="shield" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>

                    <!-- Footer -->
                    <p class="text-center text-surface-500 text-xs mt-6 animate-fade-in stagger-4">
                        Automated skill verification • AI-powered career coaching
                    </p>
                </div>
            </div>
        `;
        if (window.lucide) lucide.createIcons();
    },

    switchTab(tab) {
        document.getElementById('tab-student').className = `tab-btn flex-1 ${tab === 'student' ? 'tab-btn-active' : ''}`;
        document.getElementById('tab-admin').className = `tab-btn flex-1 ${tab === 'admin' ? 'tab-btn-active' : ''}`;
        document.getElementById('form-student').classList.toggle('hidden', tab !== 'student');
        document.getElementById('form-admin').classList.toggle('hidden', tab !== 'admin');
    },

    async sendOTP() {
        const email = document.getElementById('login-email').value.trim();
        if (!email) { toast('Please enter your email', 'warning'); return; }

        const btn = document.getElementById('btn-send-otp');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Sending...';

        try {
            const res = await api('api/auth.php?action=send-otp', 'POST', { email });
            this.otpEmail = email;
            this.isAdminFlow = false;

            // Show OTP step
            document.getElementById('step-email').classList.add('hidden');
            const otpStep = document.getElementById('step-otp');
            otpStep.classList.remove('hidden');
            document.getElementById('otp-email-display').textContent = email;

            // Dev mode: show OTP
            if (res.dev_otp) {
                this.devOtp = res.dev_otp;
                document.getElementById('dev-otp-display').classList.remove('hidden');
                document.getElementById('dev-otp-value').textContent = res.dev_otp;
            }

            // Create OTP inputs
            this.createOTPInputs();
            this.startCountdown(60);
            toast('OTP sent to your email!', 'success');
        } catch (e) {
            toast(e.message || 'Failed to send OTP', 'error');
        }
        btn.disabled = false;
        btn.innerHTML = 'Send OTP <i data-lucide="arrow-right" class="w-4 h-4"></i>';
        if (window.lucide) lucide.createIcons();
    },

    startCountdown(seconds) {
        this.resendTimer = seconds;
        const display = document.getElementById('resend-countdown');
        const timerText = document.getElementById('timer-text');
        const resendBtn = document.getElementById('btn-resend');

        timerText.classList.remove('hidden');
        resendBtn.classList.add('hidden');

        clearInterval(this.timerInterval);
        this.timerInterval = setInterval(() => {
            const mins = Math.floor(this.resendTimer / 60);
            const secs = this.resendTimer % 60;
            display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

            if (this.resendTimer <= 0) {
                clearInterval(this.timerInterval);
                timerText.classList.add('hidden');
                resendBtn.classList.remove('hidden');
            }
            this.resendTimer--;
        }, 1000);
    },

    async resendOTP() {
        const btn = document.getElementById('btn-resend');
        btn.disabled = true;
        btn.textContent = 'Sending...';

        try {
            await api('api/auth.php?action=send-otp', 'POST', { email: this.otpEmail });
            this.startCountdown(60);
            toast('New OTP sent!', 'success');
        } catch (e) {
            toast(e.message || 'Failed to resend OTP', 'error');
            btn.disabled = false;
            btn.textContent = 'Resend OTP Code';
        }
    },

    createOTPInputs() {
        const container = document.getElementById('otp-inputs');
        container.innerHTML = '';
        for (let i = 0; i < 6; i++) {
            const input = document.createElement('input');
            input.type = 'text';
            input.maxLength = 1;
            input.className = 'otp-input';
            input.dataset.index = i;
            input.addEventListener('input', (e) => this.handleOTPInput(e, i));
            input.addEventListener('keydown', (e) => this.handleOTPKeydown(e, i));
            input.addEventListener('paste', (e) => this.handleOTPPaste(e));
            container.appendChild(input);
        }
        container.children[0].focus();
    },

    handleOTPInput(e, idx) {
        const val = e.target.value;
        if (val && !/^\d$/.test(val)) { e.target.value = ''; return; }
        if (val) {
            e.target.classList.add('filled');
            const next = e.target.parentElement.children[idx + 1];
            if (next) next.focus();
        }
    },

    handleOTPKeydown(e, idx) {
        if (e.key === 'Backspace' && !e.target.value) {
            const prev = e.target.parentElement.children[idx - 1];
            if (prev) { prev.focus(); prev.value = ''; prev.classList.remove('filled'); }
        }
        if (e.key === 'Enter') this.verifyOTP();
    },

    handleOTPPaste(e) {
        e.preventDefault();
        const paste = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
        const inputs = document.querySelectorAll('.otp-input');
        paste.split('').forEach((ch, i) => {
            if (inputs[i]) { inputs[i].value = ch; inputs[i].classList.add('filled'); }
        });
        if (inputs[paste.length]) inputs[paste.length].focus();
        else if (inputs[5]) inputs[5].focus();
    },

    async verifyOTP() {
        const inputs = document.querySelectorAll('.otp-input');
        const otp = Array.from(inputs).map(i => i.value).join('');
        if (otp.length !== 6) { toast('Please enter the complete 6-digit OTP', 'warning'); return; }

        const btn = document.getElementById('btn-verify-otp');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Verifying...';

        try {
            const res = await api('api/auth.php?action=verify-otp', 'POST', { email: this.otpEmail, otp });
            App.user = res.user;
            toast('Welcome to CODINGRIM CAREER!', 'success');

            // Check if name is set
            if (!res.user.name || res.user.name === '') {
                setTimeout(() => this.askName(), 500);
            } else {
                const redirect = localStorage.getItem('redirectAfterLogin');
                if (redirect) {
                    localStorage.removeItem('redirectAfterLogin');
                    App.navigate(redirect);
                } else {
                    App.navigate(res.user.role === 'admin' ? '/admin-dashboard' : '/dashboard');
                }
            }
        } catch (e) {
            toast(e.message || 'Invalid OTP', 'error');
            btn.disabled = false;
            btn.innerHTML = 'Verify & Login <i data-lucide="check" class="w-4 h-4"></i>';
            if (window.lucide) lucide.createIcons();
        }
    },

    askName() {
        openModal(`
            <div class="p-6">
                <h3 class="text-xl font-bold text-white mb-2">Welcome to CODINGRIM CAREER! 🎉</h3>
                <p class="text-sm text-blue-200/60 mb-5">What should we call you?</p>
                <input type="text" id="new-user-name" class="form-input mb-4" placeholder="Enter your full name" autofocus>
                <button onclick="Auth.saveName()" class="btn btn-primary w-full">Continue</button>
            </div>
        `);
    },

    async saveName() {
        const name = document.getElementById('new-user-name').value.trim();
        if (!name) { toast('Please enter your name', 'warning'); return; }
        try {
            await api('api/student.php?action=update-name', 'POST', { name });
            App.user.name = name;
            closeModal();

            const redirect = localStorage.getItem('redirectAfterLogin');
            if (redirect) {
                localStorage.removeItem('redirectAfterLogin');
                App.navigate(redirect);
            } else {
                App.navigate('/dashboard');
            }
        } catch (e) {
            toast(e.message, 'error');
        }
    },

    async adminLogin() {
        const email = document.getElementById('admin-email').value;
        const password = document.getElementById('admin-password').value;
        if (!password) { toast('Please enter the admin password', 'warning'); return; }

        const btn = document.getElementById('btn-admin-login');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Verifying...';

        try {
            const res = await api('api/auth.php?action=admin-login', 'POST', { email, password });
            this.otpEmail = email;
            this.isAdminFlow = true;

            // Switch to OTP step
            document.getElementById('form-admin').classList.add('hidden');
            document.getElementById('form-student').classList.remove('hidden'); // Show student form container
            document.getElementById('step-email').classList.add('hidden'); // But hide email step
            const otpStep = document.getElementById('step-otp');
            otpStep.classList.remove('hidden');
            document.getElementById('otp-email-display').textContent = email;

            // Dev mode: show OTP
            if (res.dev_otp) {
                this.devOtp = res.dev_otp;
                document.getElementById('dev-otp-display').classList.remove('hidden');
                document.getElementById('dev-otp-value').textContent = res.dev_otp;
            }

            this.createOTPInputs();
            this.startCountdown(60);
            toast('Password verified! OTP sent to your email.', 'success');
        } catch (e) {
            toast(e.message || 'Admin login failed', 'error');
            btn.disabled = false;
            btn.innerHTML = 'Next: Send OTP <i data-lucide="shield" class="w-4 h-4"></i>';
            if (window.lucide) lucide.createIcons();
        }
    },

    backToEmail() {
        document.getElementById('step-otp').classList.add('hidden');
        if (this.isAdminFlow) {
            document.getElementById('form-admin').classList.remove('hidden');
            document.getElementById('form-student').classList.add('hidden');
        } else {
            document.getElementById('step-email').classList.remove('hidden');
        }
    }
};
