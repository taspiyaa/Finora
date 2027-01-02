-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 02, 2027 at 08:34 PM
-- Server version: 10.11.16-MariaDB
-- PHP Version: 8.3.36

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `finora_db`
--

DELIMITER $$
--
-- Procedures
--
CREATE DEFINER=`root`@`localhost` PROCEDURE `GetMonthlyFinancialSummary` (IN `p_user_id` INT, IN `p_year` INT, IN `p_month` INT)   BEGIN
    SELECT
        SUM(CASE
            WHEN transaction_type = 'income' THEN amount
            ELSE 0
        END) AS total_income,

        SUM(CASE
            WHEN transaction_type = 'expense' THEN amount
            ELSE 0
        END) AS total_expenses,

        COUNT(*) AS total_transactions

    FROM transactions

    WHERE user_id = p_user_id
      AND YEAR(transaction_date) = p_year
      AND MONTH(transaction_date) = p_month;
END$$

DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `accounts`
--

CREATE TABLE `accounts` (
  `account_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `account_name` varchar(100) NOT NULL,
  `account_type` enum('cash','bank','mobile_banking','other') NOT NULL,
  `balance` decimal(12,2) NOT NULL DEFAULT 0.00,
  `currency` char(3) NOT NULL DEFAULT 'BDT',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Stand-in structure for view `account_balance_summary`
-- (See below for the actual view)
--
CREATE TABLE `account_balance_summary` (
`user_id` int(11)
,`account_id` int(11)
,`account_name` varchar(100)
,`account_type` enum('cash','bank','mobile_banking','other')
,`balance` decimal(12,2)
,`currency` char(3)
,`created_at` timestamp
);

-- --------------------------------------------------------

--
-- Table structure for table `account_test`
--

CREATE TABLE `account_test` (
  `account_id` int(11) NOT NULL,
  `balance` decimal(12,2) NOT NULL
) ;

--
-- Dumping data for table `account_test`
--

INSERT INTO `account_test` (`account_id`, `balance`) VALUES
(1, 5000.00);

-- --------------------------------------------------------

--
-- Table structure for table `activity_logs`
--

CREATE TABLE `activity_logs` (
  `log_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `action_type` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `budgets`
--

CREATE TABLE `budgets` (
  `budget_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `category_id` int(11) NOT NULL,
  `budget_name` varchar(100) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Stand-in structure for view `budget_progress_summary`
-- (See below for the actual view)
--
CREATE TABLE `budget_progress_summary` (
`budget_id` int(11)
,`user_id` int(11)
,`budget_name` varchar(100)
,`category_name` varchar(100)
,`budget_amount` decimal(12,2)
,`total_spent` decimal(34,2)
,`remaining_budget` decimal(35,2)
,`budget_status` varchar(13)
);

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `category_id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `category_name` varchar(100) NOT NULL,
  `category_type` enum('income','expense') NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_default` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`category_id`, `user_id`, `category_name`, `category_type`, `description`, `is_default`, `created_at`) VALUES
(1, NULL, 'Food', 'expense', 'Food and dining expenses', 1, '2027-01-02 16:20:28'),
(2, NULL, 'Transport', 'expense', 'Transportation expenses', 1, '2027-01-02 16:20:28'),
(3, NULL, 'Education', 'expense', 'Educational expenses', 1, '2027-01-02 16:20:28'),
(4, NULL, 'Shopping', 'expense', 'Shopping and personal purchases', 1, '2027-01-02 16:20:28'),
(5, NULL, 'Entertainment', 'expense', 'Entertainment and leisure', 1, '2027-01-02 16:20:28'),
(6, NULL, 'Bills', 'expense', 'Utility and other bills', 1, '2027-01-02 16:20:28'),
(7, NULL, 'Housing', 'expense', 'Rent and housing expenses', 1, '2027-01-02 16:20:28'),
(8, NULL, 'Health', 'expense', 'Medical and healthcare expenses', 1, '2027-01-02 16:20:28'),
(9, NULL, 'Salary', 'income', 'Salary income', 1, '2027-01-02 16:20:28'),
(10, NULL, 'Allowance', 'income', 'Allowance and pocket money', 1, '2027-01-02 16:20:28'),
(11, NULL, 'Freelancing', 'income', 'Freelancing income', 1, '2027-01-02 16:20:28'),
(12, NULL, 'Tutoring', 'income', 'Tutoring income', 1, '2027-01-02 16:20:28'),
(13, NULL, 'Other', 'expense', 'Other expenses', 1, '2027-01-02 16:20:28');

-- --------------------------------------------------------

--
-- Stand-in structure for view `category_expense_summary`
-- (See below for the actual view)
--
CREATE TABLE `category_expense_summary` (
`user_id` int(11)
,`category_id` int(11)
,`category_name` varchar(100)
,`total_spent` decimal(34,2)
,`transaction_count` bigint(21)
,`average_spending` decimal(16,6)
);

-- --------------------------------------------------------

--
-- Table structure for table `crud_test`
--

CREATE TABLE `crud_test` (
  `account_id` int(11) NOT NULL,
  `account_name` varchar(100) NOT NULL,
  `balance` decimal(12,2) DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `crud_test`
--

INSERT INTO `crud_test` (`account_id`, `account_name`, `balance`) VALUES
(2, 'Student Savings', 5000.00);

-- --------------------------------------------------------

--
-- Table structure for table `debts`
--

CREATE TABLE `debts` (
  `debt_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `debt_type` enum('borrowed','lent') NOT NULL,
  `person_name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `principal_amount` decimal(12,2) NOT NULL,
  `remaining_amount` decimal(12,2) NOT NULL,
  `debt_date` date NOT NULL,
  `due_date` date DEFAULT NULL,
  `status` enum('active','paid','overdue') NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `debt_payments`
--

CREATE TABLE `debt_payments` (
  `payment_id` int(11) NOT NULL,
  `debt_id` int(11) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `payment_date` datetime NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `default_test`
--

CREATE TABLE `default_test` (
  `id` int(11) NOT NULL,
  `account_type` varchar(30) DEFAULT 'cash'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `default_test`
--

INSERT INTO `default_test` (`id`, `account_type`) VALUES
(1, 'cash');

-- --------------------------------------------------------

--
-- Table structure for table `goal_contributions`
--

CREATE TABLE `goal_contributions` (
  `contribution_id` int(11) NOT NULL,
  `goal_id` int(11) NOT NULL,
  `account_id` int(11) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `contribution_date` datetime NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Stand-in structure for view `monthly_financial_summary`
-- (See below for the actual view)
--
CREATE TABLE `monthly_financial_summary` (
`user_id` int(11)
,`year` int(5)
,`month` int(3)
,`total_income` decimal(34,2)
,`total_expenses` decimal(34,2)
,`net_balance` decimal(34,2)
);

-- --------------------------------------------------------

--
-- Table structure for table `recurring_payments`
--

CREATE TABLE `recurring_payments` (
  `recurring_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `account_id` int(11) NOT NULL,
  `category_id` int(11) DEFAULT NULL,
  `payment_name` varchar(100) NOT NULL,
  `payment_type` enum('income','expense') NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `frequency` enum('daily','weekly','monthly','yearly') NOT NULL,
  `start_date` date NOT NULL,
  `next_due_date` date NOT NULL,
  `end_date` date DEFAULT NULL,
  `status` enum('active','paused','completed') NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `savings_goals`
--

CREATE TABLE `savings_goals` (
  `goal_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `goal_name` varchar(100) NOT NULL,
  `target_amount` decimal(12,2) NOT NULL,
  `current_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `target_date` date DEFAULT NULL,
  `status` enum('active','completed','cancelled') NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Stand-in structure for view `savings_goal_progress`
-- (See below for the actual view)
--
CREATE TABLE `savings_goal_progress` (
`goal_id` int(11)
,`user_id` int(11)
,`goal_name` varchar(100)
,`target_amount` decimal(12,2)
,`total_saved` decimal(34,2)
,`remaining_amount` decimal(35,2)
,`progress_percentage` decimal(40,2)
);

-- --------------------------------------------------------

--
-- Table structure for table `subscriptions`
--

CREATE TABLE `subscriptions` (
  `subscription_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `account_id` int(11) NOT NULL,
  `service_name` varchar(100) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `billing_cycle` enum('monthly','yearly','weekly') NOT NULL,
  `start_date` date NOT NULL,
  `next_billing_date` date NOT NULL,
  `status` enum('active','cancelled','expired') NOT NULL DEFAULT 'active',
  `notes` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `test_accounts`
--

CREATE TABLE `test_accounts` (
  `account_id` int(11) NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `account_name` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `test_categories`
--

CREATE TABLE `test_categories` (
  `category_id` int(11) NOT NULL,
  `category_name` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `test_transactions`
--

CREATE TABLE `test_transactions` (
  `transaction_id` int(11) NOT NULL,
  `category_id` int(11) DEFAULT NULL,
  `amount` decimal(12,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `test_transactions`
--

INSERT INTO `test_transactions` (`transaction_id`, `category_id`, `amount`) VALUES
(101, NULL, 500.00);

-- --------------------------------------------------------

--
-- Table structure for table `test_users`
--

CREATE TABLE `test_users` (
  `user_id` int(11) NOT NULL,
  `full_name` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `transactions`
--

CREATE TABLE `transactions` (
  `transaction_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `account_id` int(11) NOT NULL,
  `category_id` int(11) DEFAULT NULL,
  `transaction_type` enum('income','expense','transfer') NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `transaction_date` datetime NOT NULL,
  `transfer_to_account_id` int(11) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Triggers `transactions`
--
DELIMITER $$
CREATE TRIGGER `after_transaction_insert` AFTER INSERT ON `transactions` FOR EACH ROW BEGIN
    INSERT INTO activity_logs (
        user_id,
        action_type,
        description
    )
    VALUES (
        NEW.user_id,
        'CREATE_TRANSACTION',
        CONCAT(
            'New ',
            NEW.transaction_type,
            ' transaction of BDT ',
            NEW.amount
        )
    );
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `before_transaction_insert` BEFORE INSERT ON `transactions` FOR EACH ROW BEGIN
    IF NEW.amount <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Transaction amount must be greater than zero';
    END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `transfer_final_test`
--

CREATE TABLE `transfer_final_test` (
  `account_id` int(11) NOT NULL,
  `balance` decimal(12,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `transfer_final_test`
--

INSERT INTO `transfer_final_test` (`account_id`, `balance`) VALUES
(1, 4000.00),
(2, 3000.00);

-- --------------------------------------------------------

--
-- Table structure for table `update_categories`
--

CREATE TABLE `update_categories` (
  `category_id` int(11) NOT NULL,
  `category_name` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `update_categories`
--

INSERT INTO `update_categories` (`category_id`, `category_name`) VALUES
(10, 'Food');

-- --------------------------------------------------------

--
-- Table structure for table `update_transactions`
--

CREATE TABLE `update_transactions` (
  `transaction_id` int(11) NOT NULL,
  `category_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `update_transactions`
--

INSERT INTO `update_transactions` (`transaction_id`, `category_id`) VALUES
(101, 10);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `user_id` int(11) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`user_id`, `full_name`, `email`, `password_hash`, `created_at`) VALUES
(1, 'Test Student', 'teststudent@example.com', '$2y$10$qmf5rycmaBP9S3TAZ3UA6.Cu03jPtILCuCw/9Y7xRcC3ulQPynP4e', '2027-01-02 18:11:15');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `accounts`
--
ALTER TABLE `accounts`
  ADD PRIMARY KEY (`account_id`),
  ADD KEY `idx_accounts_user` (`user_id`);

--
-- Indexes for table `account_test`
--
ALTER TABLE `account_test`
  ADD PRIMARY KEY (`account_id`);

--
-- Indexes for table `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `idx_activity_user_date` (`user_id`,`created_at`);

--
-- Indexes for table `budgets`
--
ALTER TABLE `budgets`
  ADD PRIMARY KEY (`budget_id`),
  ADD KEY `fk_budgets_category` (`category_id`),
  ADD KEY `idx_budgets_user` (`user_id`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`category_id`),
  ADD KEY `fk_categories_user` (`user_id`);

--
-- Indexes for table `crud_test`
--
ALTER TABLE `crud_test`
  ADD PRIMARY KEY (`account_id`);

--
-- Indexes for table `debts`
--
ALTER TABLE `debts`
  ADD PRIMARY KEY (`debt_id`),
  ADD KEY `idx_debts_user` (`user_id`);

--
-- Indexes for table `debt_payments`
--
ALTER TABLE `debt_payments`
  ADD PRIMARY KEY (`payment_id`),
  ADD KEY `fk_debt_payments_debt` (`debt_id`);

--
-- Indexes for table `default_test`
--
ALTER TABLE `default_test`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `goal_contributions`
--
ALTER TABLE `goal_contributions`
  ADD PRIMARY KEY (`contribution_id`),
  ADD KEY `fk_contributions_goal` (`goal_id`),
  ADD KEY `fk_contributions_account` (`account_id`);

--
-- Indexes for table `recurring_payments`
--
ALTER TABLE `recurring_payments`
  ADD PRIMARY KEY (`recurring_id`),
  ADD KEY `fk_recurring_account` (`account_id`),
  ADD KEY `fk_recurring_category` (`category_id`),
  ADD KEY `idx_recurring_user` (`user_id`);

--
-- Indexes for table `savings_goals`
--
ALTER TABLE `savings_goals`
  ADD PRIMARY KEY (`goal_id`),
  ADD KEY `idx_goals_user` (`user_id`);

--
-- Indexes for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD PRIMARY KEY (`subscription_id`),
  ADD KEY `fk_subscriptions_account` (`account_id`),
  ADD KEY `idx_subscriptions_user` (`user_id`);

--
-- Indexes for table `test_accounts`
--
ALTER TABLE `test_accounts`
  ADD PRIMARY KEY (`account_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `test_categories`
--
ALTER TABLE `test_categories`
  ADD PRIMARY KEY (`category_id`);

--
-- Indexes for table `test_transactions`
--
ALTER TABLE `test_transactions`
  ADD PRIMARY KEY (`transaction_id`),
  ADD KEY `category_id` (`category_id`);

--
-- Indexes for table `test_users`
--
ALTER TABLE `test_users`
  ADD PRIMARY KEY (`user_id`);

--
-- Indexes for table `transactions`
--
ALTER TABLE `transactions`
  ADD PRIMARY KEY (`transaction_id`),
  ADD KEY `fk_transactions_account` (`account_id`),
  ADD KEY `fk_transactions_transfer_account` (`transfer_to_account_id`),
  ADD KEY `idx_transactions_user_date` (`user_id`,`transaction_date`),
  ADD KEY `idx_transactions_category` (`category_id`),
  ADD KEY `idx_transactions_type_date` (`transaction_type`,`transaction_date`);

--
-- Indexes for table `transfer_final_test`
--
ALTER TABLE `transfer_final_test`
  ADD PRIMARY KEY (`account_id`);

--
-- Indexes for table `update_categories`
--
ALTER TABLE `update_categories`
  ADD PRIMARY KEY (`category_id`);

--
-- Indexes for table `update_transactions`
--
ALTER TABLE `update_transactions`
  ADD PRIMARY KEY (`transaction_id`),
  ADD KEY `category_id` (`category_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `accounts`
--
ALTER TABLE `accounts`
  MODIFY `account_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `activity_logs`
--
ALTER TABLE `activity_logs`
  MODIFY `log_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `budgets`
--
ALTER TABLE `budgets`
  MODIFY `budget_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `category_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `crud_test`
--
ALTER TABLE `crud_test`
  MODIFY `account_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `debts`
--
ALTER TABLE `debts`
  MODIFY `debt_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `debt_payments`
--
ALTER TABLE `debt_payments`
  MODIFY `payment_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `goal_contributions`
--
ALTER TABLE `goal_contributions`
  MODIFY `contribution_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `recurring_payments`
--
ALTER TABLE `recurring_payments`
  MODIFY `recurring_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `savings_goals`
--
ALTER TABLE `savings_goals`
  MODIFY `goal_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `subscriptions`
--
ALTER TABLE `subscriptions`
  MODIFY `subscription_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `transactions`
--
ALTER TABLE `transactions`
  MODIFY `transaction_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `user_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

-- --------------------------------------------------------

--
-- Structure for view `account_balance_summary`
--
DROP TABLE IF EXISTS `account_balance_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `account_balance_summary`  AS SELECT `a`.`user_id` AS `user_id`, `a`.`account_id` AS `account_id`, `a`.`account_name` AS `account_name`, `a`.`account_type` AS `account_type`, `a`.`balance` AS `balance`, `a`.`currency` AS `currency`, `a`.`created_at` AS `created_at` FROM `accounts` AS `a` ;

-- --------------------------------------------------------

--
-- Structure for view `budget_progress_summary`
--
DROP TABLE IF EXISTS `budget_progress_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `budget_progress_summary`  AS SELECT `b`.`budget_id` AS `budget_id`, `b`.`user_id` AS `user_id`, `b`.`budget_name` AS `budget_name`, `c`.`category_name` AS `category_name`, `b`.`amount` AS `budget_amount`, coalesce(sum(`t`.`amount`),0) AS `total_spent`, `b`.`amount`- coalesce(sum(`t`.`amount`),0) AS `remaining_budget`, CASE WHEN coalesce(sum(`t`.`amount`),0) > `b`.`amount` THEN 'Exceeded' ELSE 'Within Budget' END AS `budget_status` FROM ((`budgets` `b` join `categories` `c` on(`b`.`category_id` = `c`.`category_id`)) left join `transactions` `t` on(`t`.`user_id` = `b`.`user_id` and `t`.`category_id` = `b`.`category_id` and `t`.`transaction_type` = 'expense' and `t`.`transaction_date` >= `b`.`start_date` and `t`.`transaction_date` < `b`.`end_date` + interval 1 day)) GROUP BY `b`.`budget_id`, `b`.`user_id`, `b`.`budget_name`, `c`.`category_name`, `b`.`amount` ;

-- --------------------------------------------------------

--
-- Structure for view `category_expense_summary`
--
DROP TABLE IF EXISTS `category_expense_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `category_expense_summary`  AS SELECT `t`.`user_id` AS `user_id`, `c`.`category_id` AS `category_id`, `c`.`category_name` AS `category_name`, sum(`t`.`amount`) AS `total_spent`, count(`t`.`transaction_id`) AS `transaction_count`, avg(`t`.`amount`) AS `average_spending` FROM (`transactions` `t` join `categories` `c` on(`t`.`category_id` = `c`.`category_id`)) WHERE `t`.`transaction_type` = 'expense' GROUP BY `t`.`user_id`, `c`.`category_id`, `c`.`category_name` ;

-- --------------------------------------------------------

--
-- Structure for view `monthly_financial_summary`
--
DROP TABLE IF EXISTS `monthly_financial_summary`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `monthly_financial_summary`  AS SELECT `transactions`.`user_id` AS `user_id`, year(`transactions`.`transaction_date`) AS `year`, month(`transactions`.`transaction_date`) AS `month`, sum(case when `transactions`.`transaction_type` = 'income' then `transactions`.`amount` else 0 end) AS `total_income`, sum(case when `transactions`.`transaction_type` = 'expense' then `transactions`.`amount` else 0 end) AS `total_expenses`, sum(case when `transactions`.`transaction_type` = 'income' then `transactions`.`amount` when `transactions`.`transaction_type` = 'expense' then -`transactions`.`amount` else 0 end) AS `net_balance` FROM `transactions` GROUP BY `transactions`.`user_id`, year(`transactions`.`transaction_date`), month(`transactions`.`transaction_date`) ;

-- --------------------------------------------------------

--
-- Structure for view `savings_goal_progress`
--
DROP TABLE IF EXISTS `savings_goal_progress`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `savings_goal_progress`  AS SELECT `sg`.`goal_id` AS `goal_id`, `sg`.`user_id` AS `user_id`, `sg`.`goal_name` AS `goal_name`, `sg`.`target_amount` AS `target_amount`, coalesce(sum(`gc`.`amount`),0) AS `total_saved`, `sg`.`target_amount`- coalesce(sum(`gc`.`amount`),0) AS `remaining_amount`, round(coalesce(sum(`gc`.`amount`),0) / nullif(`sg`.`target_amount`,0) * 100,2) AS `progress_percentage` FROM (`savings_goals` `sg` left join `goal_contributions` `gc` on(`sg`.`goal_id` = `gc`.`goal_id`)) GROUP BY `sg`.`goal_id`, `sg`.`user_id`, `sg`.`goal_name`, `sg`.`target_amount` ;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `accounts`
--
ALTER TABLE `accounts`
  ADD CONSTRAINT `fk_accounts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD CONSTRAINT `fk_activity_logs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `budgets`
--
ALTER TABLE `budgets`
  ADD CONSTRAINT `fk_budgets_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_budgets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `categories`
--
ALTER TABLE `categories`
  ADD CONSTRAINT `fk_categories_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `debts`
--
ALTER TABLE `debts`
  ADD CONSTRAINT `fk_debts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `debt_payments`
--
ALTER TABLE `debt_payments`
  ADD CONSTRAINT `fk_debt_payments_debt` FOREIGN KEY (`debt_id`) REFERENCES `debts` (`debt_id`) ON DELETE CASCADE;

--
-- Constraints for table `goal_contributions`
--
ALTER TABLE `goal_contributions`
  ADD CONSTRAINT `fk_contributions_account` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`account_id`),
  ADD CONSTRAINT `fk_contributions_goal` FOREIGN KEY (`goal_id`) REFERENCES `savings_goals` (`goal_id`) ON DELETE CASCADE;

--
-- Constraints for table `recurring_payments`
--
ALTER TABLE `recurring_payments`
  ADD CONSTRAINT `fk_recurring_account` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`account_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_recurring_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_recurring_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `savings_goals`
--
ALTER TABLE `savings_goals`
  ADD CONSTRAINT `fk_goals_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `subscriptions`
--
ALTER TABLE `subscriptions`
  ADD CONSTRAINT `fk_subscriptions_account` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`account_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_subscriptions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `test_accounts`
--
ALTER TABLE `test_accounts`
  ADD CONSTRAINT `test_accounts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `test_users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `test_transactions`
--
ALTER TABLE `test_transactions`
  ADD CONSTRAINT `test_transactions_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `test_categories` (`category_id`) ON DELETE SET NULL;

--
-- Constraints for table `transactions`
--
ALTER TABLE `transactions`
  ADD CONSTRAINT `fk_transactions_account` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`account_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_transactions_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_transactions_transfer_account` FOREIGN KEY (`transfer_to_account_id`) REFERENCES `accounts` (`account_id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_transactions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE;

--
-- Constraints for table `update_transactions`
--
ALTER TABLE `update_transactions`
  ADD CONSTRAINT `update_transactions_ibfk_1` FOREIGN KEY (`category_id`) REFERENCES `update_categories` (`category_id`) ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
