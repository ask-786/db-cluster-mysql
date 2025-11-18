CREATE DATABASE IF NOT EXISTS demo;
USE demo;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  source_db VARCHAR(50) NOT NULL
);

INSERT INTO users (name, email, source_db) VALUES
  ('Dave',    'dave@db2.com',    'mysql2'),
  ('Eve',     'eve@db2.com',     'mysql2'),
  ('Frank',   'frank@db2.com',   'mysql2');

