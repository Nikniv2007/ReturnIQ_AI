import { describe, it, expect } from "vitest";
import { parseCsv, toCsv, coerceRow } from "@/lib/data/csvParser";

describe("parseCsv", () => {
  it("parses headers and rows", () => {
    const csv = "sku,name,price\nA1,Widget,9.99\nA2,Gadget,19.99";
    const r = parseCsv(csv);
    expect(r.headers).toEqual(["sku", "name", "price"]);
    expect(r.rowCount).toBe(2);
    expect(r.rows[0]).toEqual({ sku: "A1", name: "Widget", price: "9.99" });
  });

  it("handles quoted fields with commas and escaped quotes", () => {
    const csv = 'name,note\n"Smith, John","He said ""hi"""';
    const r = parseCsv(csv);
    expect(r.rows[0].name).toBe("Smith, John");
    expect(r.rows[0].note).toBe('He said "hi"');
  });

  it("handles CRLF line endings and BOM", () => {
    const csv = "﻿a,b\r\n1,2\r\n3,4\r\n";
    const r = parseCsv(csv);
    expect(r.headers).toEqual(["a", "b"]);
    expect(r.rowCount).toBe(2);
    expect(r.rows[1]).toEqual({ a: "3", b: "4" });
  });

  it("flags column-count mismatches", () => {
    const csv = "a,b,c\n1,2";
    const r = parseCsv(csv);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  it("reports empty input", () => {
    expect(parseCsv("").errors).toContain("Empty CSV");
  });
});

describe("toCsv", () => {
  it("round-trips and escapes special characters", () => {
    const csv = toCsv(["a", "b"], [{ a: "x,y", b: 'q"z' }]);
    const parsed = parseCsv(csv);
    expect(parsed.rows[0]).toEqual({ a: "x,y", b: 'q"z' });
  });
});

describe("coerceRow", () => {
  it("coerces numbers, booleans, and dates", () => {
    const out = coerceRow(
      { price: "9.99", active: "true", created: "2026-01-01" },
      { price: "number", active: "boolean", created: "date" },
    );
    expect(out.price).toBeCloseTo(9.99);
    expect(out.active).toBe(true);
    expect(typeof out.created).toBe("string");
  });
});
