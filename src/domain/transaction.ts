export type Transaction = {
  id: string;
  date: string;                 // ISO YYYY-MM-DD
  valueDate?: string;
  description: string;          // Original statement narration
  merchant?: string;            // Normalized display name, when identifiable
  reference?: string;
  direction: "debit" | "credit";
  amountPaise: number;          // Positive integer; direction is separate
  balancePaise?: number;
  currency: "INR";
  category: string;              // Taxonomy value or "uncategorized"
  categoryConfidence?: number;  // 0..1, rule confidence rather than probability
  categoryReason?: string;      // Short, user-readable matched rule
  recurringGroupId?: string;
  source: {
    fileName: string;
    format: "pdf" | "csv";
    page?: number;
    row?: number;
  };
};
