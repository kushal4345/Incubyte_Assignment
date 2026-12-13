import { Booking, BookingStatus } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../errors/AppError.js";

/**
 * Atomically books tickets for an upcoming event inside a database transaction.
 * Uses a conditional seat decrement (seatsAvailable >= tickets) to prevent
 * overbooking under concurrent requests, and snapshots unitPrice at purchase time.
 */
export async function createBooking(
  userId: number,
  eventId: number,
  tickets: number
): Promise<Booking> {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (event.dateTime.getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for a past event");
    }

    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        seatsAvailable: { gte: tickets },
      },
      data: {
        seatsAvailable: { decrement: tickets },
      },
    });

    if (updated.count === 0) {
      throw new AppError(409, "Insufficient seats available");
    }

    const unitPrice = event.ticketPrice;
    const totalPrice = Number((unitPrice * tickets).toFixed(2));

    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        unitPrice,
        totalPrice,
        status: BookingStatus.CONFIRMED,
      },
    });
  });
}

/**
 * Retrieves all bookings belonging to the specified user, including public event details.
 */
export async function getUserBookings(userId: number) {
  return prisma.booking.findMany({
    where: { userId },
    orderBy: { bookedAt: "desc" },
    select: {
      id: true,
      userId: true,
      eventId: true,
      tickets: true,
      unitPrice: true,
      totalPrice: true,
      status: true,
      bookedAt: true,
      event: {
        select: {
          id: true,
          eventCode: true,
          name: true,
          venue: true,
          category: true,
          dateTime: true,
          ticketPrice: true,
          seatsAvailable: true,
        },
      },
    },
  });
}
