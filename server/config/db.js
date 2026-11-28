import mongoose from 'mongoose';

/**
 * Sanitizes a MongoDB connection URI to mask credentials for safe logging.
 * Example: mongodb+srv://user:pass@cluster0.net/db -> cluster0.net/db
 */
export const getSanitizedHost = (uri) => {
  if (!uri) return 'unknown';
  try {
    const authority = uri.split('://')[1]?.split(/[/?#]/)[0] ?? '';
    const atIndex = authority.lastIndexOf('@');
    if (atIndex === -1) return 'masked-host';
    return authority.slice(atIndex + 1).match(/^[0-9A-Za-z.:[\],-]+$/)?.[0] ?? 'masked-host';
  } catch {
    return 'masked-host';
  }
};

/**
 * Returns current Mongoose connection status.
 * readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
 */
export const isDBConnected = () => {
  return mongoose.connection.readyState === 1;
};

/**
 * Returns a human-readable string for the connection state.
 */
export const getDBStatusString = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};

/**
 * Connects to MongoDB Atlas using Mongoose.
 * Validates environment variable and connection readiness without leaking credentials.
 */
export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || !uri.trim()) {
    const errorMsg = 'MongoDB connection failed: MONGODB_URI environment variable is not defined.';
    console.error(`[MongoDB] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  if (uri.includes('<db_password>')) {
    const errorMsg = "MongoDB connection failed: MONGODB_URI contains placeholder '<db_password>'. Please update your .env with the valid database password.";
    console.error(`[MongoDB] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  const sanitizedHost = getSanitizedHost(uri);

  try {
    const targetDb = process.env.MONGODB_DB_NAME || 'eventflow';
    const connection = await mongoose.connect(uri, {
      dbName: targetDb,
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds instead of hanging
    });

    console.log(`[MongoDB] Successfully connected to database: ${connection.connection.name || targetDb} on host [${sanitizedHost}]`);
    return connection;
  } catch (error) {
    throw new Error('MongoDB connection failed. Verify the configured URI, database access and network allowlist.', { cause: error });
  }
};

/**
 * Gracefully disconnects from MongoDB (useful during shutdown or testing).
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[MongoDB] Disconnected from database.');
  }
};

export default connectDB;
