const express = require('express');
const { db, initializeDatabase } = require('./database'); // Import the database connection and initialization function

const app = express();
const port = 3000;

// Middleware to parse JSON bodies
app.use(express.json());

// Initialize the database
initializeDatabase();

// Endpoint to get all customers
app.get('/customers', async (req, res) => {
  try {
    const result = await db.sql`SELECT * FROM customers;`;
    res.json({ customers: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint to add a new customer
app.post('/customers', async (req, res) => {
  const { name, phone } = req.body;
  try {
    const result = await db.sql`INSERT INTO customers (name, phone) VALUES (${name}, ${phone});`;
    res.json({ id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start the server
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
