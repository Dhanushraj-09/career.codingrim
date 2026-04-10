<?php
/**
 * CODINGRIM CAREER - Admin Dashboard API
 */

require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'stats':
        handleStats();
        break;
    case 'recent-activity':
        handleRecentActivity();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * Get dashboard statistics
 */
function handleStats() {
    requireAdmin();
    $db = getDB();
    
    // Total students
    $stmt = $db->query("SELECT COUNT(*) as count FROM users WHERE role = 'student'");
    $totalStudents = $stmt->fetch()['count'];
    
    // Active students (not blocked)
    $stmt = $db->query("SELECT COUNT(*) as count FROM users WHERE role = 'student' AND is_blocked = 0");
    $activeStudents = $stmt->fetch()['count'];
    
    // Total jobs
    $stmt = $db->query("SELECT COUNT(*) as count FROM jobs");
    $totalJobs = $stmt->fetch()['count'];
    
    // Active jobs
    $stmt = $db->query("SELECT COUNT(*) as count FROM jobs WHERE status = 'active'");
    $activeJobs = $stmt->fetch()['count'];
    
    // Total applications
    $stmt = $db->query("SELECT COUNT(*) as count FROM applications");
    $totalApplications = $stmt->fetch()['count'];
    
    // Application status breakdown
    $stmt = $db->query("SELECT status, COUNT(*) as count FROM applications GROUP BY status");
    $appStatusBreakdown = $stmt->fetchAll();
    
    // Total quizzes
    $stmt = $db->query("SELECT COUNT(*) as count FROM quizzes");
    $totalQuizzes = $stmt->fetch()['count'];
    
    // Quiz pass rate
    $stmt = $db->query("SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END) as passed
        FROM quiz_attempts WHERE completed_at IS NOT NULL");
    $quizStats = $stmt->fetch();
    $passRate = $quizStats['total'] > 0 ? round(($quizStats['passed'] / $quizStats['total']) * 100) : 0;
    
    // Registrations this month
    $stmt = $db->query("SELECT COUNT(*) as count FROM users WHERE role = 'student' AND created_at >= DATE_FORMAT(NOW(), '%Y-%m-01')");
    $monthlyRegistrations = $stmt->fetch()['count'];
    
    // Applications this week
    $stmt = $db->query("SELECT COUNT(*) as count FROM applications WHERE applied_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");
    $weeklyApplications = $stmt->fetch()['count'];
    
    // Registration trend (last 6 months)
    $stmt = $db->query("SELECT DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as count 
                        FROM users WHERE role = 'student' AND created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH) 
                        GROUP BY month ORDER BY month");
    $registrationTrend = $stmt->fetchAll();
    
    // Application trend (last 6 months)
    $stmt = $db->query("SELECT DATE_FORMAT(applied_at, '%Y-%m') as month, COUNT(*) as count 
                        FROM applications WHERE applied_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
                        GROUP BY month ORDER BY month");
    $applicationTrend = $stmt->fetchAll();
    
    // Job type distribution
    $stmt = $db->query("SELECT type, COUNT(*) as count FROM jobs WHERE status = 'active' GROUP BY type");
    $jobTypes = $stmt->fetchAll();
    
    // Get status counts for easier access
    $statusCounts = [
        'applied' => 0,
        'under_review' => 0,
        'shortlisted' => 0,
        'selected' => 0,
        'rejected' => 0
    ];
    foreach ($appStatusBreakdown as $row) {
        if (isset($statusCounts[$row['status']])) {
            $statusCounts[$row['status']] = (int)$row['count'];
        }
    }
    
    // Total quiz attempts
    $stmt = $db->query("SELECT COUNT(*) as count FROM quiz_attempts");
    $totalQuizAttempts = $stmt->fetch()['count'];

    successResponse([
        'stats' => array_merge([
            'total_students' => (int)$totalStudents,
            'active_students' => (int)$activeStudents,
            'total_jobs' => (int)$totalJobs,
            'active_jobs' => (int)$activeJobs,
            'total_applications' => (int)$totalApplications,
            'pending_applications' => $statusCounts['applied'] + $statusCounts['under_review'],
            'total_quizzes' => (int)$totalQuizzes,
            'total_quiz_attempts' => (int)$totalQuizAttempts,
            'avg_quiz_score' => (int)($db->query("SELECT AVG(score) FROM quiz_attempts WHERE completed_at IS NOT NULL")->fetchColumn() ?: 0),
            'quiz_pass_rate' => $passRate,
            'monthly_registrations' => (int)$monthlyRegistrations,
            'weekly_applications' => (int)$weeklyApplications,
            'registration_trend' => $registrationTrend,
            'application_trend' => $applicationTrend,
            'job_types' => $jobTypes
        ], $statusCounts),
        'recent_activity' => getRecentActivityData($db)
    ]);
}

/**
 * Helper to fetch recent activity
 */
function getRecentActivityData($db) {
    $activities = [];
    
    // Recent registrations
    $stmt = $db->query("SELECT 'registration' as type, name, email, created_at as date FROM users WHERE role = 'student' ORDER BY created_at DESC LIMIT 5");
    $regs = $stmt->fetchAll();
    foreach ($regs as $r) {
        $activities[] = ['type' => 'registration', 'message' => "{$r['name']} ({$r['email']}) registered", 'date' => $r['date']];
    }
    
    // Recent applications
    $stmt = $db->query("SELECT 'application' as type, u.name, j.title, a.applied_at as date 
                        FROM applications a JOIN users u ON a.user_id = u.id JOIN jobs j ON a.job_id = j.id 
                        ORDER BY a.applied_at DESC LIMIT 5");
    $apps = $stmt->fetchAll();
    foreach ($apps as $a) {
        $activities[] = ['type' => 'application', 'message' => "{$a['name']} applied for {$a['title']}", 'date' => $a['date']];
    }
    
    // Recent quiz attempts
    $stmt = $db->query("SELECT u.name, q.title, qa.score, qa.passed, qa.completed_at as date 
                        FROM quiz_attempts qa JOIN users u ON qa.user_id = u.id JOIN quizzes q ON qa.quiz_id = q.id 
                        WHERE qa.completed_at IS NOT NULL ORDER BY qa.completed_at DESC LIMIT 5");
    $quizzes = $stmt->fetchAll();
    foreach ($quizzes as $q) {
        $status = $q['passed'] ? 'passed' : 'failed';
        $activities[] = ['type' => 'quiz', 'message' => "{$q['name']} $status {$q['title']} ({$q['score']}%)", 'date' => $q['date']];
    }
    
    // Map icons and ensure created_at exists
    $icons = [
        'registration' => 'user-plus',
        'application' => 'file-text',
        'quiz' => 'brain'
    ];
    
    foreach ($activities as &$a) {
        $a['created_at'] = $a['date'];
        $a['icon'] = $icons[$a['type']] ?? 'activity';
    }
    unset($a);
    
    // Sort by date descending
    usort($activities, function($a, $b) { return strtotime($b['date']) - strtotime($a['date']); });
    
    return array_slice($activities, 0, 15);
}

/**
 * Recent activity feed (kept for backwards compatibility or standalone use)
 */
function handleRecentActivity() {
    requireAdmin();
    $db = getDB();
    successResponse(['recent_activity' => getRecentActivityData($db)]);
}
