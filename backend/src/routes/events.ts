import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRoles } from "../middleware/authorize.js";
import {
  createEventHandler,
  updateEventHandler,
  deleteEventHandler,
  listEventsHandler,
  getEventByIdHandler,
  addSeatsHandler,
} from "../controllers/event.controller.js";
import { bookEventHandler } from "../controllers/booking.controller.js";

const eventsRouter = Router();

eventsRouter.get("/", listEventsHandler);
eventsRouter.get("/search", listEventsHandler);
eventsRouter.get("/:id", getEventByIdHandler);

eventsRouter.post(
  "/",
  authenticate,
  authorizeRoles(Role.ADMIN),
  createEventHandler
);

eventsRouter.put(
  "/:id",
  authenticate,
  authorizeRoles(Role.ADMIN),
  updateEventHandler
);

eventsRouter.delete(
  "/:id",
  authenticate,
  authorizeRoles(Role.ADMIN),
  deleteEventHandler
);

eventsRouter.post(
  "/:id/add-seats",
  authenticate,
  authorizeRoles(Role.ADMIN),
  addSeatsHandler
);

eventsRouter.post("/:id/book", authenticate, bookEventHandler);

export default eventsRouter;
