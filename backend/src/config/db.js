const mongoose = require("mongoose");

// Connect to MongoDB before starting the Express server.
async function connectDB() {
  mongoose.set("bufferCommands", false);
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log("MongoDB connected successfully");
}

module.exports = connectDB;
