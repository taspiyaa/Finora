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

$fullName = trim($input['full_name'] ?? '');
$email = trim($input['email'] ?? '');
$password = $input['password'] ?? '';

if (!validateRequired($fullName) ||
    !validateRequired($email) ||
    !validateRequired($password)) {
    sendResponse(false, "All fields are required.", null, 400);
}

if (!validateEmail($email)) {
    sendResponse(false, "Invalid email address.", null, 400);
}

if (!validatePassword($password)) {
    sendResponse(false, "Password must be at least 8 characters.", null, 400);
}

try {
    $checkEmail = $pdo->prepare(
        "SELECT user_id FROM users WHERE email = ?"
    );

    $checkEmail->execute([$email]);

    if ($checkEmail->fetch()) {
        sendResponse(false, "Email already registered.", null, 409);
    }

    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare(
        "INSERT INTO users (full_name, email, password_hash)
         VALUES (?, ?, ?)"
    );

    $stmt->execute([$fullName, $email, $passwordHash]);

    sendResponse(true, "Registration successful.", [
        "user_id" => $pdo->lastInsertId(),
        "full_name" => $fullName,
        "email" => $email
    ], 201);

} catch (PDOException $e) {
    error_log($e->getMessage());
    sendResponse(false, "Registration failed.", null, 500);
}