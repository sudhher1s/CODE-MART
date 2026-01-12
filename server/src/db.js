import mongoose from 'mongoose';

export async function connectDb() {
  const mongoUri =
    process.env.MONGODB_URI || process.env.MONGO_URI || process.env.DATABASE_URL || process.env.MONGODB_URL;
  if (!mongoUri) {
    throw new Error(
      'Missing MongoDB connection string. Set MONGODB_URI (recommended) in server/.env'
    );
  }

  await mongoose.connect(mongoUri, {
    dbName: process.env.MONGODB_DB || 'codemart',
    serverSelectionTimeoutMS: 5000,
  });

  return mongoose.connection;
}
