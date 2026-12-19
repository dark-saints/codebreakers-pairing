import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { PairingLifecycleStore } from "../pairingLifecycle";

async function startServer() {
  const app = express();
  const server = createServer(app);
  const pairingStore = new PairingLifecycleStore();
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.post("/api/pair/request", (req, res) => {
    try {
      const record = pairingStore.requestPairing(String(req.body?.phoneNumber ?? ""));
      res.status(201).json({ requestId: record.requestId, code: record.pairingCode, expiresAt: record.codeExpiresAt, phoneLast4: record.phoneLast4 });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Invalid pairing request" });
    }
  });
  app.get("/api/pair/:requestId", (req, res) => {
    const record = pairingStore.get(req.params.requestId);
    if (!record) return res.status(404).json({ error: "Pairing request not found or expired" });
    res.json({ requestId: record.requestId, state: record.state, expiresAt: record.codeExpiresAt, phoneLast4: record.phoneLast4, botOnline: record.botOnline });
  });
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  app.get("/manus-routes.json", (_req, res) => {
    res.json({ routes: [{ path: "/", title: "Codebreakers Pairing Hub" }] });
  });
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
