import express from "express";
import { createServer as createHttpServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

import connectDB, { isDatabaseAvailable } from "./config/db";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { adminLimiter, apiLimiter } from "./middleware/rateLimiter";

import authRoutes from "./routes/auth";
import profileRoutes from "./routes/profile";
import membershipRoutes from "./routes/membership";
import attendanceRoutes from "./routes/attendance";
import workoutRoutes from "./routes/workouts";
import nutritionRoutes from "./routes/nutrition";
import shopRoutes from "./routes/shop";
import progressRoutes from "./routes/progress";
import adminRoutes from "./routes/admin";
import aiRoutes from "./routes/ai";
import communityRoutes from "./routes/community";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultCorsOrigin = "http://localhost:3001";

function getAllowedOrigins() {
  return new Set(
    (process.env.CORS_ORIGIN || defaultCorsOrigin)
      .split(",")
      .map(origin => origin.trim().replace(/\/$/, ""))
      .filter(Boolean)
  );
}

function ensurePortAvailable(port: number) {
  return new Promise<void>((resolve, reject) => {
    const tester = createHttpServer();

    tester.once("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        reject(
          new Error(
            `Port ${port} is already in use. FiTusion backend may already be running. Stop the existing process or change PORT in .env.`
          )
        );
        return;
      }

      reject(error);
    });

    tester.once("listening", () => {
      tester.close(closeError => {
        if (closeError) {
          reject(closeError);
          return;
        }

        resolve();
      });
    });

    tester.listen(port);
  });
}

async function startServer() {
  const port = Number(process.env.PORT || 5000);

  try {
    await ensurePortAvailable(port);
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Failed to bind the API port."
    );
    process.exit(1);
    return;
  }

  await connectDB();

  const app = express();
  const server = createHttpServer(app);
  const allowedOrigins = getAllowedOrigins();
  const trustProxySetting = process.env.TRUST_PROXY?.trim();

  if (trustProxySetting) {
    const numericTrustProxy = Number(trustProxySetting);
    app.set(
      "trust proxy",
      Number.isNaN(numericTrustProxy) ? trustProxySetting : numericTrustProxy
    );
  } else if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${port} is already in use. FiTusion backend may already be running. Stop the existing process or change PORT in .env.`
      );
    } else {
      console.error("Server failed to start:", error);
    }

    process.exit(1);
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true);
          return;
        }

        const originNormalized = origin.replace(/\/$/, "");

        // Allow vercel-hosted frontends and localhost automatically, or
        // any origin explicitly listed in the CORS_ORIGIN env var.
        if (
          originNormalized.includes("vercel.app") ||
          originNormalized.includes("localhost") ||
          allowedOrigins.has(originNormalized)
        ) {
          callback(null, true);
          return;
        }

        callback(new Error("Not allowed by CORS"));
      },
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/me", apiLimiter, profileRoutes);
  app.use("/api/v1/membership", apiLimiter, membershipRoutes);
  app.use("/api/v1/attendance", apiLimiter, attendanceRoutes);
  app.use("/api/v1/workouts", apiLimiter, workoutRoutes);
  app.use("/api/v1/nutrition", apiLimiter, nutritionRoutes);
  app.use("/api/v1/shop", apiLimiter, shopRoutes);
  app.use("/api/v1/progress", apiLimiter, progressRoutes);
  app.use("/api/v1/admin", adminLimiter, adminRoutes);
  app.use("/api/v1/ai", apiLimiter, aiRoutes);
  app.use("/api/v1/community", apiLimiter, communityRoutes);

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      database: isDatabaseAvailable() ? "mongodb" : "local-fallback",
    });
  });

  if (process.env.NODE_ENV !== "production") {
  const staticPath = path.resolve(__dirname, "..", "dist", "public");
  const staticIndexPath = path.join(staticPath, "index.html");

  if (fs.existsSync(staticIndexPath)) {
    app.use(express.static(staticPath));

    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(staticIndexPath);
    });
  }
} else {
  app.get("/", (_req, res) => {
    res.json({
      service: "FiTusion API",
      status: "ok",
      message: "Frontend is hosted separately on Vercel",
      health: "/api/health",
    });
  });
}
  app.use(notFound);
  app.use(errorHandler);

  server.listen(port, () => {
    console.log(`\nFiTusion API Server running on http://localhost:${port}/`);
    console.log(`API Base: http://localhost:${port}/api/v1`);
    console.log(`Health: http://localhost:${port}/api/health`);
    console.log(
      `Data mode: ${isDatabaseAvailable() ? "MongoDB Atlas" : "Local fallback store"}\n`
    );
  });
}

startServer().catch(console.error);
