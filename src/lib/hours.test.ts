import { describe, expect, it } from "vitest";
import { clockTime, dayAndMonth, readHours, specialLine } from "./hours";

const day = { open: "07:00", close: "17:00" };
const week = { mon: day, tue: day, wed: day, thu: day, fri: day, sat: { open: "08:00", close: "12:30" }, sun: null };

describe("opening hours from Pulse", () => {
  it("joins days in a row with the same hours, and tells search engines only the open days", () => {
    const h = readHours({ week, exceptions: [] }, "2026-12-01")!;
    expect(h.lines).toEqual(["Monday to Friday: 7 am to 5 pm", "Saturday: 8 am to 12:30 pm", "Sunday: closed"]);
    expect(h.structured).toEqual([
      { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "07:00", closes: "17:00" },
      { days: ["Saturday"], opens: "08:00", closes: "12:30" },
    ]);
    expect(h.special).toEqual([]);
  });

  it("keeps special dates from today on, soonest first", () => {
    const h = readHours(
      {
        week,
        exceptions: [
          { date: "2027-01-01", label: "New Year's Day" },
          { date: "2026-11-30", label: "Already gone" },
          { date: "2026-12-24", open: "07:00", close: "12:00" },
          { date: "2026-12-01" },
          { date: "not a date" },
          { date: "2026-12-26", open: "17:00", close: "09:00" },
        ],
      },
      "2026-12-01",
    )!;
    expect(h.special).toEqual([{ date: "2026-12-01", label: "" }, { date: "2026-12-24", label: "", opens: "07:00", closes: "12:00" }, { date: "2026-12-26", label: "" }, { date: "2027-01-01", label: "New Year's Day" }]);
    expect(h.special.map(specialLine)).toEqual(["Tuesday 1 December: closed", "Thursday 24 December: 7 am to 12 pm", "Saturday 26 December: closed", "Friday 1 January: closed (New Year's Day)"]);
  });

  it("is nothing when no day is open or the value is not hours", () => {
    for (const raw of [null, undefined, "Mon to Fri 9 to 5", 7, [], {}, { week: null }, { week: {}, exceptions: [] }, { week: { mon: { open: "9am", close: "5pm" } } }, { week: { mon: { open: "17:00", close: "09:00" } } }]) expect(readHours(raw, "2026-12-01")).toBeNull();
  });

  it("writes times and dates the way people say them", () => {
    expect(["00:00", "08:05", "12:00", "17:00", "23:59"].map(clockTime)).toEqual(["12 am", "8:05 am", "12 pm", "5 pm", "11:59 pm"]);
    expect(dayAndMonth("2026-12-25")).toBe("Friday 25 December");
  });
});
