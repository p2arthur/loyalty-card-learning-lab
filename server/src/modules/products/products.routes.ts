import express, { type Response } from "express";
import type { ProductResponse, ProductSummary } from "@badge/contracts";
import products from "../../../mock-data/products.json" with { type: "json" };
import { BadRequestError, NotFoundError } from "@badge/http-errors";
import { parseDto } from "../../utils/parse-dto.ts";
import { productsSchema } from "./products.dto.ts";

export const productsRouter = express.Router();

const catalog: ProductSummary[] = products;

productsRouter.get("/", (req, res: Response<ProductResponse>) => {
  const { id } = parseDto(productsSchema, req.query);

  if (id === undefined) {
    res.json(catalog);
    return;
  }

  const productId: number = Number(id);

  const product = catalog.filter((product) => product.id == productId);

  if (product.length === 0) {
    throw new NotFoundError("Product not found");
  }

  res.json(product);
});
