import { describe, expect, it } from "vitest";
import {
  escapeRegex,
  safeSearchQuerySchema,
  safeText,
} from "../../src/utils/validation";

describe("validation helpers", () => {
  it("accepts clean text and trims whitespace", () => {
    const schema = safeText(50);
    expect(schema.parse("  Paracetamol 650mg  ")).toBe("Paracetamol 650mg");
  });

  it("rejects HTML tags in text fields", () => {
    const schema = safeText(100);
    expect(() => schema.parse("<script>alert(1)</script>")).toThrow();
    expect(() => schema.parse("Hello <b>world</b>")).toThrow();
  });

  it("escapes regex metacharacters", () => {
    expect(escapeRegex("dolo+650.*(tab)?")).toBe("dolo\\+650\\.\\*\\(tab\\)\\?");
  });

  it("caps search query at 60 characters", () => {
    expect(() => safeSearchQuerySchema.parse("a".repeat(61))).toThrow();
    expect(safeSearchQuerySchema.parse("dolo 650")).toBe("dolo 650");
  });
});
