<?php

function validateRequired($value)
{
    return isset($value) && trim((string)$value) !== '';
}

function validateEmail($email)
{
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function validatePassword($password)
{
    return strlen($password) >= 8;
}

function validateAmount($amount)
{
    return is_numeric($amount) && $amount > 0;
}