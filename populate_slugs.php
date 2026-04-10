<?php
require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/includes/db.php';
require_once __DIR__ . '/includes/functions.php';

function slugify($text) {
    // Replace non letter or digits by -
    $text = preg_replace('~[^\pL\d]+~u', '-', $text);
    // Transliterate
    $text = iconv('utf-8', 'us-ascii//TRANSLIT', $text);
    // Remove unwanted characters
    $text = preg_replace('~[^-\w]+~', '', $text);
    // Trim
    $text = trim($text, '-');
    // Remove duplicate -
    $text = preg_replace('~-+~', '-', $text);
    // Lowercase
    $text = strtolower($text);
    if (empty($text)) {
        return 'n-a';
    }
    return $text;
}

$db = getDB();

// Check if slug column exists
$stmt = $db->query("SHOW COLUMNS FROM jobs LIKE 'slug'");
if (!$stmt->fetch()) {
    echo "Adding slug column to jobs table...\n";
    $db->exec("ALTER TABLE jobs ADD COLUMN slug VARCHAR(255) UNIQUE AFTER title");
}

$stmt = $db->query("SELECT id, title FROM jobs WHERE slug IS NULL OR slug = ''");
$jobs = $stmt->fetchAll();

echo "Found " . count($jobs) . " jobs to update.\n";

foreach ($jobs as $job) {
    $slug = slugify($job['title']);
    
    // Ensure uniqueness
    $originalSlug = $slug;
    $counter = 1;
    while (true) {
        $checkStmt = $db->prepare("SELECT id FROM jobs WHERE slug = ? AND id != ?");
        $checkStmt->execute([$slug, $job['id']]);
        if (!$checkStmt->fetch()) {
            break;
        }
        $slug = $originalSlug . '-' . $counter;
        $counter++;
    }
    
    $updateStmt = $db->prepare("UPDATE jobs SET slug = ? WHERE id = ?");
    $updateStmt->execute([$slug, $job['id']]);
    echo "Updated Job #{$job['id']}: {$job['title']} -> {$slug}\n";
}

echo "Done!\n";
