import mongoose from "mongoose";

const connectDB = async () => {
  const mongoUrl =
    process.env.MONGODB_URI ||
    process.env.MONGO_URL ||
    process.env.MONGO_URI;

  if (!mongoUrl) {
    throw new Error(
      "MongoDB connection string is missing. Set MONGODB_URI, MONGO_URL, or MONGO_URI."
    );
  }

  try {
    await mongoose.connect(mongoUrl);
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB Error:", error.message);
    process.exit(1);
  }
};

export default connectDB;