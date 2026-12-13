import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
  const userPasswordHash = await bcrypt.hash("User123!", 10);

  await prisma.user.upsert({
    where: { email: "admin@eventpass.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@eventpass.com",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: "user@eventpass.com" },
    update: {},
    create: {
      name: "Standard User",
      email: "user@eventpass.com",
      passwordHash: userPasswordHash,
      role: Role.USER,
    },
  });

  const now = Date.now();
  const sampleEvents = [
    {
      eventCode: "EVT-CONF-01",
      name: "TypeScript & Cloud Summit",
      venue: "Grand Convention Center",
      category: "conference",
      dateTime: new Date(now + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 79.0,
      seatsAvailable: 120,
    },
    {
      eventCode: "EVT-MUS-02",
      name: "Indie Echoes Live",
      venue: "Skyline Amphitheatre",
      category: "concert",
      dateTime: new Date(now + 14 * 24 * 60 * 60 * 1000),
      ticketPrice: 49.5,
      seatsAvailable: 250,
    },
    {
      eventCode: "EVT-SPT-03",
      name: "City Derby Finals",
      venue: "National Stadium",
      category: "sports",
      dateTime: new Date(now + 21 * 24 * 60 * 60 * 1000),
      ticketPrice: 95.0,
      seatsAvailable: 80,
    },
  ];

  for (const ev of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: ev.eventCode },
      update: {},
      create: ev,
    });
  }

  console.log("Seeded Admin (admin@eventpass.com / Admin123!), User (user@eventpass.com / User123!), and sample events.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
