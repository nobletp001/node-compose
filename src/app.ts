import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import slowDown from "express-slow-down";
import hpp from "hpp";
import mongoSanitize from "express-mongo-sanitize";
import "dotenv/config";

import swaggerUi from "swagger-ui-express";
import SwaggerParser from "@apidevtools/swagger-parser";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.routes.js";
import postRoutes from "./routes/post.routes.js";
import commentRoutes from "./routes/comment.routes.js";
import { success } from "./utils/response.js";

const app = express();

/* ---------------------------------------------------------
   Path helpers (for ESM)
--------------------------------------------------------- */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Find the first existing path from candidates */
function resolveExistingPath(candidates: string[]): string | null {
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

/* ---------------------------------------------------------
   Trust proxy & security middleware
--------------------------------------------------------- */
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  helmet.hsts({
    maxAge: 15552000, // 180 days
    includeSubDomains: true,
    preload: true,
  })
);

app.use(hpp());
app.use(mongoSanitize());

/* ---------------------------------------------------------
   Body, CORS, logging
--------------------------------------------------------- */
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cors({ credentials: false }));
app.use(morgan("dev"));

/* ---------------------------------------------------------
   Rate limiting & slowdown
--------------------------------------------------------- */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

const authSlowdown = slowDown({
  windowMs: 10 * 60 * 1000,
  delayAfter: 10,
  delayMs: () => 500,
  maxDelayMs: 5000,
});

app.use("/api", apiLimiter);
app.use("/api/auth", authSlowdown, authLimiter);

/* ---------------------------------------------------------
   Swagger (YAML) setup with $ref resolution
--------------------------------------------------------- */
export async function setupSwagger(app: express.Express) {
  // Resolve path candidates
  const candidates = [
    path.resolve(__dirname, "docs/openapi.yaml"),
    path.resolve(__dirname, "../docs/openapi.yaml"),
  ];

  const swaggerYamlPath = resolveExistingPath(candidates);

  if (!swaggerYamlPath) {
    console.error("❌ OpenAPI file not found. Tried:");
    candidates.forEach(p => console.error(`   - ${p}`));
    console.error("\n📝 Please create the file at: src/docs/openapi.yaml");
    return;
  }

  try {
    console.log(`📄 Loading OpenAPI spec from: ${swaggerYamlPath}`);
    
    // Load and dereference YAML (resolves all $ref)
    const swaggerDocument = await SwaggerParser.dereference(swaggerYamlPath);
    console.log("✅ OpenAPI spec loaded and validated successfully");

    // Allow Swagger UI inline scripts only on /docs
    app.use(
      "/docs",
      helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
      }),
      swaggerUi.serve,
      swaggerUi.setup(swaggerDocument, {
        customSiteTitle: "API Documentation",
        customCss: '.swagger-ui .topbar { display: none }',
        swaggerOptions: {
          persistAuthorization: true,
        }
      })
    );
    
    app.get("/docs.json", (_req, res) => res.json(swaggerDocument));
    
  } catch (error) {
    console.error("❌ Failed to load OpenAPI spec:");
    console.error(error);
  }
}

/* ---------------------------------------------------------
   Routes
--------------------------------------------------------- */
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/comments", commentRoutes);

/* ---------------------------------------------------------
   Health
--------------------------------------------------------- */
app.get("/", (_req, res) =>
  success(res, "API is running 🚀", {
    version: "1.0.0",
    author: "Temitope Joshua",
    state: "Osun",
  })
);

// ⚠️ IMPORTANT: Don't add the 404 handler here!
// It will be added in server.ts AFTER setupSwagger is called

export default app;