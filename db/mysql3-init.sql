CREATE DATABASE IF NOT EXISTS demo;
USE demo;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  source_db VARCHAR(50) NOT NULL
);

INSERT INTO users (name, email, source_db) VALUES
  ('Grace',   'grace@db3.com',   'mysql3'),
  ('Heidi',   'heidi@db3.com',   'mysql3'),
  ('Ivan',    'ivan@db3.com',    'mysql3');
