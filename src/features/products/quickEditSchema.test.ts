import { ValidationError } from "yup";
import { quickEditSchema } from "./quickEditSchema";

const valid = { title: "Lenovo Yoga 920", price: 1099.99, stock: 40, discountPercentage: 6.55 };

async function firstError(value: unknown) {
  try {
    await quickEditSchema.validate(value);
    return null;
  } catch (error) {
    return error instanceof ValidationError ? error.message : null;
  }
}

describe("quickEditSchema", () => {
  it("accepts valid values", async () => {
    expect(await firstError(valid)).toBeNull();
  });

  it.each([
    [{ title: "ab" }, "Title must be at least 3 characters"],
    [{ price: 0 }, "Price must be greater than 0"],
    [{ stock: 1.5 }, "Stock must be a whole number"],
    [{ discountPercentage: 120 }, "Discount must be between 0 and 99"],
    [{ price: NaN }, "Price must be a number"],
  ])("%o -> %s", async (override, message) => {
    expect(await firstError({ ...valid, ...override })).toBe(message);
  });
});
