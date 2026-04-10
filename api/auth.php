<?php
/**
 * CODINGRIM CAREER - Authentication API
 * Endpoints: send-otp, verify-otp, admin-login, logout, check-session
 */

require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/functions.php';
require_once __DIR__ . '/../includes/mailer.php';

$method = getMethod();
$action = getParam('action', '');

switch ($action) {
    case 'send-otp':
        handleSendOTP();
        break;
    case 'verify-otp':
        handleVerifyOTP();
        break;
    case 'admin-login':
        handleAdminLogin();
        break;
    case 'logout':
        handleLogout();
        break;
    case 'check-session':
        handleCheckSession();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * Send OTP to user email
 */
function handleSendOTP() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $data = getRequestBody();
    $email = sanitize($data['email'] ?? '');
    
    if (empty($email) || !isValidEmail($email)) {
        errorResponse('Please enter a valid email address');
    }
    
    // Check if email belongs to an admin
    $db = getDB();
    $stmt = $db->prepare("SELECT role FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $userCheck = $stmt->fetch();
    
    if ($userCheck && $userCheck['role'] === 'admin') {
        errorResponse('Admin accounts use direct login via the Admin tab');
    }
    
    // Rate limit check: Check if an OTP was sent within the last 60 seconds
    $stmt = $db->prepare("SELECT created_at FROM otp_codes WHERE email = ? ORDER BY created_at DESC LIMIT 1");
    $stmt->execute([$email]);
    $lastOTP = $stmt->fetch();
    
    if ($lastOTP && (time() - strtotime($lastOTP['created_at'])) < 60) {
        errorResponse('Please wait 60 seconds before requesting a new OTP');
    }
    
    // Find or create user
    $stmt = $db->prepare("SELECT id, name, is_blocked FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if ($user && $user['is_blocked']) {
        errorResponse('Your account has been blocked. Contact admin.');
    }
    
    if (!$user) {
        // Create new student user
        $stmt = $db->prepare("INSERT INTO users (email, role) VALUES (?, 'student')");
        $stmt->execute([$email]);
        $userId = $db->lastInsertId();
        
        // Create empty profile
        $stmt = $db->prepare("INSERT INTO student_profiles (user_id) VALUES (?)");
        $stmt->execute([$userId]);
    } else {
        $userId = $user['id'];
    }
    
    // Invalidate previous OTPs
    $stmt = $db->prepare("UPDATE otp_codes SET is_used = 1 WHERE email = ? AND is_used = 0");
    $stmt->execute([$email]);
    
    // Generate new OTP
    $otp = generateOTP(OTP_LENGTH);
    $expiresAt = date('Y-m-d H:i:s', strtotime('+' . OTP_EXPIRY_MINUTES . ' minutes'));
    
    $stmt = $db->prepare("INSERT INTO otp_codes (user_id, email, otp_code, expires_at) VALUES (?, ?, ?, ?)");
    $stmt->execute([$userId, $email, $otp, $expiresAt]);
    
    // Send OTP email
    $sent = sendOTP($email, $otp);
    if (!$sent) {
        errorResponse('Failed to send OTP email. Please check your SMTP settings or try again later.');
    }
    
    $response = ['success' => true, 'message' => 'OTP sent to your email'];
    
    // In dev mode, include OTP in response for testing
    if (DEV_MODE) {
        $response['dev_otp'] = $otp;
    }
    
    jsonResponse($response);
}

/**
 * Verify OTP and login
 */
function handleVerifyOTP() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $data = getRequestBody();
    $email = sanitize($data['email'] ?? '');
    $otp = sanitize($data['otp'] ?? '');
    
    if (empty($email) || empty($otp)) {
        errorResponse('Email and OTP are required');
    }
    
    $db = getDB();
    
    // Find valid OTP
    $stmt = $db->prepare("SELECT oc.*, u.id as uid, u.name, u.role, u.is_blocked 
                          FROM otp_codes oc 
                          JOIN users u ON oc.user_id = u.id 
                          WHERE oc.email = ? AND oc.otp_code = ? AND oc.is_used = 0 AND oc.expires_at > NOW()
                          ORDER BY oc.created_at DESC LIMIT 1");
    $stmt->execute([$email, $otp]);
    $otpRecord = $stmt->fetch();
    
    if (!$otpRecord) {
        errorResponse('Invalid or expired OTP');
    }
    
    if ($otpRecord['is_blocked']) {
        errorResponse('Your account has been blocked. Contact admin.');
    }
    
    // Mark OTP as used
    $stmt = $db->prepare("UPDATE otp_codes SET is_used = 1 WHERE id = ?");
    $stmt->execute([$otpRecord['id']]);
    
    // Mark user as verified
    $stmt = $db->prepare("UPDATE users SET is_verified = 1 WHERE id = ?");
    $stmt->execute([$otpRecord['uid']]);
    
    // Login user
    loginUser($otpRecord['uid']);
    
    successResponse([
        'user' => [
            'id' => $otpRecord['uid'],
            'email' => $email,
            'name' => $otpRecord['name'],
            'role' => $otpRecord['role']
        ]
    ], 'Login successful');
}

/**
 * Admin login - Step 1: Verify email & password, then send OTP
 */
function handleAdminLogin() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $data = getRequestBody();
    $email = sanitize($data['email'] ?? '');
    $password = $data['password'] ?? '';
    
    $db = getDB();
    $stmt = $db->prepare("SELECT id, email, name, role, password FROM users WHERE email = ? AND role = 'admin'");
    $stmt->execute([$email]);
    $admin = $stmt->fetch();
    
    if (!$admin || !password_verify($password, $admin['password'])) {
        errorResponse('Invalid admin credentials');
    }
    
    // Valid password - now send OTP
    $otp = generateOTP(OTP_LENGTH);
    $expiresAt = date('Y-m-d H:i:s', strtotime('+' . OTP_EXPIRY_MINUTES . ' minutes'));
    
    // Invalidate previous OTPs
    $stmt = $db->prepare("UPDATE otp_codes SET is_used = 1 WHERE email = ? AND is_used = 0");
    $stmt->execute([$email]);
    
    $stmt = $db->prepare("INSERT INTO otp_codes (user_id, email, otp_code, expires_at) VALUES (?, ?, ?, ?)");
    $stmt->execute([$admin['id'], $email, $otp, $expiresAt]);
    
    // Send OTP email
    $sent = sendOTP($email, $otp);
    if (!$sent) {
        errorResponse('Failed to send OTP email');
    }
    
    $response = ['success' => true, 'message' => 'OTP sent to admin email'];
    if (DEV_MODE) {
        $response['dev_otp'] = $otp;
    }
    
    jsonResponse($response);
}

/**
 * Logout
 */
function handleLogout() {
    logoutUser();
    successResponse([], 'Logged out successfully');
}

/**
 * Check current session
 */
function handleCheckSession() {
    if (!isLoggedIn()) {
        jsonResponse(['success' => false, 'authenticated' => false]);
    }
    
    $user = getCurrentUser();
    if (!$user) {
        logoutUser();
        jsonResponse(['success' => false, 'authenticated' => false]);
    }
    
    jsonResponse([
        'success' => true,
        'authenticated' => true,
        'user' => $user
    ]);
}
