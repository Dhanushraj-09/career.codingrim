<?php
/**
 * CODINGRIM CAREER - Admin Notifications API
 */

require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/functions.php';
require_once __DIR__ . '/../../includes/mailer.php';

$action = getParam('action', '');

switch ($action) {
    case 'send':
        handleSendNotification();
        break;
    case 'broadcast':
        handleBroadcast();
        break;
    case 'list':
        handleListNotifications();
        break;
    case 'user-notifications':
        handleUserNotifications();
        break;
    case 'mark-read':
        handleMarkRead();
        break;
    case 'delete':
        handleDeleteNotification();
        break;
    default:
        errorResponse('Invalid action', 400);
}

/**
 * Delete a notification
 */
function handleDeleteNotification() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    $user = requireLogin();
    
    $data = getRequestBody();
    $notifId = (int)($data['id'] ?? 0);
    if (!$notifId) errorResponse('Notification ID required');
    
    $db = getDB();
    
    if ($user['role'] === 'admin') {
        // Admin can delete any notification
        $stmt = $db->prepare("DELETE FROM notifications WHERE id = ?");
        $stmt->execute([$notifId]);
    } else {
        // Students can only delete notifications sent specifically to them
        // We don't delete broadcasts for students as it affects others
        $stmt = $db->prepare("DELETE FROM notifications WHERE id = ? AND user_id = ? AND is_broadcast = 0");
        $stmt->execute([$notifId, $user['id']]);
        if ($stmt->rowCount() === 0) {
            errorResponse('Notification not found or cannot be deleted', 403);
        }
    }
    
    successResponse([], 'Notification deleted successfully');
}

/**
 * Send notification to specific student
 */
function handleSendNotification() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $userId = (int)($data['user_id'] ?? 0);
    $email = sanitize($data['email'] ?? '');
    $title = sanitize($data['title'] ?? '');
    $message = sanitize($data['message'] ?? '');
    $type = sanitize($data['type'] ?? 'info');
    $sendEmail = (bool)($data['send_email'] ?? false);
    
    if ((!$userId && empty($email)) || empty($title) || empty($message)) {
        errorResponse('User ID or Email, title, and message are required');
    }
    
    $db = getDB();
    
    // Resolve email to user_id if needed
    if (!$userId && !empty($email)) {
        $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        $row = $stmt->fetch();
        if (!$row) errorResponse('Student with this email not found');
        $userId = $row['id'];
    }

    // Verify user exists and get info for email
    $stmt = $db->prepare("SELECT name, email FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if (!$user) errorResponse('User not found');
    
    $stmt = $db->prepare("INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)");
    $stmt->execute([$userId, $title, $message, $type]);
    
    // Send email if requested
    if ($sendEmail) {
        sendNotificationEmail($user['email'], $user['name'], $title, $message);
    }
    
    successResponse([], 'Notification sent successfully');
}

/**
 * Broadcast to all students
 */
function handleBroadcast() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $title = sanitize($data['title'] ?? '');
    $message = sanitize($data['message'] ?? '');
    $type = sanitize($data['type'] ?? 'info');
    $sendEmail = (bool)($data['send_email'] ?? false);
    
    if (empty($title) || empty($message)) {
        errorResponse('Title and message are required');
    }
    
    $db = getDB();
    
    // Create broadcast notification
    $stmt = $db->prepare("INSERT INTO notifications (user_id, title, message, type, is_broadcast) VALUES (NULL, ?, ?, ?, 1)");
    $stmt->execute([$title, $message, $type]);
    
    // Send emails to all students if requested
    if ($sendEmail) {
        $stmt = $db->query("SELECT name, email FROM users WHERE role = 'student' AND is_blocked = 0");
        $students = $stmt->fetchAll();
        foreach ($students as $student) {
            sendNotificationEmail($student['email'], $student['name'], $title, $message);
        }
    }
    
    successResponse([], 'Broadcast sent successfully');
}

/**
 * List all notifications (admin view)
 */
function handleListNotifications() {
    requireAdmin();
    $db = getDB();
    
    $page = max(1, (int)getParam('page', 1));
    $perPage = 20;
    $offset = ($page - 1) * $perPage;
    
    $stmt = $db->prepare("SELECT n.*, u.name as user_name, u.email as user_email 
                          FROM notifications n 
                          LEFT JOIN users u ON n.user_id = u.id 
                          ORDER BY n.created_at DESC LIMIT $perPage OFFSET $offset");
    $stmt->execute();
    $notifications = $stmt->fetchAll();
    
    $countStmt = $db->query("SELECT COUNT(*) as total FROM notifications");
    $total = $countStmt->fetch()['total'];
    
    successResponse([
        'notifications' => $notifications,
        'pagination' => ['total' => (int)$total, 'page' => $page, 'per_page' => $perPage, 'total_pages' => ceil($total / $perPage)]
    ]);
}

/**
 * Get notifications for current user (student)
 */
function handleUserNotifications() {
    $user = requireLogin();
    $db = getDB();
    
    $stmt = $db->prepare("SELECT * FROM notifications 
                          WHERE user_id = ? OR is_broadcast = 1 
                          ORDER BY created_at DESC LIMIT 50");
    $stmt->execute([$user['id']]);
    $notifications = $stmt->fetchAll();
    
    successResponse(['notifications' => $notifications]);
}

/**
 * Mark notification as read
 */
function handleMarkRead() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    $user = requireLogin();
    
    $data = getRequestBody();
    $notifId = (int)($data['notification_id'] ?? 0);
    $markAll = (bool)($data['mark_all'] ?? false);
    
    $db = getDB();
    
    if ($markAll) {
        $stmt = $db->prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ? OR is_broadcast = 1");
        $stmt->execute([$user['id']]);
    } elseif ($notifId) {
        $stmt = $db->prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR is_broadcast = 1)");
        $stmt->execute([$notifId, $user['id']]);
    }
    
    successResponse([], 'Notifications marked as read');
}
