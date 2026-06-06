import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import authRoutes from './controllers/auth.js';
import habitRoutes from './controllers/habits.js';
import challengeRoutes from './controllers/challenges.js';
import notificationRoutes from './controllers/notifications.js';
import { Logger } from './utils/logger.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Log incoming requests
app.use((req, res, next) => {
  Logger.info(`${req.method} ${req.originalUrl}`);
  next();
});

// Mounting API routes
app.use('/api/auth', authRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/notifications', notificationRoutes);

// Root route
app.get('/', (req, res) => {
  res.status(200).json({ message: 'HydroTrack API is running' });
});

// 404 Route handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  Logger.error('Unhandled internal server error', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// MongoDB Connection
const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hydrotrack';

mongoose.connect(mongoURI)
  .then(() => {
    Logger.info('Connected to MongoDB database successfully.');
    if (process.env.NODE_ENV !== 'test') {
      app.listen(PORT, () => {
        Logger.info(`Server is running on port ${PORT}`);
      });
    }
  })
  .catch((err) => {
    Logger.error('MongoDB database connection failed. Running server in offline-mode support/fallback mode...', err);
    if (process.env.NODE_ENV !== 'test') {
      app.listen(PORT, () => {
        Logger.warn(`Server running on port ${PORT} (WITHOUT ACTIVE DATABASE)`);
      });
    }
  });

export default app;
