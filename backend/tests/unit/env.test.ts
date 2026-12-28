import { describe, expect, it } from "vitest";
import { parseEnv } from "../../src/config/env";

describe("parseEnv", () => {
  it("applies safe defaults in development", () => {
    const cfg = parseEnv({ NODE_ENV: "development" });
    expect(cfg.PORT).toBe(5000);
    expect(cfg.FRONTEND_ORIGIN).toBe("http://localhost:3000");
    expect(cfg.TRUST_PROXY).toBe(1);
  });

  it("requires MONGODB_URI and SESSION_SECRET in production", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        FRONTEND_URL: "https://www.example.in",
        SITE_URL: "https://www.example.in",
      })
    ).toThrow();
  });

  it("rejects short SESSION_SECRET", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        MONGODB_URI: "mongodb://localhost:27017/test",
        FRONTEND_URL: "https://www.example.in",
        SITE_URL: "https://www.example.in",
        SESSION_SECRET: "too-short",
      })
    ).toThrow();
  });

  it("parses valid production configuration", () => {
    const cfg = parseEnv({
      NODE_ENV: "production",
      PORT: "8080",
      MONGODB_URI: "mongodb+srv://cluster.mongodb.net/medstore",
      FRONTEND_URL: "https://www.example.in/path",
      SITE_URL: "https://www.example.in",
      SESSION_SECRET: "a-very-secure-production-secret-at-least-32-chars",
    });

    expect(cfg.PORT).toBe(8080);
    expect(cfg.FRONTEND_ORIGIN).toBe("https://www.example.in");
  });
});
