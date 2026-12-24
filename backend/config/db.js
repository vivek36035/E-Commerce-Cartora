import mongoose from 'mongoose';

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error('MongoDB Error: MONGO_URI is missing in backend/.env');
    process.exit(1);
  }

  if (uri.includes('<db_password>')) {
    console.error(
      'MongoDB Error: Please replace <db_password> in backend/.env with your actual MongoDB Atlas password.'
    );
    return;
  }

  mongoose.connection.on('connected', () => {
    console.log(
      `MongoDB Connected Successfully: ${mongoose.connection.host}/${mongoose.connection.name}`
    );
  });

  mongoose.connection.on('error', (err) => {
    console.error(`MongoDB Runtime Error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB Disconnected.');
  });

  try {
    await mongoose.connect(uri);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    console.error(
      'Check that your password is correct and your IP is allowed in MongoDB Atlas -> Network Access.'
    );
  }
};

export default connectDB;
