const express = require('express');
const connectDB = require('./config/db');
require('./config/redis'); // Ensure Redis connects

const app = express();

// Connect Database
connectDB();

// Init Middleware
app.use(express.json({ extended: false }));

// Global IP Rate Limiter (200 req/min)
const rateLimiter = require('./middlewares/rateLimiter.middleware');
app.use(rateLimiter({ type: 'ip', limit: 200 }));

// Define Routes
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api', require('./routes/api.routes'));
app.get('/', (req, res) => res.send('API Running'));

module.exports = app;
