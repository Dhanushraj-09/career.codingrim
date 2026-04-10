<?php
/**
 * CODINGRIM CAREER - Admin Jobs Management API
 */

require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'list':
        handleListJobs();
        break;
    case 'create':
        handleCreateJob();
        break;
    case 'update':
        handleUpdateJob();
        break;
    case 'delete':
        handleDeleteJob();
        break;
    case 'applications':
        handleJobApplications();
        break;
    default:
        errorResponse('Invalid action', 400);
}

function handleListJobs() {
    requireAdmin();
    $db = getDB();
    
    $search = getParam('search', '');
    $status = getParam('status', '');
    $page = max(1, (int)getParam('page', 1));
    $perPage = 15;
    
    $where = ["1=1"];
    $params = [];
    
    if (!empty($search)) {
        $where[] = "(j.title LIKE ? OR j.company LIKE ?)";
        $params[] = "%$search%";
        $params[] = "%$search%";
    }
    
    if (!empty($status) && in_array($status, ['active', 'closed', 'draft'])) {
        $where[] = "j.status = ?";
        $params[] = $status;
    }
    
    $whereClause = implode(' AND ', $where);
    
    $countStmt = $db->prepare("SELECT COUNT(*) as total FROM jobs j WHERE $whereClause");
    $countStmt->execute($params);
    $total = $countStmt->fetch()['total'];
    
    $offset = ($page - 1) * $perPage;
    $stmt = $db->prepare("SELECT j.*, q.title as quiz_title,
                          (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as application_count
                          FROM jobs j LEFT JOIN quizzes q ON j.quiz_id = q.id
                          WHERE $whereClause ORDER BY j.created_at DESC LIMIT $perPage OFFSET $offset");
    $stmt->execute($params);
    $jobs = $stmt->fetchAll();
    
    successResponse([
        'jobs' => $jobs,
        'pagination' => ['total' => (int)$total, 'page' => $page, 'per_page' => $perPage, 'total_pages' => ceil($total / $perPage)]
    ]);
}

function handleCreateJob() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $required = ['title', 'company', 'type', 'description'];
    foreach ($required as $field) {
        if (empty($data[$field])) errorResponse("$field is required");
    }
    
    if (!in_array($data['type'], ['full-time', 'part-time', 'internship'])) {
        errorResponse('Invalid job type');
    }
    
    $db = getDB();
    $stmt = $db->prepare("INSERT INTO jobs (title, company, type, description, requirements, responsibilities, location, salary_range, quiz_id, status, application_deadline) 
                          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        sanitize($data['title']),
        sanitize($data['company']),
        $data['type'],
        sanitize($data['description']),
        sanitize($data['requirements'] ?? ''),
        sanitize($data['responsibilities'] ?? ''),
        sanitize($data['location'] ?? ''),
        sanitize($data['salary_range'] ?? ''),
        !empty($data['quiz_id']) ? (int)$data['quiz_id'] : null,
        sanitize($data['status'] ?? 'active'),
        !empty($data['application_deadline']) ? $data['application_deadline'] : null
    ]);
    
    successResponse(['job_id' => (int)$db->lastInsertId()], 'Job created successfully');
}

function handleUpdateJob() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $jobId = (int)($data['id'] ?? 0);
    if (!$jobId) errorResponse('Job ID required');
    
    $db = getDB();
    $fields = ['title', 'company', 'type', 'description', 'requirements', 'responsibilities', 'location', 'salary_range', 'status', 'application_deadline'];
    $updates = [];
    $params = [];
    
    foreach ($fields as $field) {
        if (isset($data[$field])) {
            $updates[] = "$field = ?";
            $params[] = sanitize($data[$field]);
        }
    }
    
    if (array_key_exists('quiz_id', $data)) {
        $updates[] = "quiz_id = ?";
        $params[] = !empty($data['quiz_id']) ? (int)$data['quiz_id'] : null;
    }
    
    if (empty($updates)) errorResponse('No fields to update');
    
    $params[] = $jobId;
    $stmt = $db->prepare("UPDATE jobs SET " . implode(', ', $updates) . " WHERE id = ?");
    $stmt->execute($params);
    
    successResponse([], 'Job updated successfully');
}

function handleDeleteJob() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $jobId = (int)($data['id'] ?? 0);
    if (!$jobId) errorResponse('Job ID required');
    
    $db = getDB();
    $stmt = $db->prepare("DELETE FROM jobs WHERE id = ?");
    $stmt->execute([$jobId]);
    
    successResponse([], 'Job deleted successfully');
}

function handleJobApplications() {
    requireAdmin();
    $jobId = (int)getParam('id', 0);
    if (!$jobId) errorResponse('Job ID required');
    
    $db = getDB();
    
    // Get job details first to find the quiz_id
    $jobStmt = $db->prepare("SELECT quiz_id FROM jobs WHERE id = ?");
    $jobStmt->execute([$jobId]);
    $job = $jobStmt->fetch();
    $quizId = $job ? $job['quiz_id'] : null;

    $query = "SELECT a.*, u.name, u.email, sp.phone, sp.skills, j.title as job_title" . 
             ($quizId ? ", (SELECT MAX(score) FROM quiz_attempts qa WHERE qa.user_id = a.user_id AND qa.quiz_id = ?) as quiz_score" : ", NULL as quiz_score") .
             " FROM applications a 
               JOIN users u ON a.user_id = u.id 
               JOIN jobs j ON a.job_id = j.id
               LEFT JOIN student_profiles sp ON a.user_id = sp.user_id
               WHERE a.job_id = ? ORDER BY a.applied_at DESC";

    $params = $quizId ? [$quizId, $jobId] : [$jobId];
    $stmt = $db->prepare($query);
    $stmt->execute($params);
    $applications = $stmt->fetchAll();
    
    foreach ($applications as &$app) {
        if (isset($app['skills']) && is_string($app['skills'])) {
            $app['skills'] = json_decode($app['skills'], true) ?: [];
        }
    }
    
    successResponse(['applications' => $applications]);
}
