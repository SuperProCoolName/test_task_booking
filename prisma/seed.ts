import { PrismaClient } from "@prisma/client/extension";

const prisma = new PrismaClient();

async function main() {
  const roomsCount = await prisma.room.count();

  if (roomsCount > 0) {
    console.log("Rooms already seeded");
    return;
  }

  await prisma.room.createMany({
    data: [
      {
        name: "Переговорка «Фокус»",
        capacity: 4,
        photoUrl: "/rooms/room1.jpg",
        features: "ТВ, маркерная доска",
      },
      {
        name: "Переговорка «Синергия»",
        capacity: 8,
        photoUrl: "/rooms/room2.jpg",
        features: "ВКС, флипчарт",
      },
      {
        name: "Переговорка «Аквариум»",
        capacity: 12,
        photoUrl: "/rooms/room3.jpg",
        features: "Проектор, конференц-связь",
      },
    ],
  });

  console.log("Rooms seeded");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
