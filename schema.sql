-- Crear la base de datos
CREATE DATABASE IF NOT EXISTS RockstarTD;
USE RockstarTD;

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    confirmation_code VARCHAR(6) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de tableros (Por Hacer, En Progreso, Completado)
CREATE TABLE IF NOT EXISTS boards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    position INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_position (position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de tarjetas (ahora con título y descripción)
CREATE TABLE IF NOT EXISTS cards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    board_id INT NOT NULL,
    created_by_user_id INT NOT NULL,
    assigned_to_user_id INT NOT NULL,
    is_reassignment_locked BOOLEAN DEFAULT FALSE,
    first_board_entry_time TIMESTAMP NULL,
    last_board_entry_time TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_board_id (board_id),
    INDEX idx_created_by (created_by_user_id),
    INDEX idx_assigned_to (assigned_to_user_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de tareas dentro de cada tarjeta
CREATE TABLE IF NOT EXISTS card_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id INT NOT NULL,
    task_text VARCHAR(500) NOT NULL,
    is_completed BOOLEAN DEFAULT FALSE,
    position INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE,
    INDEX idx_card_id (card_id),
    INDEX idx_position (position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de historial de movimientos de tarjetas entre tableros
CREATE TABLE IF NOT EXISTS card_board_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id INT NOT NULL,
    from_board_id INT,
    to_board_id INT NOT NULL,
    moved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE,
    FOREIGN KEY (from_board_id) REFERENCES boards(id) ON DELETE CASCADE,
    FOREIGN KEY (to_board_id) REFERENCES boards(id) ON DELETE CASCADE,
    INDEX idx_card_id (card_id),
    INDEX idx_moved_at (moved_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de solicitudes de reasignación pendientes
CREATE TABLE IF NOT EXISTS reassignment_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    card_id INT NOT NULL,
    from_user_id INT NOT NULL,
    to_user_id INT NOT NULL,
    status ENUM('pending', 'confirmed', 'rejected') DEFAULT 'pending',
    confirmation_code VARCHAR(6) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP NULL,
    FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE,
    FOREIGN KEY (from_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (to_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_card_id (card_id),
    INDEX idx_to_user_id (to_user_id),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de acciones (historial de cambios)
CREATE TABLE IF NOT EXISTS actions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    action_type ENUM('create', 'update', 'delete', 'move', 'reassign', 'task_add', 'task_complete', 'task_delete') NOT NULL,
    card_id INT,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_card_id (card_id),
    INDEX idx_user_id (user_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insertar tableros por defecto
INSERT INTO boards (title, position) VALUES
('Por Hacer', 1),
('En Progreso', 2),
('Completado', 3);

-- Insertar usuarios de ejemplo con códigos de confirmación
-- Nota: Las contraseñas deben ser hasheadas con bcrypt
INSERT INTO users (username, email, password, confirmation_code) VALUES
('admin', 'info@rockstar.broker', '$2b$10$4xs6rGYkz1IT4YHl6fnvdeJXjNHVpFpPMoQ8Uv4gnh0sovVhTYB0i', '1234'),
('developer', 'revangelionx@gmail.com', '$2b$10$z3yoT80cr5Tyb29ORjSn9e259sO.KHwdLpl0O23glOF/pKxpWXziu', '1989');

-- Insertar algunas tarjetas de ejemplo con timestamps
INSERT INTO cards (title, description, board_id, created_by_user_id, assigned_to_user_id, first_board_entry_time) VALUES
('Configurar Servidor', 'Preparar el servidor de producción con todas las configuraciones necesarias', 1, 1, 1, NOW() - INTERVAL 5 DAY),
('Diseño de UI/UX', 'Crear mockups y prototipos de la interfaz principal', 1, 1, 2, NOW() - INTERVAL 4 DAY),
('Sistema de Autenticación', 'Implementar JWT y sesiones seguras', 2, 2, 2, NOW() - INTERVAL 10 DAY),
('Code Review', 'Revisar pull requests y hacer merge al main', 3, 1, 1, NOW() - INTERVAL 15 DAY);

-- Actualizar last_board_entry_time para tarjetas completadas
UPDATE cards SET last_board_entry_time = NOW() - INTERVAL 1 DAY WHERE id = 4;

-- Insertar historial de movimientos
INSERT INTO card_board_history (card_id, from_board_id, to_board_id, moved_at) VALUES
(3, 1, 2, NOW() - INTERVAL 8 DAY),
(4, 1, 2, NOW() - INTERVAL 12 DAY),
(4, 2, 3, NOW() - INTERVAL 1 DAY);

-- Insertar tareas de ejemplo para las tarjetas
INSERT INTO card_tasks (card_id, task_text, is_completed, position) VALUES
-- Tareas para "Configurar Servidor"
(1, 'Instalar Node.js y PM2', TRUE, 1),
(1, 'Configurar Nginx como reverse proxy', TRUE, 2),
(1, 'Configurar certificados SSL', FALSE, 3),
(1, 'Configurar variables de entorno', FALSE, 4),

-- Tareas para "Diseño de UI/UX"
(2, 'Investigar tendencias de diseño actuales', TRUE, 1),
(2, 'Crear wireframes en Figma', FALSE, 2),
(2, 'Definir paleta de colores', FALSE, 3),

-- Tareas para "Sistema de Autenticación"
(3, 'Instalar dependencias JWT', TRUE, 1),
(3, 'Crear middleware de autenticación', TRUE, 2),
(3, 'Implementar refresh tokens', FALSE, 3),

-- Tareas para "Code Review"
(4, 'Revisar PR #123', TRUE, 1),
(4, 'Hacer merge a develop', TRUE, 2),
(4, 'Actualizar documentación', TRUE, 3);

-- Insertar acciones de ejemplo
INSERT INTO actions (action_type, card_id, user_id) VALUES
('create', 1, 1),
('create', 2, 1),
('create', 3, 2),
('move', 3, 2),
('create', 4, 1);

-- Vista para obtener información completa de tarjetas
CREATE VIEW v_cards_full AS
SELECT 
    c.id,
    c.title,
    c.description,
    c.board_id,
    b.title as board_title,
    c.created_at,
    c.updated_at,
    c.first_board_entry_time,
    c.last_board_entry_time,
    c.is_reassignment_locked,
    u1.username as created_by,
    u1.email as created_by_email,
    u2.username as assigned_to,
    u2.email as assigned_to_email,
    (SELECT COUNT(*) FROM card_tasks WHERE card_id = c.id) as total_tasks,
    (SELECT COUNT(*) FROM card_tasks WHERE card_id = c.id AND is_completed = TRUE) as completed_tasks,
    CASE 
        WHEN c.first_board_entry_time IS NOT NULL AND c.last_board_entry_time IS NOT NULL 
        THEN TIMESTAMPDIFF(HOUR, c.first_board_entry_time, c.last_board_entry_time)
        ELSE NULL
    END as completion_time_hours
FROM cards c
INNER JOIN boards b ON c.board_id = b.id
INNER JOIN users u1 ON c.created_by_user_id = u1.id
INNER JOIN users u2 ON c.assigned_to_user_id = u2.id;

-- Vista para métricas de usuarios
CREATE VIEW v_user_metrics AS
SELECT 
    u.id as user_id,
    u.username,
    COUNT(DISTINCT CASE WHEN c.board_id = 1 THEN c.id END) as tasks_todo,
    COUNT(DISTINCT CASE WHEN c.board_id = 2 THEN c.id END) as tasks_in_progress,
    COUNT(DISTINCT CASE WHEN c.board_id = 3 THEN c.id END) as tasks_completed,
    COUNT(DISTINCT CASE WHEN c.board_id = 3 AND MONTH(c.last_board_entry_time) = MONTH(CURRENT_DATE) 
        AND YEAR(c.last_board_entry_time) = YEAR(CURRENT_DATE) THEN c.id END) as tasks_completed_this_month,
    AVG(CASE 
        WHEN c.first_board_entry_time IS NOT NULL AND c.last_board_entry_time IS NOT NULL 
        THEN TIMESTAMPDIFF(HOUR, c.first_board_entry_time, c.last_board_entry_time)
        ELSE NULL
    END) as avg_completion_time_hours
FROM users u
LEFT JOIN cards c ON u.id = c.assigned_to_user_id
GROUP BY u.id, u.username;

-- Vista para el historial de acciones
CREATE VIEW v_actions_history AS
SELECT 
    a.id,
    a.action_type,
    a.created_at,
    u.username,
    u.email,
    c.title as card_title,
    b.title as board_title
FROM actions a
INNER JOIN users u ON a.user_id = u.id
LEFT JOIN cards c ON a.card_id = c.id
LEFT JOIN boards b ON c.board_id = b.id
ORDER BY a.created_at DESC;

-- Trigger para actualizar first_board_entry_time cuando se crea una tarjeta
DELIMITER //
CREATE TRIGGER before_card_insert
BEFORE INSERT ON cards
FOR EACH ROW
BEGIN
    IF NEW.first_board_entry_time IS NULL THEN
        SET NEW.first_board_entry_time = NOW();
    END IF;
END //
DELIMITER ;

-- Trigger para registrar movimientos de tablero y actualizar timestamps
DELIMITER //
CREATE TRIGGER after_card_board_update
AFTER UPDATE ON cards
FOR EACH ROW
BEGIN
    IF OLD.board_id != NEW.board_id THEN
        INSERT INTO card_board_history (card_id, from_board_id, to_board_id)
        VALUES (NEW.id, OLD.board_id, NEW.board_id);
        
        -- Si llega al último tablero (Completado = 3), actualizar last_board_entry_time
        IF NEW.board_id = 3 THEN
            UPDATE cards SET last_board_entry_time = NOW() WHERE id = NEW.id;
        END IF;
    END IF;
END //
DELIMITER ;

-- Procedimiento para obtener métricas de un usuario
DELIMITER //
CREATE PROCEDURE get_user_metrics(IN p_user_id INT)
BEGIN
    SELECT * FROM v_user_metrics WHERE user_id = p_user_id;
END //
DELIMITER ;

-- Procedimiento para obtener métricas generales
DELIMITER //
CREATE PROCEDURE get_all_metrics()
BEGIN
    SELECT * FROM v_user_metrics ORDER BY username;
END //
DELIMITER ;

-- Consultas útiles para métricas

-- Tiempo promedio de completación por usuario:
-- SELECT username, 
--        ROUND(avg_completion_time_hours, 2) as avg_hours,
--        ROUND(avg_completion_time_hours / 24, 2) as avg_days
-- FROM v_user_metrics
-- WHERE avg_completion_time_hours IS NOT NULL;

-- Tareas completadas este mes por usuario:
-- SELECT username, tasks_completed_this_month
-- FROM v_user_metrics
-- ORDER BY tasks_completed_this_month DESC;

-- Distribución de tareas por estado y usuario:
-- SELECT username, tasks_todo, tasks_in_progress, tasks_completed
-- FROM v_user_metrics
-- ORDER BY username;