// server.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./db.config');


const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ========== SIMPLE AUTH (DEMO ONLY) ==========
const ADMIN_USER = { username: 'admin', password: '0000' };

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER.username && password === ADMIN_USER.password) {
    return res.json({ success: true, token: 'dummy-token' });
  }
  return res.status(401).json({ success: false, message: 'Invalid credentials' });
});

// ========== DASHBOARD STATS ==========
app.get('/api/stats', async (req, res) => {
  try {
    const [[{ total_customers }]] = await pool.query('SELECT COUNT(*) AS total_customers FROM customers');
    const [[{ total_appointments }]] = await pool.query('SELECT COUNT(*) AS total_appointments FROM appointments');
    const [[{ total_services }]] = await pool.query('SELECT COUNT(*) AS total_services FROM services');
    const [[{ total_employees }]] = await pool.query('SELECT COUNT(*) AS total_employees FROM employees');

    res.json({
      total_customers,
      total_appointments,
      total_services,
      total_employees
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ========== GET SERVICES ==========
app.get('/api/services', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT service_id, service_name, category, duration_min, base_price FROM services WHERE is_active = 1 ORDER BY category, service_name'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch services' });
  }
});

// ========== GET BRANCHES ==========
app.get('/api/branches', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT branch_id, branch_name, city FROM salon_branches ORDER BY branch_name'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch branches' });
  }
});

// ========== GET AVAILABLE EMPLOYEES (SIMPLE: ALL ACTIVE BY BRANCH) ==========
app.get('/api/employees', async (req, res) => {
  const { branch_id } = req.query;
  try {
    let query = `
      SELECT employee_id, full_name 
      FROM employees 
      WHERE status = 'ACTIVE'
    `;
    const params = [];

    if (branch_id) {
      query += ' AND branch_id = ?';
      params.push(branch_id);
    }

    query += ' ORDER BY full_name';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// ========== CREATE CUSTOMER + APPOINTMENT (BOOKING) ==========
app.post('/api/book', async (req, res) => {
  const {
    full_name,
    phone,
    email,
    gender,
    service_id,
    branch_id,
    employee_id,
    date,
    start_time_source
  } = req.body;

  if (!full_name || !phone || !service_id || !branch_id || !date || !start_time_source) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const startDateTime = `${date} ${start_time_source}:00`;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // 1) Insert / find customer
    const [existing] = await conn.query(
      'SELECT customer_id FROM customers WHERE phone = ? LIMIT 1',
      [phone]
    );

    let customerId;
    if (existing.length) {
      customerId = existing[0].customer_id;
    } else {
      const [result] = await conn.query(
        'INSERT INTO customers (full_name, phone, email, gender, dob) VALUES (?, ?, ?, ?, ?)',
        [full_name, phone, email || null, gender || 'Other', '1990-01-01']
      );
      customerId = result.insertId;
    }

    // 2) Get service duration
    const [[service]] = await conn.query(
      'SELECT duration_min, base_price FROM services WHERE service_id = ?',
      [service_id]
    );
    if (!service) {
      throw new Error('Invalid service');
    }

    const duration = service.duration_min || 30;
    const basePrice = service.base_price || 0;

    // 3) Calculate end time
    const [dt] = await conn.query('SELECT ? + INTERVAL ? MINUTE AS end_time', [
      startDateTime,
      duration
    ]);
    const endDateTime = dt[0].end_time;

    // 4) Insert appointment
    const [appointmentRes] = await conn.query(
      `INSERT INTO appointments 
       (customer_id, employee_id, service_id, branch_id, start_time, end_time, status, source)
       VALUES (?, ?, ?, ?, ?, ?, 'BOOKED', 'WEB')`,
      [
        customerId,
        employee_id || null,
        service_id,
        branch_id,
        startDateTime,
        endDateTime
      ]
    );

    const appointmentId = appointmentRes.insertId;

    await conn.commit();

    res.json({
      success: true,
      appointment_id: appointmentId,
      message: 'Appointment booked successfully'
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: 'Failed to book appointment' });
  } finally {
    conn.release();
  }
});

// ========== LATEST APPOINTMENTS FOR DASHBOARD ==========
app.get('/api/appointments/latest', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT a.appointment_id, c.full_name AS customer_name,
              s.service_name, b.branch_name,
              a.start_time, a.status
       FROM appointments a
       JOIN customers c ON a.customer_id = c.customer_id
       JOIN services s ON a.service_id = s.service_id
       JOIN salon_branches b ON a.branch_id = b.branch_id
       ORDER BY a.start_time DESC
       LIMIT 10`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

app.listen(PORT, () => {
  console.log(`Smart Salon server running at http://localhost:${PORT}`);

});
