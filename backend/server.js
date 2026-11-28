const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
// Port 5000 on macOS is occupied by ControlCenter (AirPlay Receiver); use 5001 by default.
const PORT = Number(process.env.PORT) === 5000 || !process.env.PORT ? 5001 : Number(process.env.PORT);

app.use(cors());
app.use(express.json());

let connectionPromise = null;

function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose.connection);
  }
  if (!connectionPromise) {
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/math_master';
    connectionPromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000 })
      .then((conn) => {
        console.log('Connected to MongoDB');
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        console.error('MongoDB connection error:', err.message);
        throw err;
      });
  }
  return connectionPromise;
}

// Connect eagerly on startup and ensure connection before handling API requests (Vercel serverless safe)
connectDB().catch(() => {});

app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(503).json({
      success: false,
      error: 'Database belum terhubung: ' + err.message,
    });
  }
});

const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Backend API running on http://127.0.0.1:${PORT}`);
  });
}

module.exports = app;
