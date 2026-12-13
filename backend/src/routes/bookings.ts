import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import {
  createBookingHandler,
  getMyBookingsHandler,
} from "../controllers/booking.controller.js";

const bookingsRouter = Router();

bookingsRouter.post("/", authenticate, createBookingHandler);
bookingsRouter.get("/my", authenticate, getMyBookingsHandler);
bookingsRouter.get("/me", authenticate, getMyBookingsHandler);

export default bookingsRouter;
