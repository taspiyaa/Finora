<?php

session_start();

require_once __DIR__ . '/response.php';

function requireLogin()
{
    if (!isset($_SESSION['user_id'])) {
        sendResponse(
            false,
            "Unauthorized access. Please log in first.",
            null,
            401
        );
    }

    return $_SESSION['user_id'];
}