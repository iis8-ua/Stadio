CREATE DATABASE IF NOT EXISTS `stadio_test`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON `stadio_test`.* TO 'stadio'@'%';
FLUSH PRIVILEGES;
