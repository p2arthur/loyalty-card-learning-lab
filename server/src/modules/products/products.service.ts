import { createNewProduct } from "./products.repository.ts";

export async function seedProducts() {
  for (let i = 0; i < 100; i++) {
    await createNewProduct(String(`product+${i}`), 1, 1);
  }
}
