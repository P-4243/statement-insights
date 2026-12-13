import { describe, expect, it, vi } from "vitest";
import type { Transaction } from "../../src/domain/transaction";
import type { ParseResult, StatementParser } from "../../src/parsers/types";

describe("shared statement contracts", () => {
  it("accepts a normalized INR transaction and parser result", async () => {
    const transaction: Transaction = {
      id: "csv-row-2",
      date: "2026-10-01",
      valueDate: "2026-10-01",
      description: "UPI/DR/REF001/SYNTHETIC CAFE/example@upi",
      merchant: "Synthetic Cafe",
      reference: "REF001",
      direction: "debit",
      amountPaise: 48500,
      balancePaise: 25971550,
      currency: "INR",
      category: "Food & Dining",
      categoryConfidence: 0.9,
      categoryReason: "Matched synthetic cafe alias",
      source: { fileName: "sample.csv", format: "csv", row: 2 },
    };
    const result: ParseResult = {
      transactions: [transaction],
      warnings: [],
      statementRange: { start: "2026-10-01", end: "2026-10-31" },
    };
    const parser: StatementParser = {
      canParse: vi.fn(async () => true),
      parse: vi.fn(async () => result),
    };

    const parsed = await parser.parse(new File([], "sample.csv"));

    expect(Number.isInteger(transaction.amountPaise)).toBe(true);
    expect(transaction.currency).toBe("INR");
    expect(transaction.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(parsed.transactions[0]).toBe(transaction);
  });
});
