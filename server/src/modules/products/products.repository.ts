import { prisma } from "../../lib/prisma.ts";

export async function getAllProducts() {
  const products = prisma.product.findMany();
  return products;
}

export async function getProductById(productId: number) {
  const product = prisma.product.findUnique({ where: { id: productId } });
  return product;
}
