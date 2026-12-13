import { Router, Request, Response } from "express";
import { checkDatabaseConnection } from "../lib/prisma.js";

const healthRouter = Router();

healthRouter.get("/", async (_req: Request, res: Response) => {
  const dbConnected = await checkDatabaseConnection();
  const statusCode = dbConnected ? 200 : 503;

  res.status(statusCode).json({
    status: dbConnected ? "ok" : "error",
    database: dbConnected ? "connected" : "disconnected",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

export default healthRouter;
