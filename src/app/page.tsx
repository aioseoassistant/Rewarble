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

interface APIStatus {
  configured: boolean;
  mode: string;
  message: string;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [results, setResults] = useState<RedeemResult[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [apiStatus, setAPIStatus] = useState<APIStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check API status on mount
  useState(() => {
    fetch("/api/redeem")
      .then((res) => res.json())
      .then((data) => setAPIStatus(data))
      .catch(() =>
        setAPIStatus({
          configured: false,
          mode: "unknown",
          message: "Failed to check API status",
        })
      );
  });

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

      // Remove duplicates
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

    // Process codes one by one to show real-time progress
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

        // Small delay to avoid overwhelming the API
        if (i < codes.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      } catch (err) {
        newResults.push({
          code: codes[i],
          success: false,
          error:
            err instanceof Error ? err.message : "Failed to redeem code",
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
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">
            Rewarble Bulk Code Redemption
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Upload a CSV file with Rewarble codes and redeem them in bulk
          </p>

          {/* API Status */}
          {apiStatus && (
            <div
              className={`mt-4 p-3 rounded-lg ${
                apiStatus.configured
                  ? "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200"
                  : "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
              }`}
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    apiStatus.configured ? "bg-green-600" : "bg-red-600"
                  }`}
                />
                <span className="font-medium">
                  {apiStatus.message}
                  {apiStatus.configured && ` (Mode: ${apiStatus.mode})`}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Upload Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
            1. Upload CSV File
          </h2>

          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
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
                <div className="flex flex-col items-center gap-2">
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
                  <span className="text-gray-600 dark:text-gray-300">
                    {file ? file.name : "Click to select CSV file"}
                  </span>
                  <span className="text-sm text-gray-500">
                    CSV should contain codes in a column named "code" or as the
                    first column
                  </span>
                </div>
              </label>
            </div>

            {error && (
              <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-200 px-4 py-3 rounded">
                {error}
              </div>
            )}

            {codes.length > 0 && (
              <div className="bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
                <p className="text-blue-800 dark:text-blue-200">
                  <strong>{codes.length}</strong> valid codes found in the file
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        {codes.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
              2. Process Codes
            </h2>

            <div className="flex gap-4">
              <button
                onClick={handleRedeem}
                disabled={processing || !apiStatus?.configured}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              >
                {processing
                  ? `Processing... (${progress.current}/${progress.total})`
                  : "Start Redemption"}
              </button>

              {results.length > 0 && !processing && (
                <>
                  <button
                    onClick={handleExport}
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                  >
                    Export Results
                  </button>
                  <button
                    onClick={handleReset}
                    className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                  >
                    Reset
                  </button>
                </>
              )}
            </div>

            {processing && (
              <div className="mt-4">
                <div className="bg-gray-200 dark:bg-gray-700 rounded-full h-4 overflow-hidden">
                  <div
                    className="bg-indigo-600 h-full transition-all duration-300"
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
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
              3. Results
            </h2>

            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-50 dark:bg-blue-900 rounded-lg p-4">
                <div className="text-3xl font-bold text-blue-600 dark:text-blue-300">
                  {results.length}
                </div>
                <div className="text-blue-800 dark:text-blue-200">
                  Total Processed
                </div>
              </div>
              <div className="bg-green-50 dark:bg-green-900 rounded-lg p-4">
                <div className="text-3xl font-bold text-green-600 dark:text-green-300">
                  {successCount}
                </div>
                <div className="text-green-800 dark:text-green-200">
                  Successful
                </div>
              </div>
              <div className="bg-red-50 dark:bg-red-900 rounded-lg p-4">
                <div className="text-3xl font-bold text-red-600 dark:text-red-300">
                  {failureCount}
                </div>
                <div className="text-red-800 dark:text-red-200">Failed</div>
              </div>
            </div>

            {/* Results Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-gray-100 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Balance</th>
                    <th className="px-4 py-3">Error</th>
                    <th className="px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result, index) => (
                    <tr
                      key={index}
                      className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700"
                    >
                      <td className="px-4 py-3 font-mono text-xs">
                        {result.code}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 rounded text-xs font-semibold ${
                            result.success
                              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                              : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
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
                      <td className="px-4 py-3 text-xs">
                        {new Date(result.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
