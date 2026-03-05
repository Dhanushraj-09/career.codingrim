<?php
/**
 * FXI Global Career - AI Career Coach API (Gemini Integration)
 */

require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'quiz-feedback':
        handleQuizFeedback();
        break;
    case 'resume-advice':
        handleResumeAdvice();
        break;
    case 'interview-prep':
        handleInterviewPrep();
        break;
    case 'career-path':
        handleCareerPath();
        break;
    case 'generate-quiz':
        handleGenerateQuiz();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * Get AI feedback on quiz performance
 */
function handleQuizFeedback() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $data = getRequestBody();
    $attemptId = (int)($data['attempt_id'] ?? 0);
    
    if (!$attemptId) errorResponse('Attempt ID required');
    
    $db = getDB();
    
    // Get quiz attempt details
    $stmt = $db->prepare("SELECT qa.*, q.title, q.questions 
                          FROM quiz_attempts qa 
                          JOIN quizzes q ON qa.quiz_id = q.id 
                          WHERE qa.id = ? AND qa.user_id = ?");
    $stmt->execute([$attemptId, $user['id']]);
    $attempt = $stmt->fetch();
    
    if (!$attempt) errorResponse('Attempt not found');
    
    $questions = json_decode($attempt['questions'], true);
    $userAnswers = json_decode($attempt['answers'], true) ?: [];
    
    // Build analysis
    $wrongTopics = [];
    foreach ($questions as $q) {
        $userChoice = $userAnswers[$q['id']] ?? -1;
        if ((int)$userChoice !== (int)$q['correct']) {
            $wrongTopics[] = $q['question'];
        }
    }
    
    $prompt = "You are an AI career coach for a student career portal called FXI Global Career. A student just completed the \"{$attempt['title']}\" assessment.\n\n";
    $prompt .= "Score: {$attempt['score']}% ({$attempt['correct_answers']}/{$attempt['total_questions']} correct)\n";
    $prompt .= "Passed: " . ($attempt['passed'] ? 'Yes' : 'No') . "\n\n";
    
    if (!empty($wrongTopics)) {
        $prompt .= "Questions they got wrong:\n";
        foreach ($wrongTopics as $i => $topic) {
            $prompt .= ($i + 1) . ". $topic\n";
        }
    }
    
    $prompt .= "\nPlease provide:\n";
    $prompt .= "1. A brief performance summary\n";
    $prompt .= "2. Specific areas where they need improvement based on wrong answers\n";
    $prompt .= "3. Recommended learning resources or topics to study\n";
    $prompt .= "4. Encouraging words and next steps\n";
    $prompt .= "\nKeep the response concise and actionable. Use markdown formatting.";
    
    $feedback = callGeminiAPI($prompt);
    
    // Save feedback
    $stmt = $db->prepare("INSERT INTO ai_feedback (user_id, quiz_attempt_id, feedback_type, prompt_text, feedback_text) VALUES (?, ?, 'quiz_review', ?, ?)");
    $stmt->execute([$user['id'], $attemptId, $prompt, $feedback]);
    
    successResponse(['feedback' => $feedback]);
}

/**
 * Get AI resume advice for a specific job
 */
function handleResumeAdvice() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $data = getRequestBody();
    $jobId = (int)($data['job_id'] ?? 0);
    
    $db = getDB();
    
    // Get student profile
    $stmt = $db->prepare("SELECT sp.*, u.name FROM student_profiles sp JOIN users u ON sp.user_id = u.id WHERE sp.user_id = ?");
    $stmt->execute([$user['id']]);
    $profile = $stmt->fetch();
    
    // Get job details if provided
    $jobInfo = '';
    if ($jobId) {
        $stmt = $db->prepare("SELECT title, company, description, requirements FROM jobs WHERE id = ?");
        $stmt->execute([$jobId]);
        $job = $stmt->fetch();
        if ($job) {
            $jobInfo = "Target Job: {$job['title']} at {$job['company']}\nJob Description: {$job['description']}\nRequirements: {$job['requirements']}\n\n";
        }
    }
    
    $skills = $profile['skills'] ? json_decode($profile['skills'], true) : [];
    $projects = $profile['projects'] ? json_decode($profile['projects'], true) : [];
    
    $prompt = "You are an AI career coach for FXI Global Career student portal. Help this student optimize their resume.\n\n";
    $prompt .= "Student: {$profile['name']}\n";
    $prompt .= "Current Skills: " . implode(', ', $skills) . "\n";
    $prompt .= "Projects: " . json_encode($projects) . "\n";
    $prompt .= "Summary: " . ($profile['summary'] ?: 'Not provided') . "\n\n";
    $prompt .= $jobInfo;
    $prompt .= "Please provide:\n";
    $prompt .= "1. Key resume keywords to include for this role\n";
    $prompt .= "2. Suggested project ideas that would strengthen their profile\n";
    $prompt .= "3. Skills gap analysis - what they should learn\n";
    $prompt .= "4. Resume formatting and content tips\n";
    $prompt .= "\nKeep the response concise and actionable. Use markdown formatting.";
    
    $feedback = callGeminiAPI($prompt);
    
    $stmt = $db->prepare("INSERT INTO ai_feedback (user_id, feedback_type, prompt_text, feedback_text) VALUES (?, 'resume_advice', ?, ?)");
    $stmt->execute([$user['id'], $prompt, $feedback]);
    
    successResponse(['advice' => $feedback]);
}

/**
 * Generate interview prep questions
 */
function handleInterviewPrep() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $data = getRequestBody();
    $jobId = (int)($data['job_id'] ?? 0);
    $type = sanitize($data['type'] ?? 'technical'); // technical or behavioral
    
    $db = getDB();
    
    $jobInfo = '';
    if ($jobId) {
        $stmt = $db->prepare("SELECT title, company, description, requirements FROM jobs WHERE id = ?");
        $stmt->execute([$jobId]);
        $job = $stmt->fetch();
        if ($job) {
            $jobInfo = "Job: {$job['title']} at {$job['company']}\nDescription: {$job['description']}\nRequirements: {$job['requirements']}\n\n";
        }
    }
    
    // Check application status
    $appStatus = '';
    if ($jobId) {
        $stmt = $db->prepare("SELECT status FROM applications WHERE user_id = ? AND job_id = ?");
        $stmt->execute([$user['id'], $jobId]);
        $app = $stmt->fetch();
        if ($app) $appStatus = "Application Status: {$app['status']}\n";
    }
    
    $prompt = "You are an AI career coach for FXI Global Career. Generate interview preparation material.\n\n";
    $prompt .= $jobInfo;
    $prompt .= $appStatus;
    $prompt .= "Interview Type: $type\n\n";
    
    if ($type === 'technical') {
        $prompt .= "Generate 8 technical interview questions with brief answer guidelines. Include:\n";
        $prompt .= "- 3 fundamental/conceptual questions\n";
        $prompt .= "- 3 practical/coding scenario questions\n";
        $prompt .= "- 2 system design/architecture questions\n";
    } else {
        $prompt .= "Generate 8 behavioral interview questions with the STAR method answer framework. Include:\n";
        $prompt .= "- Questions about teamwork and collaboration\n";
        $prompt .= "- Questions about problem-solving and challenges\n";
        $prompt .= "- Questions about leadership and initiative\n";
        $prompt .= "- Questions about adaptability and learning\n";
    }
    
    $prompt .= "\nFor each question, provide a brief tip on how to answer it effectively. Use markdown formatting.";
    
    $feedback = callGeminiAPI($prompt);
    
    $stmt = $db->prepare("INSERT INTO ai_feedback (user_id, feedback_type, prompt_text, feedback_text) VALUES (?, 'interview_prep', ?, ?)");
    $stmt->execute([$user['id'], $prompt, $feedback]);
    
    successResponse(['questions' => $feedback]);
}

/**
 * Get career path recommendations
 */
function handleCareerPath() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $user = requireLogin();
    $db = getDB();
    
    // Get profile
    $stmt = $db->prepare("SELECT sp.*, u.name FROM student_profiles sp JOIN users u ON sp.user_id = u.id WHERE sp.user_id = ?");
    $stmt->execute([$user['id']]);
    $profile = $stmt->fetch();
    
    // Get quiz history
    $stmt = $db->prepare("SELECT q.title, qa.score, qa.passed FROM quiz_attempts qa JOIN quizzes q ON qa.quiz_id = q.id WHERE qa.user_id = ? ORDER BY qa.completed_at DESC");
    $stmt->execute([$user['id']]);
    $quizHistory = $stmt->fetchAll();
    
    $skills = $profile['skills'] ? json_decode($profile['skills'], true) : [];
    
    $prompt = "You are an AI career coach for FXI Global Career. Provide personalized career path recommendations.\n\n";
    $prompt .= "Student: {$profile['name']}\n";
    $prompt .= "Skills: " . implode(', ', $skills) . "\n";
    $prompt .= "Education: " . ($profile['education'] ?: 'Not provided') . "\n\n";
    
    if (!empty($quizHistory)) {
        $prompt .= "Assessment History:\n";
        foreach ($quizHistory as $qh) {
            $prompt .= "- {$qh['title']}: {$qh['score']}% (" . ($qh['passed'] ? 'Passed' : 'Failed') . ")\n";
        }
    }
    
    $prompt .= "\nPlease provide:\n";
    $prompt .= "1. Top 3 career paths that match their skills and interests\n";
    $prompt .= "2. For each path: required skills, estimated learning timeline, and job market outlook\n";
    $prompt .= "3. Immediate action items to pursue each path\n";
    $prompt .= "4. Online courses or certifications to consider\n";
    $prompt .= "\nKeep the response concise and actionable. Use markdown formatting.";
    
    $feedback = callGeminiAPI($prompt);
    
    $stmt = $db->prepare("INSERT INTO ai_feedback (user_id, feedback_type, prompt_text, feedback_text) VALUES (?, 'career_path', ?, ?)");
    $stmt->execute([$user['id'], $prompt, $feedback]);
    
    successResponse(['recommendations' => $feedback]);
}

/**
 * Generate quiz questions using AI
 */
function handleGenerateQuiz() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $admin = requireAdmin(); // Only admins can generate quizzes
    $data = getRequestBody();
    $topic = sanitize($data['topic'] ?? '');
    $count = (int)($data['count'] ?? 5);
    
    if (empty($topic)) errorResponse('Topic is required');
    if ($count < 1 || $count > 20) errorResponse('Question count must be between 1 and 20');
    
    $prompt = "You are an expert educator. Generate a quiz about \"$topic\" for students.\n";
    $prompt .= "Requirements:\n";
    $prompt .= "- Number of questions: $count\n";
    $prompt .= "- Each question must have exactly 4 multiple-choice options.\n";
    $prompt .= "- Output MUST be a valid JSON array of objects.\n";
    $prompt .= "- Each object must have these exact keys: \"question\" (string), \"options\" (array of 4 strings), \"correct\" (integer index 0-3).\n";
    $prompt .= "- Do not include any other text, markdown blocks, or explanations. Just the raw JSON array.";
    
    $aiResponse = callGeminiAPI($prompt);
    
    // Clean up potential markdown code blocks if the AI includes them
    $json = trim($aiResponse);
    if (strpos($json, '```json') === 0) {
        $json = substr($json, 7);
        if (strrpos($json, '```') === strlen($json) - 3) {
            $json = substr($json, 0, -3);
        }
    } elseif (strpos($json, '```') === 0) {
        $json = substr($json, 3);
        if (strrpos($json, '```') === strlen($json) - 3) {
            $json = substr($json, 0, -3);
        }
    }
    $json = trim($json);
    
    $questions = json_decode($json, true);
    
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($questions)) {
        // Fallback for development if API is mocked or returns invalid JSON
        if (GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
            $questions = [];
            for ($i = 0; $i < $count; $i++) {
                $questions[] = [
                    'question' => "Sample Question about $topic " . ($i+1),
                    'options' => ["Option A", "Option B", "Option C", "Option D"],
                    'correct' => 0
                ];
            }
        } else {
            errorResponse('AI failed to generate valid quiz data. Please try again.');
        }
    }
    
    successResponse(['questions' => $questions]);
}

/**
 * Call Google Gemini API
 */
function callGeminiAPI($prompt) {
    if (GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
        // Return mock response in dev mode without API key
        return "## AI Career Coach\n\n> **Note:** Gemini API key not configured. Please add your API key to `config/config.php` to enable AI-powered career coaching.\n\n### Sample Feedback\nThis is a placeholder response. Once configured, the AI coach will provide:\n- Personalized performance analysis\n- Specific learning recommendations\n- Career path guidance\n- Interview preparation tips";
    }
    
    $url = GEMINI_API_URL . '?key=' . GEMINI_API_KEY;
    
    $payload = json_encode([
        'contents' => [
            [
                'parts' => [
                    ['text' => $prompt]
                ]
            ]
        ],
        'generationConfig' => [
            'temperature' => 0.7,
            'maxOutputTokens' => 1024,
            'topP' => 0.9
        ]
    ]);
    
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_TIMEOUT => 30
    ]);
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    if ($httpCode !== 200) {
        return "Unable to generate AI feedback at this time. Please try again later.";
    }
    
    $result = json_decode($response, true);
    
    if (isset($result['candidates'][0]['content']['parts'][0]['text'])) {
        return $result['candidates'][0]['content']['parts'][0]['text'];
    }
    
    return "AI feedback generation failed. Please try again.";
}
