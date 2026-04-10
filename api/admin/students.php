<?php
/**
 * CODINGRIM CAREER - Admin Student Management API
 */

require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/functions.php';
require_once __DIR__ . '/../../includes/mailer.php';

$action = getParam('action', '');

switch ($action) {
    case 'list':
        handleListStudents();
        break;
    case 'detail':
        handleStudentDetail();
        break;
    case 'block':
        handleBlockStudent();
        break;
    case 'unblock':
        handleUnblockStudent();
        break;
    case 'delete':
        handleDeleteStudent();
        break;
    case 'update-status':
        handleUpdateApplicationStatus();
        break;
    case 'create':
        handleCreateStudent();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * List all students with search/filter
 */
function handleListStudents() {
    requireAdmin();
    $db = getDB();
    
    $search = getParam('search', '');
    $status = getParam('status', ''); // blocked, active
    $page = max(1, (int)getParam('page', 1));
    $perPage = 15;
    
    $where = ["u.role = 'student'"];
    $params = [];
    
    if (!empty($search)) {
        $where[] = "(u.name LIKE ? OR u.email LIKE ?)";
        $params[] = "%$search%";
        $params[] = "%$search%";
    }
    
    if ($status === 'blocked') {
        $where[] = "u.is_blocked = 1";
    } elseif ($status === 'active') {
        $where[] = "u.is_blocked = 0";
    }
    
    $whereClause = implode(' AND ', $where);
    
    $countStmt = $db->prepare("SELECT COUNT(*) as total FROM users u WHERE $whereClause");
    $countStmt->execute($params);
    $total = $countStmt->fetch()['total'];
    
    $offset = ($page - 1) * $perPage;
    $stmt = $db->prepare("SELECT u.id, u.email, u.name, u.is_blocked, u.created_at,
                          (SELECT COUNT(*) FROM applications WHERE user_id = u.id) as application_count,
                          (SELECT COUNT(*) FROM quiz_attempts WHERE user_id = u.id AND completed_at IS NOT NULL) as quiz_count
                          FROM users u WHERE $whereClause 
                          ORDER BY u.created_at DESC LIMIT $perPage OFFSET $offset");
    $stmt->execute($params);
    $students = $stmt->fetchAll();
    
    successResponse([
        'students' => $students,
        'pagination' => [
            'total' => (int)$total,
            'page' => $page,
            'per_page' => $perPage,
            'total_pages' => ceil($total / $perPage)
        ]
    ]);
}

/**
 * Get student detail with profile and applications
 */
function handleStudentDetail() {
    requireAdmin();
    $studentId = (int)getParam('id', 0);
    if (!$studentId) errorResponse('Student ID required');
    
    $db = getDB();
    
    $stmt = $db->prepare("SELECT u.*, sp.phone, sp.location, sp.education, sp.skills, sp.projects, 
                          sp.certifications, sp.summary, sp.resume_url, sp.linkedin_url, sp.github_url, sp.portfolio_url,
                          sp.date_of_birth
                          FROM users u 
                          LEFT JOIN student_profiles sp ON u.id = sp.user_id 
                          WHERE u.id = ? AND u.role = 'student'");
    $stmt->execute([$studentId]);
    $student = $stmt->fetch();
    
    if (!$student) errorResponse('Student not found', 404);
    
    // Parse JSON fields
    foreach (['education', 'skills', 'projects', 'certifications'] as $field) {
        if (isset($student[$field]) && is_string($student[$field])) {
            $student[$field] = json_decode($student[$field], true) ?: [];
        }
    }
    
    // Get applications
    $stmt = $db->prepare("SELECT a.*, j.title as job_title, j.company FROM applications a JOIN jobs j ON a.job_id = j.id WHERE a.user_id = ? ORDER BY a.applied_at DESC");
    $stmt->execute([$studentId]);
    $student['applications'] = $stmt->fetchAll();
    
    // Get quiz attempts
    $stmt = $db->prepare("SELECT qa.*, q.title as quiz_title FROM quiz_attempts qa JOIN quizzes q ON qa.quiz_id = q.id WHERE qa.user_id = ? ORDER BY qa.completed_at DESC");
    $stmt->execute([$studentId]);
    $student['quiz_attempts'] = $stmt->fetchAll();
    
    successResponse(['student' => $student]);
}

/**
 * Block a student
 */
function handleBlockStudent() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $studentId = (int)($data['student_id'] ?? 0);
    if (!$studentId) errorResponse('Student ID required');
    
    $db = getDB();
    $stmt = $db->prepare("UPDATE users SET is_blocked = 1 WHERE id = ? AND role = 'student'");
    $stmt->execute([$studentId]);
    
    successResponse([], 'Student blocked successfully');
}

/**
 * Unblock a student
 */
function handleUnblockStudent() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $studentId = (int)($data['student_id'] ?? 0);
    if (!$studentId) errorResponse('Student ID required');
    
    $db = getDB();
    $stmt = $db->prepare("UPDATE users SET is_blocked = 0 WHERE id = ? AND role = 'student'");
    $stmt->execute([$studentId]);
    
    successResponse([], 'Student unblocked successfully');
}

/**
 * Delete a student
 */
function handleDeleteStudent() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $studentId = (int)($data['student_id'] ?? 0);
    if (!$studentId) errorResponse('Student ID required');
    
    $db = getDB();
    $stmt = $db->prepare("DELETE FROM users WHERE id = ? AND role = 'student'");
    $stmt->execute([$studentId]);
    
    successResponse([], 'Student deleted successfully');
}

/**
 * Update application status (and send email if selected)
 */
function handleUpdateApplicationStatus() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $appId = (int)($data['application_id'] ?? 0);
    $newStatus = sanitize($data['status'] ?? '');
    
    if (!$appId || !in_array($newStatus, ['applied', 'under_review', 'shortlisted', 'selected', 'rejected'])) {
        errorResponse('Valid application ID and status required');
    }
    
    $db = getDB();
    
    // Get application details
    $stmt = $db->prepare("SELECT a.*, u.email, u.name, j.title as job_title, j.company 
                          FROM applications a 
                          JOIN users u ON a.user_id = u.id 
                          JOIN jobs j ON a.job_id = j.id 
                          WHERE a.id = ?");
    $stmt->execute([$appId]);
    $app = $stmt->fetch();
    
    if (!$app) errorResponse('Application not found', 404);
    
    // Update status
    $stmt = $db->prepare("UPDATE applications SET status = ? WHERE id = ?");
    $stmt->execute([$newStatus, $appId]);
    
    // Create notification for student
    $statusLabels = [
        'under_review' => 'Your application is under review',
        'shortlisted' => 'You have been shortlisted!',
        'selected' => 'Congratulations! You have been selected!',
        'rejected' => 'Application update'
    ];
    
    $notifType = $newStatus === 'selected' ? 'success' : ($newStatus === 'rejected' ? 'alert' : 'info');
    $notifTitle = $statusLabels[$newStatus] ?? 'Application Status Update';
    $notifMsg = "Your application for {$app['job_title']} at {$app['company']} has been updated to: " . ucfirst(str_replace('_', ' ', $newStatus));
    
    $stmt = $db->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)");
    $stmt->execute([$app['user_id'], $notifTitle, $notifMsg, $notifType]);
    
    // Send email for selection or shortlisting
    if ($newStatus === 'selected') {
        sendSelectionEmail($app['email'], $app['name'], $app['job_title'], $app['company']);
    } elseif ($newStatus === 'shortlisted') {
        sendShortlistedEmail($app['email'], $app['name'], $app['job_title'], $app['company']);
    }
    
    successResponse([], 'Application status updated to ' . $newStatus);
}

/**
 * Create a new student account
 */
function handleCreateStudent() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $email = sanitize($data['email'] ?? '');
    $name = sanitize($data['name'] ?? '');
    
    if (empty($email) || !isValidEmail($email)) errorResponse('Valid email required');
    if (empty($name)) errorResponse('Name is required');
    
    $db = getDB();
    
    // Check if email already exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) errorResponse('Email already registered');
    
    // Create new student user
    $stmt = $db->prepare("INSERT INTO users (email, name, role, is_verified) VALUES (?, ?, 'student', 1)");
    $stmt->execute([$email, $name]);
    $userId = $db->lastInsertId();
    
    // Create empty profile
    $stmt = $db->prepare("INSERT INTO student_profiles (user_id) VALUES (?)");
    $stmt->execute([$userId]);
    
    successResponse(['id' => $userId], 'Student created successfully');
}

