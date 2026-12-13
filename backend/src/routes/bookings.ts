import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import {
  createBookingHandler,
  getMyBookingsHandler,
  cancelBookingHandler,
} from "../controllers/booking.controller.js";

const bookingsRouter = Router();

bookingsRouter.post("/", authenticate, createBookingHandler);
bookingsRouter.get("/my", authenticate, getMyBookingsHandler);
bookingsRouter.get("/me", authenticate, getMyBookingsHandler);
bookingsRouter.delete("/:id", authenticate, cancelBookingHandler);
bookingsRouter.post("/:id/cancel", authenticate, cancelBookingHandler);

export default bookingsRouter;
