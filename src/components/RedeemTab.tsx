"use client";

import { useState, useRef } from "react";
import { parseCSV, exportResultsToCSV, validateCodes } from "@/lib/csv";

interface RedeemResult {
  code: string;
  success: boolean;
  transactionWTRX?: string;
  balance?: number;
  currency?: string;
  error?: string;
  message?: string;
  timestamp: string;
}

export default function RedeemTab() {
  const [file, setFile] = useState<File | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [results, setResults] = useState<RedeemResult[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setError(null);
    setFile(selectedFile);
    setResults([]);
    setCodes([]);

    try {
      const parsedCodes = await parseCSV(selectedFile);
      const { valid, invalid } = validateCodes(parsedCodes);

      if (invalid.length > 0) {
        console.warn(`Skipped ${invalid.length} invalid codes:`, invalid);
      }

      const uniqueCodes = [...new Set(valid)];
      setCodes(uniqueCodes);

      if (uniqueCodes.length === 0) {
        setError("No valid codes found in the CSV file");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to parse CSV file"
      );
      setFile(null);
    }
  };

  const handleRedeem = async () => {
    if (codes.length === 0) return;

    setProcessing(true);
    setError(null);
    setResults([]);
    setProgress({ current: 0, total: codes.length });

    const newResults: RedeemResult[] = [];

    for (let i = 0; i < codes.length; i++) {
      try {
        const response = await fetch("/api/redeem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: codes[i] }),
        });

        const result = await response.json();
        newResults.push(result);
        setResults([...newResults]);
        setProgress({ current: i + 1, total: codes.length });

        if (i < codes.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      } catch (err) {
        newResults.push({
          code: codes[i],
          success: false,
          error: err instanceof Error ? err.message : "Failed to redeem code",
          timestamp: new Date().toISOString(),
        });
        setResults([...newResults]);
        setProgress({ current: i + 1, total: codes.length });
      }
    }

    setProcessing(false);
  };

  const handleExport = () => {
    if (results.length === 0) return;
    const filename = `rewarble-redemption-${new Date().toISOString().split("T")[0]}.csv`;
    exportResultsToCSV(results, filename);
  };

  const handleReset = () => {
    setFile(null);
    setCodes([]);
    setResults([]);
    setProgress({ current: 0, total: 0 });
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const successCount = results.filter((r) => r.success).length;
  const failureCount = results.filter((r) => !r.success).length;

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Upload CSV File
        </h3>

        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              disabled={processing}
              className="hidden"
              id="csv-upload"
            />
            <label
              htmlFor="csv-upload"
              className={`cursor-pointer ${
                processing ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <div className="flex flex-col items-center gap-3">
                <svg
                  className="w-12 h-12 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <div>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">
                    {file ? file.name : "Click to select CSV file"}
                  </span>
                  <p className="text-sm text-gray-500 mt-1">
                    CSV should contain codes in a column named "code" or as the
                    first column
                  </p>
                </div>
              </div>
            </label>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          {codes.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <p className="text-blue-800 dark:text-blue-300">
                <strong>{codes.length}</strong> valid codes found in the file
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      {codes.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleRedeem}
              disabled={processing}
              className="flex-1 min-w-[200px] bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-sm"
            >
              {processing
                ? `Processing... (${progress.current}/${progress.total})`
                : "Start Redemption"}
            </button>

            {results.length > 0 && !processing && (
              <>
                <button
                  onClick={handleExport}
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-sm"
                >
                  Export Results
                </button>
                <button
                  onClick={handleReset}
                  className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-sm"
                >
                  Reset
                </button>
              </>
            )}
          </div>

          {processing && (
            <div className="mt-4">
              <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-blue-600 h-full transition-all duration-300"
                  style={{
                    width: `${(progress.current / progress.total) * 100}%`,
                  }}
                />
              </div>
              <p className="text-center text-sm text-gray-600 dark:text-gray-400 mt-2">
                {progress.current} of {progress.total} codes processed
              </p>
            </div>
          )}
        </div>
      )}

      {/* Results Section */}
      {results.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Results
          </h3>

          {/* Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {results.length}
              </div>
              <div className="text-sm text-blue-800 dark:text-blue-300">
                Total Processed
              </div>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {successCount}
              </div>
              <div className="text-sm text-green-800 dark:text-green-300">
                Successful
              </div>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
              <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                {failureCount}
              </div>
              <div className="text-sm text-red-800 dark:text-red-300">
                Failed
              </div>
            </div>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Transaction ID</th>
                  <th className="px-4 py-3 text-left">Balance</th>
                  <th className="px-4 py-3 text-left">Error</th>
                </tr>
              </thead>
              <tbody>
                {results.map((result, index) => (
                  <tr
                    key={index}
                    className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  >
                    <td className="px-4 py-3 font-mono text-xs">
                      {result.code}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          result.success
                            ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                        }`}
                      >
                        {result.success ? "Success" : "Failed"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {result.transactionWTRX || "-"}
                    </td>
                    <td className="px-4 py-3">
                      {result.balance && result.currency
                        ? `${result.balance} ${result.currency}`
                        : "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-red-600 dark:text-red-400">
                      {result.error || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
