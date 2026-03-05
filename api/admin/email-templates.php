<?php
/**
 * FXI Global Career - Admin Email Templates API
 */

require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/functions.php';

$action = getParam('action', '');

switch ($action) {
    case 'list':
        handleListTemplates();
        break;
    case 'create':
        handleCreateTemplate();
        break;
    case 'update':
        handleUpdateTemplate();
        break;
    case 'delete':
        handleDeleteTemplate();
        break;
    case 'preview':
        handlePreviewTemplate();
        break;
    default:
        errorResponse('Invalid action', 400);
}

function handleListTemplates() {
    requireAdmin();
    $db = getDB();
    
    $stmt = $db->query("SELECT * FROM email_templates ORDER BY created_at DESC");
    $templates = $stmt->fetchAll();
    
    foreach ($templates as &$t) {
        if (is_string($t['placeholders'])) {
            $t['placeholders'] = json_decode($t['placeholders'], true) ?: [];
        }
    }
    
    successResponse(['templates' => $templates]);
}

function handleCreateTemplate() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    if (empty($data['name']) || empty($data['subject']) || empty($data['body'])) {
        errorResponse('Name, subject, and body are required');
    }
    
    $db = getDB();
    $stmt = $db->prepare("INSERT INTO email_templates (name, subject, body, placeholders) VALUES (?, ?, ?, ?)");
    $stmt->execute([
        sanitize($data['name']),
        sanitize($data['subject']),
        $data['body'], // Allow HTML
        json_encode($data['placeholders'] ?? [])
    ]);
    
    successResponse(['template_id' => (int)$db->lastInsertId()], 'Template created');
}

function handleUpdateTemplate() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $id = (int)($data['id'] ?? 0);
    if (!$id) errorResponse('Template ID required');
    
    $db = getDB();
    $updates = [];
    $params = [];
    
    foreach (['name', 'subject', 'is_active'] as $field) {
        if (isset($data[$field])) {
            $updates[] = "$field = ?";
            $params[] = $field === 'is_active' ? (int)$data[$field] : sanitize($data[$field]);
        }
    }
    
    if (isset($data['body'])) {
        $updates[] = "body = ?";
        $params[] = $data['body'];
    }
    
    if (isset($data['placeholders'])) {
        $updates[] = "placeholders = ?";
        $params[] = json_encode($data['placeholders']);
    }
    
    if (empty($updates)) errorResponse('No fields to update');
    
    $params[] = $id;
    $stmt = $db->prepare("UPDATE email_templates SET " . implode(', ', $updates) . " WHERE id = ?");
    $stmt->execute($params);
    
    successResponse([], 'Template updated');
}

function handleDeleteTemplate() {
    if (getMethod() !== 'POST') errorResponse('Method not allowed', 405);
    requireAdmin();
    
    $data = getRequestBody();
    $id = (int)($data['id'] ?? 0);
    if (!$id) errorResponse('Template ID required');
    
    $db = getDB();
    $stmt = $db->prepare("DELETE FROM email_templates WHERE id = ?");
    $stmt->execute([$id]);
    
    successResponse([], 'Template deleted');
}

function handlePreviewTemplate() {
    requireAdmin();
    $id = (int)getParam('id', 0);
    if (!$id) errorResponse('Template ID required');
    
    $db = getDB();
    $stmt = $db->prepare("SELECT * FROM email_templates WHERE id = ?");
    $stmt->execute([$id]);
    $template = $stmt->fetch();
    
    if (!$template) errorResponse('Template not found', 404);
    
    // Replace placeholders with sample data
    $sampleData = [
        '{{name}}' => 'John Doe',
        '{{email}}' => 'john@example.com',
        '{{otp}}' => '123456',
        '{{job_title}}' => 'Full Stack Developer',
        '{{company}}' => 'TechCorp'
    ];
    
    $preview = str_replace(array_keys($sampleData), array_values($sampleData), $template['body']);
    
    successResponse(['preview' => $preview, 'template' => $template]);
}
