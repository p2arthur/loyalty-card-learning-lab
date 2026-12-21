import { prisma } from "../../lib/prisma.ts";

export async function findOrderByIdempotencyKey(idempotencyKey: string) {
  const order = await prisma.order.findUnique({ where: { idempotencyKey } });

  return order;
}

export async function createOrderWithPoints(
  userId: number,
  productId: number,
  quantity: number,
  pointsEarned: number,
  idempotencyKey: string,
) {
  const order = await prisma.$transaction(async (tx) => {
    const createdOrder = await tx.order.create({
      data: { userId, productId, quantity, pointsEarned, idempotencyKey },
    });

    await tx.pointsTransactions.create({
      data: {
        orderId: createdOrder.id,
        userId,
        type: "EARN",
        amount: pointsEarned,
      },
    });

    await tx.user.update({
      where: { id: userId },
      data: { totalPoints: { increment: pointsEarned } },
    });

    await tx.product.update({
      where: { id: productId },
      data: { productQuantity: { decrement: quantity } },
    });
    return createdOrder;
  });

  return order;
}
