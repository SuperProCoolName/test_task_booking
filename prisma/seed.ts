import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.booking.deleteMany();
  await prisma.room.deleteMany();

  console.log("Old data cleared");

  await prisma.room.createMany({
    data: [
      {
        name: "Переговорка маленькая",
        photoUrl: "/rooms/small.jpg",
      },
      {
        name: "Переговорка «Коворкинг»",
        photoUrl: "/rooms/coworking.jpg",
      },
      {
        name: "Переговорка большая",
        photoUrl: "/rooms/big.jpg",
      },
    ],
  });

  console.log("Rooms seeded successfully");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
