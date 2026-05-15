import { describe, expect, it } from "vitest";
import { formatLength, distance } from "./units";

describe("units", () => {
  it("formats meters", () => {
    expect(formatLength(1.234, "m")).toBe("1.23 m");
  });
  it("formats feet/inches", () => {
    expect(formatLength(1, "ft")).toMatch(/^\d+'\d+"$/);
  });
  it("computes distance", () => {
    expect(distance([0, 0, 0], [3, 0, 4])).toBe(5);
  });
});
