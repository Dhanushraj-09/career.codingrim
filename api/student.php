<?php
/**
 * FXI Global Career - Student Profile API
 */

require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'get':
        handleGetProfile();
        break;
    case 'update':
        handleUpdateProfile();
        break;
    case 'update-name':
        handleUpdateName();
        break;
    case 'dashboard':
        handleDashboard();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * Get student profile
 */
function handleGetProfile() {
    $user = requireLogin();
    $db = getDB();
    
    $stmt = $db->prepare("SELECT sp.*, u.email, u.name, u.avatar_url, u.created_at as member_since
                          FROM student_profiles sp 
                          JOIN users u ON sp.user_id = u.id 
                          WHERE sp.user_id = ?");
    $stmt->execute([$user['id']]);
    $profile = $stmt->fetch();
    
    if (!$profile) {
        // Create profile if doesn't exist
        $stmt = $db->prepare("INSERT INTO student_profiles (user_id) VALUES (?)");
        $stmt->execute([$user['id']]);
        
        $profile = [
            'user_id' => $user['id'],
            'email' => $user['email'],
            'name' => $user['name'],
            'phone' => null,
            'education' => null,
            'skills' => null,
            'projects' => null,
            'certifications' => null,
            'experience' => null,
            'summary' => null,
            'member_since' => $user['created_at']
        ];
    }
    
    // Parse JSON fields
    $jsonFields = ['education', 'skills', 'projects', 'certifications', 'experience'];
    foreach ($jsonFields as $field) {
        if (isset($profile[$field]) && is_string($profile[$field])) {
            $profile[$field] = json_decode($profile[$field], true) ?: [];
        } else {
            $profile[$field] = [];
        }
    }
    
    successResponse(['profile' => $profile]);
}

/**
 * Update student profile
 */
function handleUpdateProfile() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $data = getRequestBody();
    $db = getDB();
    
    // Build update query dynamically
    $allowedFields = ['phone', 'date_of_birth', 'location', 'summary', 'resume_url', 'linkedin_url', 'github_url', 'portfolio_url'];
    $jsonFields = ['education', 'skills', 'projects', 'certifications', 'experience'];
    
    $updates = [];
    $params = [];
    
    foreach ($allowedFields as $field) {
        if (isset($data[$field])) {
            $updates[] = "$field = ?";
            $params[] = sanitize($data[$field]);
        }
    }
    
    foreach ($jsonFields as $field) {
        if (isset($data[$field])) {
            $updates[] = "$field = ?";
            $params[] = json_encode($data[$field]);
        }
    }
    
    if (empty($updates)) {
        errorResponse('No fields to update');
    }
    
    $params[] = $user['id'];
    $sql = "UPDATE student_profiles SET " . implode(', ', $updates) . " WHERE user_id = ?";
    
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    
    successResponse([], 'Profile updated successfully');
}

/**
 * Update user name
 */
function handleUpdateName() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $data = getRequestBody();
    $name = sanitize($data['name'] ?? '');
    
    if (empty($name)) {
        errorResponse('Name is required');
    }
    
    $db = getDB();
    $stmt = $db->prepare("UPDATE users SET name = ? WHERE id = ?");
    $stmt->execute([$name, $user['id']]);
    
    successResponse([], 'Name updated successfully');
}

/**
 * Student Dashboard Data
 */
function handleDashboard() {
    $user = requireLogin();
    $db = getDB();
    
    // Application stats
    $stmt = $db->prepare("SELECT 
        COUNT(*) as total_applications,
        SUM(CASE WHEN status = 'applied' THEN 1 ELSE 0 END) as applied,
        SUM(CASE WHEN status = 'under_review' THEN 1 ELSE 0 END) as under_review,
        SUM(CASE WHEN status = 'shortlisted' THEN 1 ELSE 0 END) as shortlisted,
        SUM(CASE WHEN status = 'selected' THEN 1 ELSE 0 END) as selected,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected
        FROM applications WHERE user_id = ?");
    $stmt->execute([$user['id']]);
    $appStats = $stmt->fetch();
    
    // Quiz stats
    $stmt = $db->prepare("SELECT 
        COUNT(*) as total_attempts,
        SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END) as passed,
        AVG(score) as avg_score
        FROM quiz_attempts WHERE user_id = ?");
    $stmt->execute([$user['id']]);
    $quizStats = $stmt->fetch();
    
    // Recent applications
    $stmt = $db->prepare("SELECT a.*, j.title as job_title, j.company, j.type as job_type 
                          FROM applications a 
                          JOIN jobs j ON a.job_id = j.id 
                          WHERE a.user_id = ? 
                          ORDER BY a.applied_at DESC LIMIT 5");
    $stmt->execute([$user['id']]);
    $recentApps = $stmt->fetchAll();
    
    // Unread notifications
    $stmt = $db->prepare("SELECT COUNT(*) as count FROM notifications 
                          WHERE (user_id = ? OR is_broadcast = 1) AND is_read = 0");
    $stmt->execute([$user['id']]);
    $unreadNotifs = $stmt->fetch()['count'];
    
    // Active jobs count
    $stmt = $db->prepare("SELECT COUNT(*) as count FROM jobs WHERE status = 'active'");
    $stmt->execute();
    $activeJobs = $stmt->fetch()['count'];
    
    successResponse([
        'applications' => $appStats,
        'quizzes' => $quizStats,
        'recent_applications' => $recentApps,
        'unread_notifications' => (int)$unreadNotifs,
        'active_jobs' => (int)$activeJobs
    ]);
}
