<?php
/**
 * CODINGRIM CAREER Portal - Configuration
 */

// Database Configuration
define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'skillbridge');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

// Application Settings
define('APP_NAME', 'CODINGRIM CAREER');
define('APP_URL', 'https://career.codingrim.com');
define('APP_VERSION', '1.0.0');

// Google Gemini API
define('GEMINI_API_KEY', 'YOUR_GEMINI_API_KEY_HERE');
define('GEMINI_API_URL', 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent');

// OTP Settings
define('OTP_LENGTH', 6);
define('OTP_EXPIRY_MINUTES', 5);

// Quiz Settings
define('QUIZ_RETAKE_DAYS', 7);
define('QUIZ_RESULT_VISIBILITY_HOURS', 24);

// Admin Credentials
define('ADMIN_EMAIL', 'hr.codingrim@gmail.com');

// Session Settings
define('SESSION_LIFETIME', 86400); // 24 hours

// Email Settings (Dev mode = show OTP on screen)
define('DEV_MODE', false);
define('SMTP_HOST', 'smtp.gmail.com');
define('SMTP_PORT', 587);
define('SMTP_USER', 'hr.codingrim@gmail.com');
define('SMTP_PASS', 'keiqocyaqaiocnnu');

// CORS & Headers
header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Start session
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Timezone
date_default_timezone_set('Asia/Kolkata');
