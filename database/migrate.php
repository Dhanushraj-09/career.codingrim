<?php
require_once 'includes/db.php';
$db = getDB();
try {
    $db->exec("ALTER TABLE users ADD COLUMN password VARCHAR(255) DEFAULT NULL AFTER email");
    echo "Added password column\n";
} catch (Exception $e) {
    echo "Error adding password column: " . $e->getMessage() . "\n";
}
try {
    $db->exec("ALTER TABLE users ADD COLUMN is_verified TINYINT(1) NOT NULL DEFAULT 0 AFTER role");
    echo "Added is_verified column\n";
} catch (Exception $e) {
    echo "Error adding is_verified column: " . $e->getMessage() . "\n";
}
echo "Migration complete\n";
