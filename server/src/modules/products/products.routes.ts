import express, { type Response } from "express";
import type { ProductResponse, ProductSummary } from "@badge/contracts";
import { NotFoundError } from "@badge/http-errors";
import { parseDto } from "../../utils/parse-dto.ts";
import { productsSchema } from "./products.dto.ts";
import { getAllProducts, getProductById } from "./products.repository.ts";
import { seedProducts } from "./products.service.ts";
import { ok } from "../../utils/http-responses.ts";

export const productsRouter = express.Router();

productsRouter.get("/", async (req, res: Response<ProductResponse>) => {
  const { id } = parseDto(productsSchema, req.query);
  let catalog: ProductSummary[];

  if (id === undefined) {
    catalog = await getAllProducts();
    res.json(catalog);
    return;
  }

  const product: ProductSummary | null = await getProductById(id);

  if (!product) {
    throw new NotFoundError(`Product with id ${id} not found`);
  }

  res.json([product]);
});

productsRouter.post("/seed", async (require, res) => {
  const result = await seedProducts();
  ok(res, result);
});
