import { Booking, BookingStatus } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { AppError } from "../errors/AppError.js";

/**
 * Serializes SQLite write transactions within this process so burst
 * concurrent requests queue cleanly instead of hitting SQLite's P1008 lock timeout.
 */
let transactionQueue: Promise<void> = Promise.resolve();

function runSerialized<T>(fn: () => Promise<T>): Promise<T> {
  const result = transactionQueue.then(fn, fn);
  transactionQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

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
  return runSerialized(() =>
    prisma.$transaction(
      async (tx) => {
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
      },
      { maxWait: 15000, timeout: 15000 }
    )
  );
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

/**
 * Atomically cancels a confirmed booking owned by userId before the event starts
 * and restores its booked seats to the event's seatsAvailable.
 */
export async function cancelBooking(
  userId: number,
  bookingId: number
): Promise<Booking> {
  return runSerialized(() =>
    prisma.$transaction(
      async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { event: true },
        });

        if (!booking) {
          throw new AppError(404, "Booking not found");
        }

        if (booking.userId !== userId) {
          throw new AppError(
            403,
            "Forbidden: you can only cancel your own bookings"
          );
        }

        if (booking.status === BookingStatus.CANCELLED) {
          throw new AppError(400, "Booking is already cancelled");
        }

        if (booking.event.dateTime.getTime() <= Date.now()) {
          throw new AppError(
            400,
            "Cannot cancel a booking after the event has started"
          );
        }

        const updated = await tx.booking.updateMany({
          where: {
            id: bookingId,
            status: BookingStatus.CONFIRMED,
          },
          data: {
            status: BookingStatus.CANCELLED,
          },
        });

        if (updated.count === 0) {
          throw new AppError(400, "Booking is already cancelled");
        }

        await tx.event.update({
          where: { id: booking.eventId },
          data: {
            seatsAvailable: { increment: booking.tickets },
          },
        });

        return tx.booking.findUniqueOrThrow({
          where: { id: bookingId },
        });
      },
      { maxWait: 15000, timeout: 15000 }
    )
  );
}
