<?php

require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/../includes/response.php';
require_once __DIR__ . '/../includes/validation.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, "Only POST requests are allowed.", null, 405);
}

$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    sendResponse(false, "Invalid JSON data.", null, 400);
}

$email = trim($input['email'] ?? '');
$password = $input['password'] ?? '';

if (!validateRequired($email) || !validateRequired($password)) {
    sendResponse(false, "Email and password are required.", null, 400);
}

if (!validateEmail($email)) {
    sendResponse(false, "Invalid email address.", null, 400);
}

try {
    $stmt = $pdo->prepare(
        "SELECT user_id, full_name, email, password_hash
         FROM users
         WHERE email = ?"
    );

    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        sendResponse(false, "Invalid email or password.", null, 401);
    }

    session_start();
    session_regenerate_id(true);

    $_SESSION['user_id'] = $user['user_id'];
    $_SESSION['full_name'] = $user['full_name'];

    sendResponse(true, "Login successful.", [
        "user_id" => $user['user_id'],
        "full_name" => $user['full_name'],
        "email" => $user['email']
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    sendResponse(false, "Login failed.", null, 500);
}