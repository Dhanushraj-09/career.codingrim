<?php
require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/includes/db.php';
require_once __DIR__ . '/includes/functions.php';

try {
    $db = getDB();
    $email = 'hr.codingrim@gmail.com';
    $password = 'codingrimhr123';
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    $name = 'Admin HR';
    
    // Check if user exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if ($user) {
        $stmt = $db->prepare("UPDATE users SET role = 'admin', password = ?, name = ? WHERE id = ?");
        $stmt->execute([$hashedPassword, $name, $user['id']]);
        echo "Successfully updated existing user to admin: $email\n";
    } else {
        $stmt = $db->prepare("INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, 'admin')");
        $stmt->execute([$email, $hashedPassword, $name]);
        echo "Successfully created new admin user: $email\n";
    }
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
