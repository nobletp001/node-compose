import "dotenv/config";
import mongoose from "mongoose";
import app, { setupSwagger } from "./app.js";

const PORT = Number(process.env.PORT) || 4000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/post_api_ts";

(async () => {
  try {
    // Connect to MongoDB
    mongoose.set("strictQuery", true);
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB connected");
    
    // Setup Swagger documentation (must be before 404 handler)
    await setupSwagger(app);
    
    // 404 handler - MUST be after all routes and swagger
    app.use((_req, res) =>
      res.status(404).json({ status: "error", message: "Route not found" })
    );
    
    // Start server - bind to all interfaces for Docker
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`\n🚀 Server running on http://0.0.0.0:${PORT}`);
      console.log(`📚 API docs available at http://localhost:${PORT}/docs`);
      console.log(`📄 OpenAPI JSON at http://localhost:${PORT}/docs.json`);
      console.log(`🏥 Health check at http://localhost:${PORT}/\n`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
})();