import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { createBookingHandler } from "../controllers/booking.controller.js";

const bookingsRouter = Router();

bookingsRouter.post("/", authenticate, createBookingHandler);

export default bookingsRouter;
