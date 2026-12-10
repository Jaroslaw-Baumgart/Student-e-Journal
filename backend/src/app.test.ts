import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "./app";

describe("GET /health", () => {
  it("zwraca status 200 i informację o działaniu backendu", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});
