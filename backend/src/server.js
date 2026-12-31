require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "127.0.0.1";

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, HOST, () => {
      console.log("Taskaro API running at http://" + HOST + ":" + PORT);
    });
  } catch (error) {
    console.error("Could not start server. Check MONGODB_URI and MongoDB.");
    process.exit(1);
  }
}

startServer();
