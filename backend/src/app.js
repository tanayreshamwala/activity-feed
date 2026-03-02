import express from "express";
import helmet from "helmet";
import cors from "cors";
import { errorHandler } from "./shared/error-handler.js";
import { notFoundHandler } from "./shared/not-found.js";
import { requireTenant } from "./middleware/require-tenant.js";
import { activitiesRouter } from "./routes/activities.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors());
  app.use(helmet());
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", (_req, res) => res.json({ ok: true }));

  // Tenant isolation boundary: everything below requires a tenant.
  app.use(requireTenant);

  app.use("/activities", activitiesRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
