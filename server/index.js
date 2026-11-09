import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import healthRouter from './routes/health.js';

// Load environment variables from .env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/health', healthRouter);

// Root informational endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'EventFlow API',
    status: 'online',
    version: '1.0.0',
  });
});

/**
 * Initializes database connection first, then starts Express server.
 * Ensures the server does not accept requests if the database fails to connect.
 */
const startServer = async () => {
  try {
    console.log('[Server] Connecting to MongoDB Atlas...');
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`[Server] EventFlow backend server running on http://localhost:${PORT}`);
    });

    return server;
  } catch (error) {
    console.error(`[Server] Server startup aborted: ${error.message}`);
    process.exit(1);
  }
};

// Start the server
startServer();

export default app;

