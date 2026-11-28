import { describe, expect, it } from "vitest";
import { roomPollInterval } from "./poll-interval";

describe("roomPollInterval", () => {
  it("speeds up during reveal and reactions", () => {
    expect(roomPollInterval("REVEAL_READY")).toBe(800);
    expect(roomPollInterval("REACTIONS")).toBe(800);
  });

  it("uses medium interval for result phases", () => {
    expect(roomPollInterval("RESULT_R1")).toBe(1000);
    expect(roomPollInterval("RESULT_R2")).toBe(1000);
    expect(roomPollInterval("FALLBACK")).toBe(1000);
  });

  it("defaults to 2s for lobby and preferences", () => {
    expect(roomPollInterval("WAITING")).toBe(2000);
    expect(roomPollInterval("PREFERENCES")).toBe(2000);
    expect(roomPollInterval(undefined)).toBe(2000);
  });
});
