import dotenv from "dotenv";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { seedDatabase } from "./data/seed.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`MediSlot backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start MediSlot backend:", err);
    process.exit(1);
  }
}

startServer();
