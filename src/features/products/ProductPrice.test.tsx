import { render, screen } from "@testing-library/react";
import { ProductPrice } from "./ProductPrice";

describe("ProductPrice", () => {
  // the list is sorted by this price, so it must be the main one
  it("shows the list price first and the discounted price below", () => {
    render(<ProductPrice price={9.99} discountPercentage={10.48} />);

    expect(screen.getByText("$9.99")).toHaveClass("font-medium");
    expect(screen.getByText("10.48% off · $8.94")).toBeInTheDocument();
  });

  it("shows only the price without a discount", () => {
    render(<ProductPrice price={5} discountPercentage={0} />);

    expect(screen.getByText("$5.00")).toBeInTheDocument();
    expect(screen.queryByText(/off/)).not.toBeInTheDocument();
  });
});
