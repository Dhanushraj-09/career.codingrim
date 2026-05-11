<?php
/**
 * CODINGRIM CAREER - Quiz/Assessment API
 */

require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'start':
        handleStartQuiz();
        break;
    case 'submit':
        handleSubmitQuiz();
        break;
    case 'result':
        handleGetResult();
        break;
    case 'check-retake':
        handleCheckRetake();
        break;
    case 'my-attempts':
        handleMyAttempts();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * Start a quiz - load questions
 */
function handleStartQuiz() {
    $user = requireLogin();
    $quizId = (int)getParam('id', 0);
    if (!$quizId) errorResponse('Quiz ID required');
    
    $db = getDB();
    
    // Get quiz
    $stmt = $db->prepare("SELECT * FROM quizzes WHERE id = ? AND status = 'active'");
    $stmt->execute([$quizId]);
    $quiz = $stmt->fetch();
    if (!$quiz) errorResponse('Quiz not found or inactive', 404);
    
    // Check retake cooldown
    $stmt = $db->prepare("SELECT * FROM quiz_attempts WHERE user_id = ? AND quiz_id = ? ORDER BY completed_at DESC LIMIT 1");
    $stmt->execute([$user['id'], $quizId]);
    $lastAttempt = $stmt->fetch();
    
    if ($lastAttempt && $lastAttempt['passed']) {
        errorResponse('You have already passed this quiz');
    }
    
    if ($lastAttempt && !$lastAttempt['passed']) {
        $retakeDate = strtotime($lastAttempt['completed_at'] . ' + ' . QUIZ_RETAKE_DAYS . ' days');
        if ($retakeDate > time()) {
            $remainDays = ceil(($retakeDate - time()) / 86400);
            errorResponse("You can retake this quiz in $remainDays day(s). Next attempt: " . date('d M Y', $retakeDate));
        }
    }
    
    // Parse questions - strip correct answers before sending to client
    $questions = json_decode($quiz['questions'], true);
    $clientQuestions = array_map(function($q) {
        return [
            'id' => $q['id'],
            'type' => $q['type'] ?? 'mcq',
            'question' => $q['question'],
            'options' => $q['options'] ?? []
        ];
    }, $questions);
    
    // Create attempt record
    $stmt = $db->prepare("INSERT INTO quiz_attempts (user_id, quiz_id, total_questions, started_at) VALUES (?, ?, ?, NOW())");
    $stmt->execute([$user['id'], $quizId, count($questions)]);
    $attemptId = $db->lastInsertId();
    
    successResponse([
        'attempt_id' => (int)$attemptId,
        'quiz' => [
            'id' => (int)$quiz['id'],
            'title' => $quiz['title'],
            'description' => $quiz['description'],
            'duration_minutes' => (int)$quiz['duration_minutes'],
            'total_questions' => count($clientQuestions),
            'passing_score' => (int)$quiz['passing_score']
        ],
        'questions' => $clientQuestions
    ]);
}

/**
 * Submit quiz answers
 */
function handleSubmitQuiz() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $data = getRequestBody();
    $attemptId = (int)($data['attempt_id'] ?? 0);
    $answers = $data['answers'] ?? [];
    
    if (!$attemptId) errorResponse('Attempt ID required');
    
    $db = getDB();
    
    // Verify attempt belongs to user and not completed
    $stmt = $db->prepare("SELECT qa.*, q.questions, q.passing_score 
                          FROM quiz_attempts qa 
                          JOIN quizzes q ON qa.quiz_id = q.id 
                          WHERE qa.id = ? AND qa.user_id = ? AND qa.completed_at IS NULL");
    $stmt->execute([$attemptId, $user['id']]);
    $attempt = $stmt->fetch();
    
    if (!$attempt) errorResponse('Invalid or already completed attempt');
    
    // Grade quiz
    $questions = json_decode($attempt['questions'], true);
    $correctCount = 0;
    $totalQuestions = count($questions);
    
    foreach ($questions as $q) {
        $userAnswer = $answers[$q['id']] ?? '';
        $type = $q['type'] ?? 'mcq';
        
        if ($type === 'mcq') {
            if ((int)$userAnswer === (int)($q['correct'] ?? -1)) {
                $correctCount++;
            }
        } elseif ($type === 'fill_blank') {
            if (trim(strtolower((string)$userAnswer)) === trim(strtolower((string)($q['correct_text'] ?? '')))) {
                $correctCount++;
            }
        } elseif ($type === 'open_response') {
            // Simple auto-grade: if not empty, it's correct
            if (!empty(trim((string)$userAnswer))) {
                $correctCount++;
            }
        }
    }
    
    $score = $totalQuestions > 0 ? round(($correctCount / $totalQuestions) * 100) : 0;
    $passed = $score >= $attempt['passing_score'] ? 1 : 0;
    $resultVisibleAt = date('Y-m-d H:i:s', strtotime('+' . QUIZ_RESULT_VISIBILITY_HOURS . ' hours'));
    
    // Update attempt
    $stmt = $db->prepare("UPDATE quiz_attempts SET score = ?, correct_answers = ?, answers = ?, 
                          passed = ?, completed_at = NOW(), result_visible_at = ? WHERE id = ?");
    $stmt->execute([$score, $correctCount, json_encode($answers), $passed, $resultVisibleAt, $attemptId]);
    
    // Create notification
    $quizStmt = $db->prepare("SELECT title FROM quizzes WHERE id = ?");
    $quizStmt->execute([$attempt['quiz_id']]);
    $quizTitle = $quizStmt->fetch()['title'];
    
    $notifMsg = $passed 
        ? "Congratulations! You passed the \"$quizTitle\" assessment with a score of $score%."
        : "You scored $score% on the \"$quizTitle\" assessment. You can retake after " . QUIZ_RETAKE_DAYS . " days.";
    
    $stmt = $db->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)");
    $stmt->execute([$user['id'], 'Quiz Result', $notifMsg, $passed ? 'success' : 'warning']);
    
    successResponse([
        'score' => $score,
        'passed' => (bool)$passed,
        'correct_answers' => $correctCount,
        'total_questions' => $totalQuestions,
        'result_visible_at' => $resultVisibleAt,
        'message' => "Your detailed results will be available after 24 hours."
    ], $passed ? 'Quiz passed!' : 'Quiz not passed');
}

/**
 * Get quiz result (only if 24 hours have passed)
 */
function handleGetResult() {
    $user = requireLogin();
    $attemptId = (int)getParam('id', 0);
    if (!$attemptId) errorResponse('Attempt ID required');
    
    $db = getDB();
    $stmt = $db->prepare("SELECT qa.*, q.title as quiz_title, q.questions as quiz_questions, q.passing_score 
                          FROM quiz_attempts qa 
                          JOIN quizzes q ON qa.quiz_id = q.id 
                          WHERE qa.id = ? AND qa.user_id = ?");
    $stmt->execute([$attemptId, $user['id']]);
    $attempt = $stmt->fetch();
    
    if (!$attempt) errorResponse('Result not found', 404);
    if (!$attempt['completed_at']) errorResponse('Quiz not yet completed');
    
    // Check 24-hour visibility window
    $resultVisible = strtotime($attempt['result_visible_at']) <= time();
    
    $result = [
        'id' => $attempt['id'],
        'quiz_title' => $attempt['quiz_title'],
        'score' => (int)$attempt['score'],
        'passed' => (bool)$attempt['passed'],
        'total_questions' => (int)$attempt['total_questions'],
        'correct_answers' => (int)$attempt['correct_answers'],
        'started_at' => $attempt['started_at'],
        'completed_at' => $attempt['completed_at'],
        'result_visible_at' => $attempt['result_visible_at'],
        'is_visible' => $resultVisible
    ];
    
    if ($resultVisible) {
        // Include detailed question-by-question breakdown
        $questions = json_decode($attempt['quiz_questions'], true);
        $userAnswers = json_decode($attempt['answers'], true) ?: [];
        
        $breakdown = array_map(function($q) use ($userAnswers) {
            $userChoice = $userAnswers[$q['id']] ?? '';
            $type = $q['type'] ?? 'mcq';
            
            $isCorrect = false;
            if ($type === 'mcq') {
                $isCorrect = (int)$userChoice === (int)($q['correct'] ?? -1);
            } elseif ($type === 'fill_blank') {
                $isCorrect = trim(strtolower((string)$userChoice)) === trim(strtolower((string)($q['correct_text'] ?? '')));
            } elseif ($type === 'open_response') {
                $isCorrect = !empty(trim((string)$userChoice));
            }

            return [
                'type' => $type,
                'question' => $q['question'],
                'options' => $q['options'] ?? [],
                'correct_answer' => $q['correct'] ?? null,
                'correct_text' => $q['correct_text'] ?? null,
                'user_answer' => $userChoice,
                'is_correct' => $isCorrect
            ];
        }, $questions);
        
        $result['breakdown'] = $breakdown;
    }
    
    // Get AI feedback if exists
    $stmt = $db->prepare("SELECT feedback_text, created_at FROM ai_feedback WHERE quiz_attempt_id = ? ORDER BY created_at DESC LIMIT 1");
    $stmt->execute([$attemptId]);
    $aiFeedback = $stmt->fetch();
    if ($aiFeedback) {
        $result['ai_feedback'] = $aiFeedback['feedback_text'];
    }
    
    successResponse(['result' => $result]);
}

/**
 * Check if user can retake a quiz
 */
function handleCheckRetake() {
    $user = requireLogin();
    $quizId = (int)getParam('id', 0);
    if (!$quizId) errorResponse('Quiz ID required');
    
    $db = getDB();
    $stmt = $db->prepare("SELECT * FROM quiz_attempts WHERE user_id = ? AND quiz_id = ? ORDER BY completed_at DESC LIMIT 1");
    $stmt->execute([$user['id'], $quizId]);
    $lastAttempt = $stmt->fetch();
    
    if (!$lastAttempt) {
        successResponse(['can_take' => true, 'first_attempt' => true]);
    }
    
    if ($lastAttempt['passed']) {
        successResponse(['can_take' => false, 'already_passed' => true, 'score' => (int)$lastAttempt['score']]);
    }
    
    $retakeDate = strtotime($lastAttempt['completed_at'] . ' + ' . QUIZ_RETAKE_DAYS . ' days');
    $canRetake = $retakeDate <= time();
    
    successResponse([
        'can_take' => $canRetake,
        'last_score' => (int)$lastAttempt['score'],
        'retake_available_at' => date('Y-m-d H:i:s', $retakeDate),
        'days_remaining' => $canRetake ? 0 : ceil(($retakeDate - time()) / 86400)
    ]);
}

/**
 * Get all quiz attempts for the user
 */
function handleMyAttempts() {
    $user = requireLogin();
    $db = getDB();
    
    $stmt = $db->prepare("SELECT qa.id, qa.quiz_id, qa.score, qa.passed, qa.total_questions, qa.correct_answers,
                          qa.started_at, qa.completed_at, qa.result_visible_at,
                          q.title as quiz_title, q.passing_score
                          FROM quiz_attempts qa 
                          JOIN quizzes q ON qa.quiz_id = q.id 
                          WHERE qa.user_id = ? AND qa.completed_at IS NOT NULL
                          ORDER BY qa.completed_at DESC");
    $stmt->execute([$user['id']]);
    $attempts = $stmt->fetchAll();
    
    // Add visibility flag
    foreach ($attempts as &$a) {
        $a['is_visible'] = strtotime($a['result_visible_at']) <= time();
    }
    
    successResponse(['attempts' => $attempts]);
}
