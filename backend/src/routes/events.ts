import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import { createEventHandler } from "../controllers/event.controller.js";

const eventsRouter = Router();

eventsRouter.post(
  "/",
  authenticate,
  authorizeRoles(Role.ADMIN),
  createEventHandler
);

export default eventsRouter;
