import http from "http";
import app from "./app.js";
import connectDB from "./config/db.js";
import { initSocket } from "./socket.js";
import { initScheduler } from "./utils/scheduler.js";
import { seedInitialData } from "./utils/seedAdmin.js";

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
initSocket(server);

const startServer = async () => {
  try {
    await connectDB();
    await seedInitialData();
    initScheduler();

    server.listen(PORT, () => {
      console.log("--------------------------------");
      console.log(`🚀 Server Running on http://localhost:${PORT}`);
      console.log(`🔑 Admin Evaluation Credentials: admin@instagram.com / AdminPassword123!`);
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Server failed:", error.message);
    process.exit(1);
  }
};

startServer();
