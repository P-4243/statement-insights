# Statement format notes

Both samples are synthetic. The PDF explicitly identifies itself as computer-generated and created for software testing and analytics; the text dataset is named as a synthetic test dataset and includes ground-truth test labels.

## `Sample Bank Statement PDF (Oct–Nov 2026).pdf`

- **File and layout:** A text-rendered, three-page A4 PDF statement from the fictional Apex National Bank. Page 1 has the bank and account heading, account-holder details, currency, an account summary, and the start of a transaction table. Page 2 continues the table and repeats its column headings. Page 3 contains the final transaction and a synthetic-data note; it does not repeat the table headings.
- **Columns:** The transaction table uses `Date`, `Narration / Transaction Particulars`, `Chq / Ref No.`, `Debit`, `Credit`, and `Balance`. A separate account summary shows opening balance, total credits, total debits, and closing balance.
- **Dates:** `DD-MM-YYYY`, for example `01-10-2026`.
- **Debits and credits:** Separate `Debit` and `Credit` columns. The amount is present in the relevant column and the other is blank. The header summary uses `Total Credits (+)` and `Total Debits (−)`. The transactions do not append `Dr` or `Cr` to amounts; transaction types may encode direction in the narration, such as `UPI/DR/` or `ACH-DR`.
- **Amounts:** Indian rupee values are shown with two decimal places and Indian digit grouping, such as `1,15,000.00`. The account currency is identified as `INR (₹)` in the account details, but transaction amounts do not repeat a currency symbol. Balance values use the same grouped format.
- **Merchant and UPI details:** Narrations combine transaction codes, references, merchant or biller names, and sometimes bank names or short details (for example, `UPI/DR/<reference>/ZOMATO MEDIA PVT LTD/ICICI` or `.../SWIGGY/HDFC/Dinner Order`). The PDF's narration omits some UPI handles present in the text dataset. Cheque/reference IDs are also provided in their own column.
- **Layout observations:** Long narrations wrap onto multiple visual lines within a row. Some reference IDs wrap too, so extraction based on line breaks alone can split a single transaction. Page 2 repeats the column header, but page 3 begins with a continued row and no header. Empty debit/credit cells must not be mistaken for shifted columns.

## `synthetic_bank_statement_csv_3_month_test_dataset.md`

- **File and layout:** The `.md` file contains plain comma-separated transaction records, not a Markdown table or a file with a `.csv` extension. It has one header row followed by transaction rows; there are no page breaks or repeated headers.
- **Columns:** `Date`, `Value_Date`, `Description`, `Reference_No`, `Debit`, `Credit`, `Balance`, `Category_Ground_Truth`, and `Test_Case_Tag`.
- **Dates:** ISO year-month-day (`YYYY-MM-DD`), for both `Date` and `Value_Date`.
- **Debits and credits:** Separate numeric `Debit` and `Credit` columns; the unused side is represented as `0.00`. Direction can also be encoded in the description, such as `UPI/DR/`, `ACH-DR`, or `NACH-DR`. The opening-balance row has `0.00` in both amount columns.
- **Amounts:** Plain digits with a period and two decimal places, without thousands separators, currency symbols, or `Dr`/`Cr` suffixes (for example, `115000.00`).
- **Merchant and UPI details:** `Description` is a slash-delimited or space-delimited text field. UPI entries commonly include `UPI/DR/<reference>/<merchant>/<bank>/<UPI handle>` and may add a purpose at the end, such as `Food Order`. Other descriptions use prefixes such as `NEFT/SALARY/`, `POS`, `ACH-DR-`, `NACH-DR-`, and `SI-AUTO-DEBIT/`. Merchant names and handles are embedded in the description rather than separate columns. `Reference_No` separately holds the transaction reference.
- **Additional fields:** `Category_Ground_Truth` and `Test_Case_Tag` are labeled test metadata rather than ordinary bank-statement fields. They include values with spaces and an ampersand.

## Parsing challenges

- The samples use different container formats and layouts: a three-page PDF table versus line-oriented comma-separated records stored under a Markdown extension.
- Dates differ (`DD-MM-YYYY` in the PDF and `YYYY-MM-DD` in the dataset); the dataset also has separate transaction and value dates.
- Amount conventions differ: the PDF uses Indian digit grouping and blank cells for the absent debit/credit side, while the dataset uses ungrouped numbers and explicit zeroes. The PDF's rupee marker appears in account metadata, not beside each amount.
- PDF rows can wrap across lines, including the reference column. A parser must reconstruct rows by table geometry or stable column positions rather than treating every visual line as a separate transaction.
- The PDF repeats column headings on page 2 but not page 3. Page boundaries therefore cannot be handled by assuming every continuation page has the same header.
- Narrations encode transaction type and merchant details inconsistently: slash-delimited UPI strings, space-delimited POS descriptions, and ACH/NACH/NEFT or standing-instruction prefixes. UPI handles are present in the dataset examples but not consistently shown in the PDF.
- Direction is represented both structurally (separate amount columns) and textually (codes like `DR`). The amount columns should remain the primary source for debit/credit, with narration codes as supporting context.
- The text dataset's `.md` suffix can mislead format detection. Its CSV header and row structure should drive parsing. If quoted CSV fields are introduced later, a CSV-aware parser is needed rather than splitting every line on commas.
- The dataset's category and test-case columns should be distinguished from transaction fields; the PDF has no corresponding columns.
