require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { connectDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const customerRoutes = require('./routes/customerRoutes');

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'rent-customer-backend' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/customer', customerRoutes);

  app.use((_req, res) => {
    res.status(404).json({ message: 'API route not found' });
  });

  app.use((err, _req, res, _next) => {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid ID format provided' });
    }
    const statusCode = err.statusCode || 500;
    const message = statusCode >= 500 ? 'Internal server error' : err.message;
    if (statusCode >= 500) console.error(err);
    return res.status(statusCode).json({ message });
  });

  return app;
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 5001;
  connectDB()
    .then(() => {
      const app = createApp();
      app.listen(PORT, () => {
        console.log(`Customer Backend running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start Customer Backend:', err);
      process.exit(1);
    });
}

module.exports = { createApp };
