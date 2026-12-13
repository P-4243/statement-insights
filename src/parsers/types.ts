import type { Transaction } from "../domain/transaction";

export type ParseWarning = {
  code: string;
  message: string;
  page?: number;
  row?: number;
};

export type ParseResult = {
  transactions: Transaction[];
  warnings: ParseWarning[];
  statementRange?: { start: string; end: string };
};

export interface StatementParser {
  canParse(file: File): Promise<boolean>;
  parse(file: File, options?: { signal?: AbortSignal }): Promise<ParseResult>;
}
