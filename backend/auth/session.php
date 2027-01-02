<?php

require_once __DIR__ . '/../includes/auth_check.php';

$userId = requireLogin();

require_once __DIR__ . '/../config/db.php';

try {
    $stmt = $pdo->prepare(
        "SELECT user_id, full_name, email, created_at
         FROM users
         WHERE user_id = ?"
    );

    $stmt->execute([$userId]);
    $user = $stmt->fetch();

    if (!$user) {
        sendResponse(false, "User not found.", null, 404);
    }

    sendResponse(true, "User session is active.", $user);

} catch (PDOException $e) {
    error_log($e->getMessage());
    sendResponse(false, "Unable to retrieve session details.", null, 500);
}