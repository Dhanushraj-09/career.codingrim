<?php
/**
 * CODINGRIM CAREER - Jobs API
 */

require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'list':
        handleListJobs();
        break;
    case 'detail':
        handleJobDetail();
        break;
    case 'apply':
        handleApply();
        break;
    case 'my-applications':
        handleMyApplications();
        break;
    case 'application-detail':
        handleApplicationDetail();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * List jobs with search and filter
 */
function handleListJobs() {
    $db = getDB();
    
    $search = getParam('search', '');
    $type = getParam('type', '');
    $location = getParam('location', '');
    $page = max(1, (int)getParam('page', 1));
    $perPage = 10;
    
    $where = ["j.status = 'active'"];
    $params = [];
    
    if (!empty($search)) {
        $where[] = "(j.title LIKE ? OR j.company LIKE ? OR j.description LIKE ?)";
        $searchTerm = "%$search%";
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $params[] = $searchTerm;
    }
    
    if (!empty($type) && in_array($type, ['full-time', 'part-time', 'internship'])) {
        $where[] = "j.type = ?";
        $params[] = $type;
    }
    
    if (!empty($location)) {
        $where[] = "j.location LIKE ?";
        $params[] = "%$location%";
    }
    
    $whereClause = implode(' AND ', $where);
    
    // Count total
    $countStmt = $db->prepare("SELECT COUNT(*) as total FROM jobs j WHERE $whereClause");
    $countStmt->execute($params);
    $total = $countStmt->fetch()['total'];
    
    // Get page data
    $offset = ($page - 1) * $perPage;
    $stmt = $db->prepare("SELECT j.*, q.title as quiz_title, q.duration_minutes 
                          FROM jobs j 
                          LEFT JOIN quizzes q ON j.quiz_id = q.id 
                          WHERE $whereClause 
                          ORDER BY j.created_at DESC 
                          LIMIT $perPage OFFSET $offset");
    $stmt->execute($params);
    $jobs = $stmt->fetchAll();
    
    // If logged in, check application status for each job
    if (isLoggedIn()) {
        $userId = $_SESSION['user_id'];
        foreach ($jobs as &$job) {
            $appStmt = $db->prepare("SELECT status FROM applications WHERE user_id = ? AND job_id = ?");
            $appStmt->execute([$userId, $job['id']]);
            $app = $appStmt->fetch();
            $job['application_status'] = $app ? $app['status'] : null;
            
            // Check quiz status if quiz required
            if ($job['quiz_id']) {
                $quizStmt = $db->prepare("SELECT passed, completed_at FROM quiz_attempts 
                                          WHERE user_id = ? AND quiz_id = ? AND passed = 1 LIMIT 1");
                $quizStmt->execute([$userId, $job['quiz_id']]);
                $quizResult = $quizStmt->fetch();
                $job['quiz_passed'] = $quizResult ? true : false;
            }
        }
    }
    
    successResponse([
        'jobs' => $jobs,
        'pagination' => [
            'total' => (int)$total,
            'page' => $page,
            'per_page' => $perPage,
            'total_pages' => ceil($total / $perPage)
        ]
    ]);
}

/**
 * Get single job detail
 */
function handleJobDetail() {
    $idOrSlug = getParam('id', '');
    if (!$idOrSlug) errorResponse('Job ID or Slug required');
    
    $db = getDB();
    $field = is_numeric($idOrSlug) ? 'j.id' : 'j.slug';
    
    $stmt = $db->prepare("SELECT j.*, q.title as quiz_title, q.duration_minutes, q.passing_score, q.total_questions 
                          FROM jobs j 
                          LEFT JOIN quizzes q ON j.quiz_id = q.id 
                          WHERE $field = ?");
    $stmt->execute([$idOrSlug]);
    $job = $stmt->fetch();
    
    if (!$job) errorResponse('Job not found', 404);
    
    // Application count
    $stmt = $db->prepare("SELECT COUNT(*) as count FROM applications WHERE job_id = ?");
    $stmt->execute([$jobId]);
    $job['applicant_count'] = (int)$stmt->fetch()['count'];
    
    // If logged in, check user's application & quiz status
    if (isLoggedIn()) {
        $userId = $_SESSION['user_id'];
        
        $appStmt = $db->prepare("SELECT * FROM applications WHERE user_id = ? AND job_id = ?");
        $appStmt->execute([$userId, $jobId]);
        $job['my_application'] = $appStmt->fetch() ?: null;
        
        if ($job['quiz_id']) {
            // Check if passed
            $quizStmt = $db->prepare("SELECT * FROM quiz_attempts WHERE user_id = ? AND quiz_id = ? ORDER BY completed_at DESC LIMIT 1");
            $quizStmt->execute([$userId, $job['quiz_id']]);
            $lastAttempt = $quizStmt->fetch();
            $job['quiz_passed'] = $lastAttempt && $lastAttempt['passed'] ? true : false;
            $job['last_quiz_attempt'] = $lastAttempt ?: null;
            
            // Check retake cooldown
            if ($lastAttempt && !$lastAttempt['passed']) {
                $retakeDate = date('Y-m-d H:i:s', strtotime($lastAttempt['completed_at'] . ' + ' . QUIZ_RETAKE_DAYS . ' days'));
                $job['can_retake_at'] = $retakeDate;
                $job['can_retake'] = strtotime($retakeDate) <= time();
            } else {
                $job['can_retake'] = true;
            }
        }
    }
    
    successResponse(['job' => $job]);
}

/**
 * Apply for a job
 */
function handleApply() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $data = getRequestBody();
    $jobId = (int)($data['job_id'] ?? 0);
    $summary = sanitize($data['professional_summary'] ?? '');
    $coverLetter = sanitize($data['cover_letter'] ?? '');
    
    if (!$jobId) errorResponse('Job ID required');
    
    $db = getDB();
    
    // Check job exists & is active
    $stmt = $db->prepare("SELECT * FROM jobs WHERE id = ? AND status = 'active'");
    $stmt->execute([$jobId]);
    $job = $stmt->fetch();
    if (!$job) errorResponse('Job not found or no longer active');
    
    // Check not already applied
    $stmt = $db->prepare("SELECT id FROM applications WHERE user_id = ? AND job_id = ?");
    $stmt->execute([$user['id'], $jobId]);
    if ($stmt->fetch()) errorResponse('You have already applied for this job');
    
    // Check quiz requirement
    if ($job['quiz_id']) {
        $stmt = $db->prepare("SELECT passed FROM quiz_attempts WHERE user_id = ? AND quiz_id = ? AND passed = 1 LIMIT 1");
        $stmt->execute([$user['id'], $job['quiz_id']]);
        if (!$stmt->fetch()) {
            errorResponse('You must pass the required assessment before applying');
        }
    }
    
    // Create application
    $stmt = $db->prepare("INSERT INTO applications (user_id, job_id, professional_summary, cover_letter) VALUES (?, ?, ?, ?)");
    $stmt->execute([$user['id'], $jobId, $summary, $coverLetter]);
    
    // Create notification
    $stmt = $db->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'success')");
    $stmt->execute([
        $user['id'],
        'Application Submitted',
        "Your application for {$job['title']} at {$job['company']} has been submitted successfully."
    ]);
    
    successResponse(['application_id' => $db->lastInsertId()], 'Application submitted successfully');
}

/**
 * Get user's applications
 */
function handleMyApplications() {
    $user = requireLogin();
    $db = getDB();
    
    $stmt = $db->prepare("SELECT a.*, j.title as job_title, j.company, j.type as job_type, j.location 
                          FROM applications a 
                          JOIN jobs j ON a.job_id = j.id 
                          WHERE a.user_id = ? 
                          ORDER BY a.applied_at DESC");
    $stmt->execute([$user['id']]);
    $applications = $stmt->fetchAll();
    
    successResponse(['applications' => $applications]);
}

/**
 * Get single application detail with tracker info
 */
function handleApplicationDetail() {
    $user = requireLogin();
    $appId = (int)getParam('id', 0);
    if (!$appId) errorResponse('Application ID required');
    
    $db = getDB();
    $stmt = $db->prepare("SELECT a.*, j.title as job_title, j.company, j.type as job_type, 
                          j.location, j.description as job_description
                          FROM applications a 
                          JOIN jobs j ON a.job_id = j.id 
                          WHERE a.id = ? AND a.user_id = ?");
    $stmt->execute([$appId, $user['id']]);
    $application = $stmt->fetch();
    
    if (!$application) errorResponse('Application not found', 404);
    
    // Build tracker steps
    $steps = [
        ['step' => 'applied', 'label' => 'Applied', 'completed' => true, 'date' => $application['applied_at']],
        ['step' => 'under_review', 'label' => 'Under Review', 'completed' => in_array($application['status'], ['under_review', 'shortlisted', 'selected']), 'date' => null],
        ['step' => 'shortlisted', 'label' => 'Shortlisted', 'completed' => in_array($application['status'], ['shortlisted', 'selected']), 'date' => null],
        ['step' => 'selected', 'label' => 'Selected', 'completed' => $application['status'] === 'selected', 'date' => null],
    ];
    
    $application['tracker_steps'] = $steps;
    
    successResponse(['application' => $application]);
}
