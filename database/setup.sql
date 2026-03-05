-- FXI Global Career Career Portal - Database Setup
-- Run this script to create the database and all tables

CREATE DATABASE IF NOT EXISTS skillbridge CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE skillbridge;

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) DEFAULT NULL,
    name VARCHAR(255) NOT NULL DEFAULT '',
    role ENUM('student', 'admin') NOT NULL DEFAULT 'student',
    is_verified TINYINT(1) NOT NULL DEFAULT 0,
    is_blocked TINYINT(1) NOT NULL DEFAULT 0,
    avatar_url VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- OTP CODES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS otp_codes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    email VARCHAR(255) NOT NULL,
    otp_code VARCHAR(10) NOT NULL,
    expires_at DATETIME NOT NULL,
    is_used TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- STUDENT PROFILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS student_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    phone VARCHAR(20) DEFAULT NULL,
    date_of_birth DATE DEFAULT NULL,
    location VARCHAR(255) DEFAULT NULL,
    education JSON DEFAULT NULL,
    skills JSON DEFAULT NULL,
    projects JSON DEFAULT NULL,
    certifications JSON DEFAULT NULL,
    experience JSON DEFAULT NULL,
    summary TEXT DEFAULT NULL,
    resume_url VARCHAR(500) DEFAULT NULL,
    linkedin_url VARCHAR(500) DEFAULT NULL,
    github_url VARCHAR(500) DEFAULT NULL,
    portfolio_url VARCHAR(500) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- JOBS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    company VARCHAR(255) NOT NULL,
    type ENUM('full-time', 'part-time', 'internship') NOT NULL DEFAULT 'full-time',
    description TEXT NOT NULL,
    requirements TEXT DEFAULT NULL,
    responsibilities TEXT DEFAULT NULL,
    location VARCHAR(255) DEFAULT NULL,
    salary_range VARCHAR(100) DEFAULT NULL,
    quiz_id INT DEFAULT NULL,
    status ENUM('active', 'closed', 'draft') NOT NULL DEFAULT 'active',
    application_deadline DATE DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- QUIZZES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS quizzes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT DEFAULT NULL,
    duration_minutes INT NOT NULL DEFAULT 30,
    passing_score INT NOT NULL DEFAULT 60,
    questions JSON NOT NULL,
    total_questions INT NOT NULL DEFAULT 0,
    created_by INT DEFAULT NULL,
    status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Add FK for jobs.quiz_id after quizzes table exists
ALTER TABLE jobs ADD FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE SET NULL;

-- ============================================================
-- QUIZ ATTEMPTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS quiz_attempts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    quiz_id INT NOT NULL,
    score INT NOT NULL DEFAULT 0,
    total_questions INT NOT NULL DEFAULT 0,
    correct_answers INT NOT NULL DEFAULT 0,
    answers JSON DEFAULT NULL,
    passed TINYINT(1) NOT NULL DEFAULT 0,
    started_at DATETIME NOT NULL,
    completed_at DATETIME DEFAULT NULL,
    result_visible_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- APPLICATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    job_id INT NOT NULL,
    status ENUM('applied', 'under_review', 'shortlisted', 'selected', 'rejected') NOT NULL DEFAULT 'applied',
    professional_summary TEXT DEFAULT NULL,
    cover_letter TEXT DEFAULT NULL,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_application (user_id, job_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- NOTIFICATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT DEFAULT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'success', 'warning', 'alert', 'system') NOT NULL DEFAULT 'info',
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    is_broadcast TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- EMAIL TEMPLATES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS email_templates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    subject VARCHAR(500) NOT NULL,
    body TEXT NOT NULL,
    placeholders JSON DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- AI FEEDBACK TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS ai_feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    quiz_attempt_id INT DEFAULT NULL,
    feedback_type ENUM('quiz_review', 'resume_advice', 'interview_prep', 'career_path') NOT NULL DEFAULT 'quiz_review',
    prompt_text TEXT DEFAULT NULL,
    feedback_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (quiz_attempt_id) REFERENCES quiz_attempts(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_otp_email ON otp_codes(email);
CREATE INDEX idx_otp_expires ON otp_codes(expires_at);
CREATE INDEX idx_jobs_type ON jobs(type);
CREATE INDEX idx_jobs_status ON jobs(status);
CREATE INDEX idx_quiz_attempts_user ON quiz_attempts(user_id);
CREATE INDEX idx_quiz_attempts_quiz ON quiz_attempts(quiz_id);
CREATE INDEX idx_applications_user ON applications(user_id);
CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_status ON applications(status);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(is_read);

-- ============================================================
-- SEED DATA: Admin User
-- ============================================================
INSERT INTO users (email, name, role) VALUES ('admin@0gmail.com', 'Admin', 'admin')
ON DUPLICATE KEY UPDATE name = 'Admin';

-- ============================================================
-- SEED DATA: Default Email Templates
-- ============================================================
INSERT INTO email_templates (name, subject, body, placeholders) VALUES
('otp_verification', 'Your FXI Global Career OTP Code', '<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:30px;background:#f8fafc;border-radius:12px;"><h2 style="color:#6366f1;">FXI Global Career</h2><p>Hi {{name}},</p><p>Your OTP verification code is:</p><h1 style="text-align:center;color:#6366f1;font-size:36px;letter-spacing:8px;background:#eef2ff;padding:20px;border-radius:8px;">{{otp}}</h1><p>This code expires in 10 minutes.</p><p style="color:#94a3b8;font-size:12px;">If you did not request this, please ignore this email.</p></div>', '["name", "otp"]'),
('application_selected', 'Congratulations! You have been selected', '<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:30px;background:#f0fdf4;border-radius:12px;"><h2 style="color:#22c55e;">🎉 Congratulations, {{name}}!</h2><p>We are thrilled to inform you that you have been <strong>selected</strong> for the position of <strong>{{job_title}}</strong> at <strong>{{company}}</strong>.</p><p>Our team will reach out to you shortly with next steps.</p><p style="color:#94a3b8;font-size:12px;">— FXI Global Career Team</p></div>', '["name", "job_title", "company"]'),
('application_shortlisted', 'You have been shortlisted!', '<div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:30px;background:#eff6ff;border-radius:12px;"><h2 style="color:#3b82f6;">📋 Good News, {{name}}!</h2><p>Your application for <strong>{{job_title}}</strong> at <strong>{{company}}</strong> has been <strong>shortlisted</strong>.</p><p>Please stay tuned for further updates.</p><p style="color:#94a3b8;font-size:12px;">— FXI Global Career Team</p></div>', '["name", "job_title", "company"]')
ON DUPLICATE KEY UPDATE name = name;

-- ============================================================
-- SEED DATA: Sample Quiz
-- ============================================================
INSERT INTO quizzes (title, description, duration_minutes, passing_score, total_questions, questions) VALUES
('Full Stack Development Assessment', 'Test your knowledge of full-stack web development including HTML, CSS, JavaScript, and backend technologies.', 30, 60, 10,
'[
    {"id":1,"question":"What does HTML stand for?","options":["Hyper Text Markup Language","High Tech Modern Language","Hyper Transfer Markup Language","Home Tool Markup Language"],"correct":0},
    {"id":2,"question":"Which CSS property is used to create a flexbox layout?","options":["display: block","display: flex","display: grid","display: inline"],"correct":1},
    {"id":3,"question":"What is the output of typeof null in JavaScript?","options":["null","undefined","object","boolean"],"correct":2},
    {"id":4,"question":"Which HTTP method is used to update a resource?","options":["GET","POST","PUT","DELETE"],"correct":2},
    {"id":5,"question":"What does REST stand for?","options":["Representational State Transfer","Remote Execution Service Technology","Rapid Enterprise Software Testing","Real-time Event Stream Transfer"],"correct":0},
    {"id":6,"question":"Which SQL command is used to retrieve data?","options":["GET","FETCH","SELECT","RETRIEVE"],"correct":2},
    {"id":7,"question":"What is a closure in JavaScript?","options":["A way to close the browser","A function with access to its outer scope","A CSS animation technique","A type of HTML element"],"correct":1},
    {"id":8,"question":"Which PHP function is used to connect to MySQL?","options":["mysql_open()","db_connect()","mysqli_connect()","php_mysql()"],"correct":2},
    {"id":9,"question":"What does JSON stand for?","options":["JavaScript Object Notation","Java Standard Object Notation","JavaScript Online Networking","Java Syntax Object Names"],"correct":0},
    {"id":10,"question":"Which of the following is NOT a JavaScript framework?","options":["React","Angular","Laravel","Vue"],"correct":2}
]');

-- ============================================================
-- SEED DATA: Sample Jobs
-- ============================================================
INSERT INTO jobs (title, company, type, description, requirements, responsibilities, location, salary_range, quiz_id, status) VALUES
('Full Stack Developer', 'TechCorp Solutions', 'full-time', 'We are looking for a talented Full Stack Developer to join our growing team. You will work on building scalable web applications using modern technologies.', 'Bachelor''s degree in Computer Science or related field\nStrong proficiency in JavaScript, HTML, CSS\nExperience with React or Vue.js\nKnowledge of Node.js or PHP\nFamiliarity with MySQL or PostgreSQL', 'Design and develop web applications\nWrite clean, maintainable code\nCollaborate with cross-functional teams\nParticipate in code reviews\nOptimize applications for performance', 'Bangalore, India', '₹6,00,000 - ₹12,00,000', 1, 'active'),
('Frontend Developer Intern', 'InnovateTech', 'internship', 'Join our frontend team as an intern and gain hands-on experience building beautiful, responsive user interfaces.', 'Currently pursuing B.Tech/B.E in CS or IT\nBasic knowledge of HTML, CSS, JavaScript\nEagerness to learn React.js\nGood communication skills', 'Assist in developing UI components\nLearn and implement responsive designs\nParticipate in daily standups\nWrite unit tests', 'Remote', '₹15,000/month', NULL, 'active'),
('Backend Developer', 'DataFlow Systems', 'full-time', 'Looking for a Backend Developer to build robust APIs and microservices for our enterprise data platform.', 'Strong PHP/Python skills\nExperience with RESTful API design\nMySQL/PostgreSQL expertise\nUnderstanding of MVC architecture\nVersion control with Git', 'Design and implement REST APIs\nOptimize database queries\nWrite comprehensive documentation\nMentor junior developers', 'Hyderabad, India', '₹8,00,000 - ₹15,00,000', NULL, 'active'),
('UI/UX Design Intern', 'CreativeMinds Studio', 'internship', 'Exciting opportunity for aspiring designers to work on real-world projects and build their portfolio.', 'Knowledge of Figma or Adobe XD\nBasic understanding of design principles\nPortfolio of personal or academic projects\nAttention to detail', 'Create wireframes and prototypes\nConduct user research\nDesign UI components\nCollaborate with developers', 'Mumbai, India', '₹12,000/month', NULL, 'active'),
('Data Analyst (Part-time)', 'Analytics Pro', 'part-time', 'Part-time Data Analyst role perfect for students. Work with real datasets and deliver business insights.', 'Proficiency in Excel and SQL\nBasic knowledge of Python/R\nStatistical analysis skills\nData visualization experience', 'Analyze business data\nCreate dashboards and reports\nIdentify trends and patterns\nPresent findings to stakeholders', 'Chennai, India', '₹20,000/month', NULL, 'active');
