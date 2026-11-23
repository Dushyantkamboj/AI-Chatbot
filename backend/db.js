const mongoose = require('mongoose');

let isConnected = false;

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mern_ai_chatbot';
  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2500,
    });
    isConnected = true;
    console.log(`✅ MongoDB Connected successfully to: ${mongoUri}`);
  } catch (err) {
    isConnected = false;
    console.log(`⚠️ MongoDB connection unavailable (${err.message}).`);
    console.log(`ℹ️ App is running in in-memory mode. To persist permanently, start MongoDB or update MONGO_URI in backend/.env`);
  }
};

module.exports = {
  connectDB,
  isDBConnected: () => isConnected,
};
