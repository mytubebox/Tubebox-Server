import "./core/utils/bigint-polyfill.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";
import { errorHandler } from "./core/middleware/error.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/user/user.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import videoRoutes from "./modules/video/video.routes.js";
import deepLinkRoutes from "./modules/deeplink/deeplink.routes.js";
import analyticsRoutes from "./modules/analytics/analytics.routes.js";
import { sendSuccess } from "./core/utils/response.js";

import path from "path";
import { env } from "./config/env.js";

const app = express();


const allowedOrigins = [
  env.FRONTEND_URL,
];

app.use(
  cors({
    origin:allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginOpenerPolicy: { policy: "same-origin" },
    crossOriginEmbedderPolicy: false,

    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "connect-src": ["'self'", ...allowedOrigins],
        "img-src": ["'self'", "data:", "blob:"],
        "script-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "font-src": ["'self'"],
      },
    },
  })
);

app.use(express.json());

// Static files
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

if (process.env.NODE_ENV !== "production") {
  // Swagger UI Docs
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Swagger Json Docs
  app.get("/api-docs.json", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.send(swaggerSpec);
  });
}

// Routes
app.get("/health", (req, res) => {
  return sendSuccess(res, {
    status: "OK",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/v1/deeplinks", deepLinkRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/videos", videoRoutes);
app.use("/api/v1/analytics", analyticsRoutes);

// Error handling
app.use(errorHandler);

export default app;
