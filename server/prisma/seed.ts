import { prisma } from "../src/lib/prisma.ts";

await prisma.user.upsert({
  where: { email: "arthur@example.com" },
  update: {},
  create: { email: "arthur@example.com", name: "Arthur", totalPoints: 100 },
});

await prisma.product.upsert({
  where: { id: 1 },
  update: {},
  create: {
    productName: "Skate shoes",
    productQuantity: 100,
    priceCents: 4500,
  },
});

await prisma.product.upsert({
  where: { id: 2 },
  update: {},
  create: {
    productName: "Skate Decks",
    productQuantity: 120,
    priceCents: 6500,
  },
});

console.log("Seeded user + 2 products!");

await prisma.$disconnect();
