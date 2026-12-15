import express from "express";
import helmet from "helmet";
import { env, resolveActiveProvider } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { materialsRouter } from "./modules/materials/materials.routes";
import { generationRouter } from "./modules/generation/generation.routes";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    }),
  );

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && origin === env.CORS_ORIGIN) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
    }
    if (req.method === "OPTIONS") return res.status(204).end();
    next();
  });

  app.use(express.json({ limit: "4mb" }));

  app.get("/api/health", (_req, res) => {
    const active = resolveActiveProvider();
    res.json({
      ok: true,
      service: "materiaplay-stateless-api",
      storage: "browser-temporary",
      aiProvider: active,
      demoMode: active === "demo",
    });
  });

  app.use("/api/materials", materialsRouter);
  app.use("/api/generation", generationRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "Endpoint not found" });
  });

  app.use(errorHandler);
  return app;
}

if (require.main === module || process.argv[1]?.replace(/\\/g, "/").endsWith("server/src/index.ts")) {
  const app = createApp();
  app.listen(env.API_PORT, () => {
    const active = resolveActiveProvider();
    console.log(
      `[materiaplay-api] stateless server listening on http://localhost:${env.API_PORT} (AI_PROVIDER=${active}, storage=browser-temporary)`,
    );
  });
}
