import Papa from "papaparse";

export interface RedeemResult {
  code: string;
  success: boolean;
  transactionWTRX?: string;
  balance?: number;
  currency?: string;
  error?: string;
  message?: string;
  timestamp: string;
}

/**
 * Parse CSV file and extract codes
 * Supports various formats:
 * - Single column with codes
 * - Multiple columns (will look for a column named "code" or use first column)
 */
export function parseCSV(file: File): Promise<string[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const codes: string[] = [];

          // Check if there's a "code" column
          if (results.meta.fields && results.meta.fields.length > 0) {
            const codeField =
              results.meta.fields.find(
                (f) => f.toLowerCase() === "code" || f.toLowerCase() === "voucher"
              ) || results.meta.fields[0];

            results.data.forEach((row: any) => {
              const code = row[codeField];
              if (code && typeof code === "string" && code.trim() !== "") {
                codes.push(code.trim());
              }
            });
          }

          // Fallback: try parsing without headers (single column)
          if (codes.length === 0) {
            Papa.parse(file, {
              header: false,
              skipEmptyLines: true,
              complete: (plainResults) => {
                plainResults.data.forEach((row: any) => {
                  if (Array.isArray(row) && row[0]) {
                    const code = String(row[0]).trim();
                    if (code !== "") {
                      codes.push(code);
                    }
                  }
                });
                resolve(codes);
              },
              error: (error) => {
                reject(new Error(`CSV parsing error: ${error.message}`));
              },
            });
            return;
          }

          resolve(codes);
        } catch (error) {
          reject(
            new Error(
              `Error extracting codes: ${
                error instanceof Error ? error.message : String(error)
              }`
            )
          );
        }
      },
      error: (error) => {
        reject(new Error(`CSV parsing error: ${error.message}`));
      },
    });
  });
}

/**
 * Export results to CSV
 */
export function exportResultsToCSV(results: RedeemResult[], filename: string = "redemption-results.csv") {
  const csvData = results.map((result) => ({
    Code: result.code,
    Success: result.success ? "Yes" : "No",
    "Transaction ID": result.transactionWTRX || "",
    Balance: result.balance || "",
    Currency: result.currency || "",
    Error: result.error || "",
    Message: result.message || "",
    Timestamp: result.timestamp,
  }));

  const csv = Papa.unparse(csvData);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);

  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Validate code format (basic validation)
 */
export function isValidCode(code: string): boolean {
  // Basic validation: non-empty, minimum length
  return code.trim().length >= 8;
}

/**
 * Filter and validate codes
 */
export function validateCodes(codes: string[]): {
  valid: string[];
  invalid: string[];
} {
  const valid: string[] = [];
  const invalid: string[] = [];

  codes.forEach((code) => {
    if (isValidCode(code)) {
      valid.push(code.trim());
    } else {
      invalid.push(code);
    }
  });

  return { valid, invalid };
}
