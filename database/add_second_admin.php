<?php
/**
 * Migration script to add a second admin user
 */

require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../config/config.php';

try {
    $db = getDB();
    
    // Second admin credentials
    $email = 'rdhanu2002@gmail.com';
    $password = 'dhanush@3';
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Check if user exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if ($user) {
        // Update existing user to admin
        $stmt = $db->prepare("UPDATE users SET role = 'admin', password = ?, name = 'Admin codingrim ' WHERE id = ?");
        $stmt->execute([$hashedPassword, $user['id']]);
        echo "Successfully promoted existing user to admin (ID: {$user['id']})\n";
    } else {
        // Create new admin
        $stmt = $db->prepare("INSERT INTO users (email, password, name, role) VALUES (?, ?, 'Admin codingrim ', 'admin')");
        $stmt->execute([$email, $hashedPassword]);
        echo "Created new admin user: rdhanu2002@gmail.com\n";
    }
    
    echo "Migration complete.\n";
} catch (Exception $e) {
    echo "Migration failed: " . $e->getMessage() . "\n";
}
