import { expect, it } from "vitest";
import { travelDate } from "../server/tickets";
import { formatDate } from "../src/domain";
import { indiaTimeOfDay } from "../src/shared/journeyTime";
import { ticketDates } from "../src/ticket";

it("keeps confirmation and tickets on the Indian date across a UTC month boundary", () => {
  const now = new Date("2026-11-30T18:45:00Z");
  expect(indiaTimeOfDay(now)).toBe("00:15");
  expect(formatDate("today", "en", now)).toBe("1 December");
  expect(formatDate("tomorrow", "en", now)).toBe("2 December");
  expect(travelDate("tomorrow", now)).toBe("2026-12-02");
  expect(ticketDates("tomorrow", now).journeyDate).toBe("02/12/2026");
});
