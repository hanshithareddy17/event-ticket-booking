require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// Global error handler
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  if (status === 500) {
    console.error('Unhandled 500 error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
  res.status(status).json({ error: err.message });
});
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  if (status === 500) {
    console.error('Unhandled 500 error:', err);
  }
  res.status(status).json({ error: err.message || 'Internal server error' });
});

module.exports = app;