<?php
/**
 * FXI Global Career - Admin Quiz Management API
 */

require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'list':
        handleListQuizzes();
        break;
    case 'create':
        handleCreateQuiz();
        break;
    case 'update':
        handleUpdateQuiz();
        break;
    case 'delete':
        handleDeleteQuiz();
        break;
    case 'detail':
        handleQuizDetail();
        break;
    default:
        errorResponse('Invalid action', 400);
}

function handleListQuizzes() {
    requireAdmin();
    $db = getDB();
    
    $stmt = $db->query("SELECT q.*, 
                        (SELECT COUNT(*) FROM quiz_attempts WHERE quiz_id = q.id) as total_attempts,
                        (SELECT COUNT(*) FROM quiz_attempts WHERE quiz_id = q.id AND passed = 1) as total_passed,
                        (SELECT AVG(score) FROM quiz_attempts WHERE quiz_id = q.id AND completed_at IS NOT NULL) as avg_score
                        FROM quizzes q ORDER BY q.created_at DESC");
    $quizzes = $stmt->fetchAll();
    
    foreach ($quizzes as &$q) {
        $q['avg_score'] = $q['avg_score'] ? round($q['avg_score'], 1) : 0;
        $q['pass_rate'] = $q['total_attempts'] > 0 ? round(($q['total_passed'] / $q['total_attempts']) * 100, 1) : 0;
    }
    
    successResponse(['quizzes' => $quizzes]);
}

function handleCreateQuiz() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    $admin = requireAdmin();
    
    $data = getRequestBody();
    if (empty($data['title'])) errorResponse('Title is required');
    if (empty($data['questions']) || !is_array($data['questions'])) errorResponse('Questions are required');
    
    $questions = [];
    foreach ($data['questions'] as $i => $q) {
        if (empty($q['question']) || empty($q['options']) || !isset($q['correct'])) {
            errorResponse("Question " . ($i + 1) . " is incomplete");
        }
        $questions[] = [
            'id' => $i + 1,
            'question' => $q['question'],
            'options' => $q['options'],
            'correct' => (int)$q['correct']
        ];
    }
    
    $db = getDB();
    $stmt = $db->prepare("INSERT INTO quizzes (title, description, duration_minutes, passing_score, questions, total_questions, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        sanitize($data['title']),
        sanitize($data['description'] ?? ''),
        (int)($data['duration_minutes'] ?? 30),
        (int)($data['passing_score'] ?? 60),
        json_encode($questions),
        count($questions),
        $admin['id']
    ]);
    
    successResponse(['quiz_id' => (int)$db->lastInsertId()], 'Quiz created successfully');
}

function handleUpdateQuiz() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $quizId = (int)($data['id'] ?? 0);
    if (!$quizId) errorResponse('Quiz ID required');
    
    $db = getDB();
    $updates = [];
    $params = [];
    
    $simpleFields = ['title', 'description', 'duration_minutes', 'passing_score', 'status'];
    foreach ($simpleFields as $field) {
        if (isset($data[$field])) {
            $updates[] = "$field = ?";
            $params[] = $field === 'duration_minutes' || $field === 'passing_score' ? (int)$data[$field] : sanitize($data[$field]);
        }
    }
    
    if (isset($data['questions']) && is_array($data['questions'])) {
        $questions = [];
        foreach ($data['questions'] as $i => $q) {
            $questions[] = [
                'id' => $i + 1,
                'question' => $q['question'],
                'options' => $q['options'],
                'correct' => (int)$q['correct']
            ];
        }
        $updates[] = "questions = ?";
        $params[] = json_encode($questions);
        $updates[] = "total_questions = ?";
        $params[] = count($questions);
    }
    
    if (empty($updates)) errorResponse('No fields to update');
    
    $params[] = $quizId;
    $stmt = $db->prepare("UPDATE quizzes SET " . implode(', ', $updates) . " WHERE id = ?");
    $stmt->execute($params);
    
    successResponse([], 'Quiz updated successfully');
}

function handleDeleteQuiz() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $quizId = (int)($data['id'] ?? 0);
    if (!$quizId) errorResponse('Quiz ID required');
    
    $db = getDB();
    
    // Remove quiz references from jobs
    $stmt = $db->prepare("UPDATE jobs SET quiz_id = NULL WHERE quiz_id = ?");
    $stmt->execute([$quizId]);
    
    $stmt = $db->prepare("DELETE FROM quizzes WHERE id = ?");
    $stmt->execute([$quizId]);
    
    successResponse([], 'Quiz deleted successfully');
}

function handleQuizDetail() {
    requireAdmin();
    $quizId = (int)getParam('id', 0);
    if (!$quizId) errorResponse('Quiz ID required');
    
    $db = getDB();
    $stmt = $db->prepare("SELECT * FROM quizzes WHERE id = ?");
    $stmt->execute([$quizId]);
    $quiz = $stmt->fetch();
    
    if (!$quiz) errorResponse('Quiz not found', 404);
    
    $quiz['questions'] = json_decode($quiz['questions'], true);
    
    // Get attempt statistics
    $stmt = $db->prepare("SELECT qa.*, u.name, u.email FROM quiz_attempts qa JOIN users u ON qa.user_id = u.id WHERE qa.quiz_id = ? ORDER BY qa.completed_at DESC LIMIT 20");
    $stmt->execute([$quizId]);
    $quiz['recent_attempts'] = $stmt->fetchAll();
    
    successResponse(['quiz' => $quiz]);
}
