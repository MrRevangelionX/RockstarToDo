// server.js
require('dotenv').config();
const express = require('express');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Configuración de sesiones
app.use(session({
  secret: 'rockstar-secret-key-202',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));

// Configurar EJS como motor de plantillas
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Configuración de MySQL
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// Conexión a la base de datos
db.connect((err) => {
  if (err) {
    console.error('Error conectando a la base de datos:', err);
    return;
  }
  console.log('Conectado a la base de datos RockstarTD');
});

// Middleware para verificar autenticación
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect('/login');
  }
  next();
};

// ============ RUTAS DE VISTAS ============

// Página de login
app.get('/login', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/');
  }
  res.render('login', { error: null });
});

// Página de registro
app.get('/register', (req, res) => {
  if (req.session.userId) {
    return res.redirect('/');
  }
  res.render('register', { error: null });
});

// Dashboard principal
app.get('/', requireAuth, (req, res) => {
  const query = `
    SELECT 
      c.id,
      c.title,
      c.description,
      c.board_id,
      c.created_at,
      c.is_reassignment_locked,
      u1.username as created_by,
      u1.id as created_by_id,
      u2.username as assigned_to,
      u2.id as assigned_to_id
    FROM cards c
    LEFT JOIN users u1 ON c.created_by_user_id = u1.id
    LEFT JOIN users u2 ON c.assigned_to_user_id = u2.id
    ORDER BY c.created_at DESC
  `;

  db.query(query, (err, cards) => {
    if (err) {
      console.error('Error obteniendo tarjetas:', err);
      return res.status(500).send('Error del servidor');
    }

    const tasksQuery = 'SELECT * FROM card_tasks ORDER BY position';
    db.query(tasksQuery, (err, tasks) => {
      if (err) {
        console.error('Error obteniendo tareas:', err);
        return res.status(500).send('Error del servidor');
      }

      db.query('SELECT id, username FROM users', (err, users) => {
        if (err) {
          console.error('Error obteniendo usuarios:', err);
          return res.status(500).send('Error del servidor');
        }

        db.query('SELECT * FROM boards ORDER BY position', (err, boards) => {
          if (err) {
            console.error('Error obteniendo tableros:', err);
            return res.status(500).send('Error del servidor');
          }

          // Obtener solicitudes de reasignación pendientes
          const pendingQuery = `
            SELECT rr.*, u.username as from_username 
            FROM reassignment_requests rr
            JOIN users u ON rr.from_user_id = u.id
            WHERE rr.to_user_id = ? AND rr.status = 'pending'
          `;

          db.query(pendingQuery, [req.session.userId], (err, pendingRequests) => {
            if (err) {
              console.error('Error obteniendo solicitudes:', err);
              return res.status(500).send('Error del servidor');
            }

            res.render('dashboard', {
              user: req.session.user,
              cards: cards,
              tasks: tasks,
              users: users,
              boards: boards,
              pendingRequests: pendingRequests || []
            });
          });
        });
      });
    });
  });
});

// Dashboard de métricas
app.get('/metrics', requireAuth, (req, res) => {
  const metricsQuery = 'SELECT * FROM v_user_metrics ORDER BY username';

  db.query(metricsQuery, (err, metrics) => {
    if (err) {
      console.error('Error obteniendo métricas:', err);
      return res.status(500).send('Error del servidor');
    }

    res.render('metrics', {
      user: req.session.user,
      metrics: metrics
    });
  });
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

// ============ RUTAS DE AUTENTICACIÓN ============

// Registro de usuario
app.post('/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  // Generar código de confirmación de 6 dígitos
  const confirmationCode = Math.floor(100000 + Math.random() * 900000).toString();

  try {
    db.query('SELECT * FROM users WHERE username = ?', [username], async (err, results) => {
      if (err) {
        console.error('Error:', err);
        return res.render('register', { error: 'Error del servidor' });
      }

      if (results.length > 0) {
        return res.render('register', { error: 'El usuario ya existe' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      db.query(
        'INSERT INTO users (username, email, password, confirmation_code) VALUES (?, ?, ?, ?)',
        [username, email, hashedPassword, confirmationCode],
        (err, result) => {
          if (err) {
            console.error('Error:', err);
            return res.render('register', { error: 'Error al crear usuario' });
          }

          req.session.userId = result.insertId;
          req.session.user = { id: result.insertId, username, email, confirmationCode };
          res.redirect('/');
        }
      );
    });
  } catch (error) {
    console.error('Error:', error);
    res.render('register', { error: 'Error del servidor' });
  }
});

// Login
app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;

  db.query('SELECT * FROM users WHERE username = ?', [username], async (err, results) => {
    if (err) {
      console.error('Error:', err);
      return res.render('login', { error: 'Error del servidor' });
    }

    if (results.length === 0) {
      return res.render('login', { error: 'Credenciales incorrectas' });
    }

    const user = results[0];
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.render('login', { error: 'Credenciales incorrectas' });
    }

    req.session.userId = user.id;
    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      confirmationCode: user.confirmation_code
    };

    res.redirect('/');
  });
});

// ============ API ENDPOINTS - TARJETAS ============

// Crear nueva tarjeta
app.post('/api/cards', requireAuth, (req, res) => {
  const { title, description, boardId, assignedToUserId } = req.body;
  const createdByUserId = req.session.userId;

  db.query(
    'INSERT INTO cards (title, description, board_id, created_by_user_id, assigned_to_user_id) VALUES (?, ?, ?, ?, ?)',
    [title, description || '', boardId, createdByUserId, assignedToUserId || createdByUserId],
    (err, result) => {
      if (err) {
        console.error('Error:', err);
        return res.status(500).json({ error: err.message });
      }

      db.query(
        'INSERT INTO actions (action_type, card_id, user_id) VALUES (?, ?, ?)',
        ['create', result.insertId, createdByUserId],
        (err) => {
          if (err) console.error('Error registrando acción:', err);
        }
      );

      res.json({ success: true, cardId: result.insertId });
    }
  );
});

// Actualizar tarjeta
app.put('/api/cards/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const { title, description, boardId } = req.body;
  const userId = req.session.userId;

  let query = 'UPDATE cards SET ';
  const params = [];

  if (title !== undefined) {
    query += 'title = ?, ';
    params.push(title);
  }
  if (description !== undefined) {
    query += 'description = ?, ';
    params.push(description);
  }
  if (boardId !== undefined) {
    query += 'board_id = ?, ';
    params.push(boardId);
  }

  query = query.slice(0, -2);
  query += ' WHERE id = ?';
  params.push(id);

  db.query(query, params, (err) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: err.message });
    }

    const actionType = boardId !== undefined ? 'move' : 'update';
    db.query(
      'INSERT INTO actions (action_type, card_id, user_id) VALUES (?, ?, ?)',
      [actionType, id, userId],
      (err) => {
        if (err) console.error('Error registrando acción:', err);
      }
    );

    res.json({ success: true });
  });
});

// Eliminar tarjeta
app.delete('/api/cards/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const userId = req.session.userId;

  db.query('DELETE FROM cards WHERE id = ?', [id], (err) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: err.message });
    }

    db.query(
      'INSERT INTO actions (action_type, card_id, user_id) VALUES (?, ?, ?)',
      ['delete', id, userId],
      (err) => {
        if (err) console.error('Error registrando acción:', err);
      }
    );

    res.json({ success: true });
  });
});

// ============ API ENDPOINTS - REASIGNACIÓN ============

// Solicitar reasignación de tarjeta
app.post('/api/cards/:id/request-reassign', requireAuth, (req, res) => {
  const { id } = req.params;
  const { toUserId } = req.body;
  const fromUserId = req.session.userId;

  // Verificar si la tarjeta ya está bloqueada
  db.query('SELECT is_reassignment_locked FROM cards WHERE id = ?', [id], (err, results) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ error: 'Tarjeta no encontrada' });
    }

    if (results[0].is_reassignment_locked) {
      return res.status(400).json({ error: 'Esta tarjeta ya no puede ser reasignada' });
    }

    // Crear solicitud de reasignación
    db.query(
      'INSERT INTO reassignment_requests (card_id, from_user_id, to_user_id, confirmation_code) VALUES (?, ?, ?, ?)',
      [id, fromUserId, toUserId, '000000'], // El código se validará del usuario
      (err, result) => {
        if (err) {
          console.error('Error:', err);
          return res.status(500).json({ error: err.message });
        }

        res.json({
          success: true,
          message: 'Solicitud de reasignación enviada. El usuario debe confirmar con su código.',
          requestId: result.insertId
        });
      }
    );
  });
});

// Confirmar reasignación con código
app.post('/api/reassignment/:requestId/confirm', requireAuth, (req, res) => {
  const { requestId } = req.params;
  const { confirmationCode } = req.body;
  const userId = req.session.userId;

  // Verificar que la solicitud existe y está pendiente
  db.query(
    'SELECT * FROM reassignment_requests WHERE id = ? AND to_user_id = ? AND status = "pending"',
    [requestId, userId],
    (err, requests) => {
      if (err) {
        console.error('Error:', err);
        return res.status(500).json({ error: err.message });
      }

      if (requests.length === 0) {
        return res.status(404).json({ error: 'Solicitud no encontrada' });
      }

      const request = requests[0];

      // Verificar código de confirmación del usuario
      db.query('SELECT confirmation_code FROM users WHERE id = ?', [userId], (err, users) => {
        if (err) {
          console.error('Error:', err);
          return res.status(500).json({ error: err.message });
        }

        if (users[0].confirmation_code !== confirmationCode) {
          return res.status(400).json({ error: 'Código de confirmación incorrecto' });
        }

        // Actualizar la tarjeta y bloquear reasignaciones
        db.query(
          'UPDATE cards SET assigned_to_user_id = ?, is_reassignment_locked = TRUE WHERE id = ?',
          [userId, request.card_id],
          (err) => {
            if (err) {
              console.error('Error:', err);
              return res.status(500).json({ error: err.message });
            }

            // Marcar solicitud como confirmada
            db.query(
              'UPDATE reassignment_requests SET status = "confirmed", confirmed_at = NOW() WHERE id = ?',
              [requestId],
              (err) => {
                if (err) console.error('Error actualizando solicitud:', err);
              }
            );

            // Registrar acción
            db.query(
              'INSERT INTO actions (action_type, card_id, user_id) VALUES (?, ?, ?)',
              ['reassign', request.card_id, userId]
            );

            res.json({ success: true, message: 'Tarjeta reasignada exitosamente' });
          }
        );
      });
    }
  );
});

// Rechazar reasignación
app.post('/api/reassignment/:requestId/reject', requireAuth, (req, res) => {
  const { requestId } = req.params;
  const userId = req.session.userId;

  db.query(
    'UPDATE reassignment_requests SET status = "rejected" WHERE id = ? AND to_user_id = ? AND status = "pending"',
    [requestId, userId],
    (err, result) => {
      if (err) {
        console.error('Error:', err);
        return res.status(500).json({ error: err.message });
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'Solicitud no encontrada' });
      }

      res.json({ success: true, message: 'Solicitud rechazada' });
    }
  );
});

// ============ API ENDPOINTS - TAREAS ============

// Agregar tarea a una tarjeta
app.post('/api/cards/:cardId/tasks', requireAuth, (req, res) => {
  const { cardId } = req.params;
  const { taskText } = req.body;
  const userId = req.session.userId;

  db.query('SELECT MAX(position) as maxPos FROM card_tasks WHERE card_id = ?', [cardId], (err, result) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: err.message });
    }

    const position = (result[0].maxPos || 0) + 1;

    db.query(
      'INSERT INTO card_tasks (card_id, task_text, position) VALUES (?, ?, ?)',
      [cardId, taskText, position],
      (err, result) => {
        if (err) {
          console.error('Error:', err);
          return res.status(500).json({ error: err.message });
        }

        db.query(
          'INSERT INTO actions (action_type, card_id, user_id) VALUES (?, ?, ?)',
          ['task_add', cardId, userId]
        );

        res.json({ success: true, taskId: result.insertId });
      }
    );
  });
});

// Marcar tarea como completada/incompleta
app.put('/api/tasks/:taskId/toggle', requireAuth, (req, res) => {
  const { taskId } = req.params;
  const userId = req.session.userId;

  db.query('SELECT card_id, is_completed FROM card_tasks WHERE id = ?', [taskId], (err, result) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    const cardId = result[0].card_id;
    const newStatus = !result[0].is_completed;

    db.query('UPDATE card_tasks SET is_completed = ? WHERE id = ?', [newStatus, taskId], (err) => {
      if (err) {
        console.error('Error:', err);
        return res.status(500).json({ error: err.message });
      }

      db.query(
        'INSERT INTO actions (action_type, card_id, user_id) VALUES (?, ?, ?)',
        ['task_complete', cardId, userId]
      );

      res.json({ success: true, isCompleted: newStatus });
    });
  });
});

// Eliminar tarea
app.delete('/api/tasks/:taskId', requireAuth, (req, res) => {
  const { taskId } = req.params;
  const userId = req.session.userId;

  db.query('SELECT card_id FROM card_tasks WHERE id = ?', [taskId], (err, result) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    const cardId = result[0].card_id;

    db.query('DELETE FROM card_tasks WHERE id = ?', [taskId], (err) => {
      if (err) {
        console.error('Error:', err);
        return res.status(500).json({ error: err.message });
      }

      db.query(
        'INSERT INTO actions (action_type, card_id, user_id) VALUES (?, ?, ?)',
        ['task_delete', cardId, userId]
      );

      res.json({ success: true });
    });
  });
});

// ============ API ENDPOINTS - MÉTRICAS ============

// Obtener métricas en formato JSON
app.get('/api/metrics', requireAuth, (req, res) => {
  db.query('SELECT * FROM v_user_metrics ORDER BY username', (err, metrics) => {
    if (err) {
      console.error('Error:', err);
      return res.status(500).json({ error: err.message });
    }

    res.json(metrics);
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});