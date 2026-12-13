import express, { Application } from "express";
import cors from "cors";
import healthRouter from "./routes/health.js";
import authRouter from "./routes/auth.js";
import eventsRouter from "./routes/events.js";
import bookingsRouter from "./routes/bookings.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app: Application = express();

app.use(cors());
app.use(express.json());

app.use("/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/events", eventsRouter);
app.use("/api/bookings", bookingsRouter);

app.use(errorHandler);

export default app;
