<?php
/**
 * FXI Global Career - File Upload API (Resume)
 */

require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/functions.php';

// Check if logged in
requireLogin();

// CORS Headers (already in config but for double safety)
header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    errorResponse('Invalid request method', 405);
}

// Check if file was uploaded
if (!isset($_FILES['resume']) || $_FILES['resume']['error'] !== UPLOAD_ERR_OK) {
    if (isset($_FILES['resume'])) {
        $error_code = $_FILES['resume']['error'];
        $error_msgs = [
            UPLOAD_ERR_INI_SIZE   => 'The uploaded file exceeds the upload_max_filesize directive in php.ini',
            UPLOAD_ERR_FORM_SIZE  => 'The uploaded file exceeds the MAX_FILE_SIZE directive that was specified in the HTML form',
            UPLOAD_ERR_PARTIAL    => 'The uploaded file was only partially uploaded',
            UPLOAD_ERR_NO_FILE    => 'No file was uploaded',
            UPLOAD_ERR_NO_TMP_DIR => 'Missing a temporary folder',
            UPLOAD_ERR_CANT_WRITE => 'Failed to write file to disk',
            UPLOAD_ERR_EXTENSION  => 'A PHP extension stopped the file upload',
        ];
        errorResponse($error_msgs[$error_code] ?? 'Unknown upload error', 400);
    }
    errorResponse('No file uploaded', 400);
}

$file = $_FILES['resume'];
$fileName = $file['name'];
$fileTmpName = $file['tmp_name'];
$fileSize = $file['size'];
$fileType = $file['type'];

// Allow only PDF, DOC, DOCX
$allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

if (!in_array($fileType, $allowedTypes)) {
    errorResponse('Invalid file type. Only PDF and Word documents are allowed.', 400);
}

// Limit size to 5MB
$maxSize = 5 * 1024 * 1024; // 5MB
if ($fileSize > $maxSize) {
    errorResponse('File size exceeds the 5MB limit.', 400);
}

// Generate unique filename
$user = getCurrentUser();
$extension = pathinfo($fileName, PATHINFO_EXTENSION);
$newFileName = 'resume_' . $user['id'] . '_' . time() . '.' . $extension;
$uploadDir = __DIR__ . '/../uploads/';
$destPath = $uploadDir . $newFileName;

// Create uploads directory if not exists
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

if (move_uploaded_file($fileTmpName, $destPath)) {
    $db = getDB();
    $resumeUrl = 'uploads/' . $newFileName;
    
    // Update student profile with resume URL
    $stmt = $db->prepare("UPDATE student_profiles SET resume_url = ? WHERE user_id = ?");
    $stmt->execute([$resumeUrl, $user['id']]);
    
    successResponse([
        'message' => 'Resume uploaded successfully',
        'resume_url' => $resumeUrl
    ]);
} else {
    errorResponse('Failed to move uploaded file', 500);
}
