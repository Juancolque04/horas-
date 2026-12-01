import { describe, expect, it } from "vitest";
import {
  buildStartEnd,
  calculateDurationMinutes,
  crossesMidnight,
  formatDuration,
} from "@/lib/dates";
import { normalizeUsername } from "@/lib/auth/username";

describe("duration and midnight", () => {
  it("18:00 a 21:30 = 210 minutos", () => {
    const { durationMinutes, crosses } = buildStartEnd(
      "2026-12-01",
      "18:00",
      "21:30",
    );
    expect(durationMinutes).toBe(210);
    expect(crosses).toBe(false);
  });

  it("22:00 a 02:00 = 240 minutos cruzando medianoche", () => {
    const { durationMinutes, crosses } = buildStartEnd(
      "2026-12-01",
      "22:00",
      "02:00",
    );
    expect(durationMinutes).toBe(240);
    expect(crosses).toBe(true);
  });

  it("08:00 a 08:01 = 1 minuto", () => {
    expect(buildStartEnd("2026-12-01", "08:00", "08:01").durationMinutes).toBe(
      1,
    );
  });

  it("inicio igual a fin es inválido", () => {
    expect(() => buildStartEnd("2026-12-01", "08:00", "08:00")).toThrow();
  });

  it("crossesMidnight detecta correctamente", () => {
    expect(crossesMidnight("22:00", "02:00")).toBe(true);
    expect(crossesMidnight("08:00", "12:00")).toBe(false);
  });

  it("calculateDurationMinutes", () => {
    const start = new Date("2026-12-01T21:00:00.000Z");
    const end = new Date("2026-12-02T00:30:00.000Z");
    expect(calculateDurationMinutes(start, end)).toBe(210);
  });
});

describe("formatDuration", () => {
  it("formatea horas y minutos", () => {
    expect(formatDuration(210)).toBe("3 h 30 min");
    expect(formatDuration(60)).toBe("1 hora");
    expect(formatDuration(45)).toBe("45 min");
  });
});

describe("normalizeUsername", () => {
  it("normaliza a minúsculas", () => {
    expect(normalizeUsername("Juan.Perez")).toBe("juan.perez");
  });

  it("rechaza espacios", () => {
    expect(() => normalizeUsername("juan perez")).toThrow();
  });
});
