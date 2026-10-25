require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const eventRoutes = require('./routes/event.routes');
const errorHandler = require('./middleware/error-handler');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.get('/api/health', (req, res) => {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({ success: true, status: 'ok', database });
});
app.use('/api/events', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ success: false, error: 'MongoDB is unavailable. Check MONGODB_URI and make sure the database is running.' });
  }
  next();
});
app.use('/api/events', eventRoutes);
app.use(express.static(path.join(__dirname, '../public')));
app.use('/api', (req, res) => res.status(404).json({ success: false, error: 'API route not found.' }));
app.use(errorHandler);
module.exports = app;
