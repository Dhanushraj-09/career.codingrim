<?php
/**
 * CODINGRIM CAREER - Admin User Management API
 */

require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/functions.php';

requireAdmin();

$action = getParam('action', '');

switch ($action) {
    case 'list-admins':
        handleListAdmins();
        break;
    case 'create-admin':
        handleCreateAdmin();
        break;
    case 'delete-admin':
        handleDeleteAdmin();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * List all admins
 */
function handleListAdmins() {
    $db = getDB();
    $stmt = $db->query("SELECT id, email, name, role, created_at FROM users WHERE role = 'admin' ORDER BY created_at DESC");
    $admins = $stmt->fetchAll();
    
    successResponse(['admins' => $admins]);
}

/**
 * Create a new admin
 */
function handleCreateAdmin() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $data = getRequestBody();
    $email = sanitize($data['email'] ?? '');
    $name = sanitize($data['name'] ?? '');
    $password = $data['password'] ?? '';
    
    if (empty($email) || !isValidEmail($email)) errorResponse('Valid email required');
    if (empty($name)) errorResponse('Name is required');
    if (empty($password) || strlen($password) < 6) errorResponse('Password must be at least 6 characters');
    
    $db = getDB();
    
    // Check if email already exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) errorResponse('Email already registered');
    
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    $stmt = $db->prepare("INSERT INTO users (email, name, password, role, is_verified) VALUES (?, ?, ?, 'admin', 1)");
    $stmt->execute([$email, $name, $hashedPassword]);
    
    successResponse(['id' => $db->lastInsertId()], 'Admin created successfully');
}

/**
 * Delete an admin
 */
function handleDeleteAdmin() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    
    $data = getRequestBody();
    $adminId = (int)($data['id'] ?? 0);
    if (!$adminId) errorResponse('Admin ID required');
    
    // Prevent self-deletion
    $currentUser = getCurrentUser();
    if ($currentUser && $currentUser['id'] == $adminId) {
        errorResponse('You cannot delete your own account');
    }
    
    $db = getDB();
    $stmt = $db->prepare("DELETE FROM users WHERE id = ? AND role = 'admin'");
    $stmt->execute([$adminId]);
    
    if ($stmt->rowCount() === 0) errorResponse('Admin not found');
    
    successResponse([], 'Admin deleted successfully');
}
