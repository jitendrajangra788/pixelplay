import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatClockTime, formatRelativeDateTime, formatShortDate, pluralize, titleCase } from "./format";

// 24 Dec 2026, 10:00 AM IST
const now = new Date("2026-12-24T04:30:00Z");

describe("formatRelativeDateTime", () => {
  it("labels today's orders", () => {
    assert.equal(formatRelativeDateTime(new Date("2026-12-24T03:44:00Z"), now), "Today, 9:14 AM");
  });

  it("labels yesterday's orders", () => {
    assert.equal(formatRelativeDateTime(new Date("2026-12-23T11:10:00Z"), now), "Yesterday, 4:40 PM");
  });

  it("uses the IST calendar day, not UTC", () => {
    // 23 Dec 19:00 UTC is already 24 Dec 00:30 in India.
    assert.equal(formatRelativeDateTime(new Date("2026-12-23T19:00:00Z"), now), "Today, 12:30 AM");
  });

  it("falls back to a short date with time and never shows seconds", () => {
    const value = formatRelativeDateTime(new Date("2026-12-04T05:32:45Z"), now);
    assert.equal(value, "4 Dec, 11:02 AM");
    assert.doesNotMatch(value, /:\d{2}:\d{2}/);
  });
});

describe("formatShortDate", () => {
  it("omits the year inside the current year", () => {
    assert.equal(formatShortDate(new Date("2026-12-22T06:00:00Z"), now), "22 Dec");
  });

  it("adds the year for older dates", () => {
    assert.equal(formatShortDate(new Date("2025-11-03T06:00:00Z"), now), "3 Nov 2025");
  });
});

describe("formatClockTime", () => {
  it("uses 12-hour time without seconds", () => {
    assert.equal(formatClockTime(new Date("2026-12-24T15:35:59Z")), "9:05 PM");
  });
});

describe("titleCase", () => {
  it("title-cases lowercase locations", () => {
    assert.equal(titleCase("bhadra, rajasthan"), "Bhadra, Rajasthan");
  });

  it("normalises shouting and extra spaces", () => {
    assert.equal(titleCase("  NEW   DELHI "), "New Delhi");
  });

  it("keeps short state codes", () => {
    assert.equal(titleCase("mumbai, MH"), "Mumbai, MH");
  });
});

describe("pluralize", () => {
  it("handles singular and plural", () => {
    assert.equal(pluralize(1, "order"), "1 order");
    assert.equal(pluralize(0, "order"), "0 orders");
    assert.equal(pluralize(4, "item"), "4 items");
  });

  it("accepts irregular plurals", () => {
    assert.equal(pluralize(2, "person", "people"), "2 people");
  });
});
