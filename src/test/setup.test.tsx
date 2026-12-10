import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "./mocks/server";

describe("test environment", () => {
  it("renders React components with jest-dom matchers", () => {
    render(<h1>Hello</h1>);
    expect(screen.getByRole("heading", { name: "Hello" })).toBeInTheDocument();
  });

  it("intercepts network requests with MSW", async () => {
    server.use(http.get("https://dummyjson.com/test", () => HttpResponse.json({ ok: true })));
    const response = await fetch("https://dummyjson.com/test");
    await expect(response.json()).resolves.toEqual({ ok: true });
  });
});
