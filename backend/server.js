const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });
const express = require('express');
const mongoose = require('mongoose');

const app = express();
// Port 5000 on macOS is occupied by ControlCenter (AirPlay Receiver); use 5001 by default.
const PORT = Number(process.env.PORT) === 5000 || !process.env.PORT ? 5001 : Number(process.env.PORT);

app.use(express.json({ limit: '512kb' }));
if (process.env.VERCEL) app.set('trust proxy', 1);

let connectionPromise = null;

function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose.connection);
  }
  if (!connectionPromise) {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri && process.env.VERCEL) {
      console.error('MONGODB_URI is missing from the Vercel environment');
      return Promise.reject(new Error('Missing database configuration'));
    }
    connectionPromise = mongoose
      .connect(uri || 'mongodb://127.0.0.1:27017/math_master', { serverSelectionTimeoutMS: 8000 })
      .then((conn) => {
        console.log('Connected to MongoDB');
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        console.error('MongoDB connection error:', err.name);
        throw err;
      });
  }
  return connectionPromise;
}

app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({
      success: false,
      error: 'Database belum terhubung.',
    });
  }
});

const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

if (require.main === module && process.env.NODE_ENV !== 'production') {
  connectDB().catch(() => {});
  const server = app.listen(PORT, '127.0.0.1');
  server.once('listening', () => {
    const { port } = server.address();
    console.log(`Backend API running on http://127.0.0.1:${port}`);
    process.send?.({ port });
  });
  server.once('error', (error) => {
    console.error('Backend API gagal dijalankan:', error.code);
    process.exit(1);
  });
}


app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
  res.status(status).json({ error: 'Permintaan tidak dapat diproses.' });
});

module.exports = app;
