import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || '';
const MONGODB_CONNECT_TIMEOUT_MS = Number(process.env.MONGODB_CONNECT_TIMEOUT_MS || 5000);

let databaseAvailable = false;

export function isDatabaseAvailable() {
  return databaseAvailable;
}

export const connectDB = async (): Promise<void> => {
  if (!MONGODB_URI) {
    databaseAvailable = false;
    console.warn('MongoDB URI is not configured. Starting in local fallback mode.');

    if (process.env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI is required in production.');
    }

    return;
  }

  try {
    const connectionPromise = mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: MONGODB_CONNECT_TIMEOUT_MS,
      connectTimeoutMS: MONGODB_CONNECT_TIMEOUT_MS,
      socketTimeoutMS: MONGODB_CONNECT_TIMEOUT_MS,
    });

    connectionPromise.catch(() => undefined);

    const conn = await Promise.race([
      connectionPromise,
      new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`MongoDB connection timed out after ${MONGODB_CONNECT_TIMEOUT_MS}ms.`));
        }, MONGODB_CONNECT_TIMEOUT_MS);
      }),
    ]);

    databaseAvailable = true;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    databaseAvailable = false;
    await mongoose.disconnect().catch(() => undefined);
    console.error('MongoDB connection error:', error);

    if (process.env.NODE_ENV === 'production') {
      throw error;
    }

    console.warn('Starting in local fallback mode because MongoDB is unavailable.');
  }
};

mongoose.connection.on('connected', () => {
  databaseAvailable = true;
});

mongoose.connection.on('disconnected', () => {
  databaseAvailable = false;
  console.warn('MongoDB disconnected. Using the local fallback store until it reconnects.');
});

mongoose.connection.on('error', (err) => {
  databaseAvailable = false;
  console.error('MongoDB error:', err);
});

export default connectDB;
