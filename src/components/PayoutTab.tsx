"use client";

import { useState, useEffect } from "react";

interface Product {
  slug: string;
  name: string;
  productCurrency: string;
  minPayoutAmountInProductCurrency: number;
  maxPayoutAmountInProductCurrency: number;
  category?: string;
  description?: string;
}

interface CalculatedPrice {
  subtotal: number;
  fees: number;
  total: number;
  currency: string;
}

export default function PayoutTab() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [calculatedPrice, setCalculatedPrice] =
    useState<CalculatedPrice | null>(null);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (selectedProduct && amount && parseFloat(amount) > 0) {
      calculatePrice();
    } else {
      setCalculatedPrice(null);
    }
  }, [selectedProduct, amount]);

  const fetchProducts = async () => {
    try {
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error("Failed to fetch products");
      const data = await response.json();
      setProducts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch products"
      );
    }
  };

  const calculatePrice = async () => {
    if (!selectedProduct || !amount) return;

    setCalculating(true);
    try {
      const response = await fetch("/api/payout?action=calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: selectedProduct.slug,
          currency: selectedProduct.productCurrency,
          amount: parseFloat(amount),
        }),
      });

      if (!response.ok) throw new Error("Failed to calculate price");
      const data = await response.json();
      setCalculatedPrice(data);
    } catch (err) {
      console.error("Price calculation error:", err);
      setCalculatedPrice(null);
    } finally {
      setCalculating(false);
    }
  };

  const handleProductChange = (slug: string) => {
    const product = products.find((p) => p.slug === slug);
    setSelectedProduct(product || null);
    setFields({});
    setAmount("");
    setCalculatedPrice(null);
    setError(null);
    setSuccess(null);
  };

  const handleAddField = () => {
    const key = prompt("Enter field name (e.g., accountId, iban, bic):");
    if (key && key.trim()) {
      setFields({ ...fields, [key.trim()]: "" });
    }
  };

  const handleFieldChange = (key: string, value: string) => {
    setFields({ ...fields, [key]: value });
  };

  const handleRemoveField = (key: string) => {
    const newFields = { ...fields };
    delete newFields[key];
    setFields(newFields);
  };

  const handlePayout = async () => {
    if (!selectedProduct || !amount) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: selectedProduct.slug,
          amount: parseFloat(amount),
          currency: selectedProduct.productCurrency,
          fields,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || "Payout failed");
      }

      setSuccess(
        `Payout successful! Transaction ID: ${data.trx}. New balance: ${data.balance} ${data.currency}`
      );
      setAmount("");
      setFields({});
      setCalculatedPrice(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payout failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
          Send Money
        </h3>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 px-4 py-3 rounded-lg mb-4">
            {success}
          </div>
        )}

        <div className="space-y-6">
          {/* Product Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Destination
            </label>
            <select
              value={selectedProduct?.slug || ""}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            >
              <option value="">Select a destination...</option>
              {products.map((product) => (
                <option key={product.slug} value={product.slug}>
                  {product.name} ({product.productCurrency})
                </option>
              ))}
            </select>
            {selectedProduct && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Min: {selectedProduct.minPayoutAmountInProductCurrency} / Max:{" "}
                {selectedProduct.maxPayoutAmountInProductCurrency}{" "}
                {selectedProduct.productCurrency}
              </p>
            )}
          </div>

          {/* Amount */}
          {selectedProduct && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Amount ({selectedProduct.productCurrency})
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min={selectedProduct.minPayoutAmountInProductCurrency}
                  max={selectedProduct.maxPayoutAmountInProductCurrency}
                  step="0.01"
                  placeholder="Enter amount"
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              {/* Dynamic Fields */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Recipient Details
                  </label>
                  <button
                    onClick={handleAddField}
                    className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                  >
                    + Add Field
                  </button>
                </div>

                {Object.keys(fields).length === 0 ? (
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Add recipient details like accountId, iban, bic, email,
                      phone, etc.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {Object.entries(fields).map(([key, value]) => (
                      <div key={key} className="flex gap-2">
                        <input
                          type="text"
                          value={key}
                          readOnly
                          className="w-1/3 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 text-sm"
                        />
                        <input
                          type="text"
                          value={value}
                          onChange={(e) =>
                            handleFieldChange(key, e.target.value)
                          }
                          placeholder="Enter value"
                          className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                        />
                        <button
                          onClick={() => handleRemoveField(key)}
                          className="px-3 py-2 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Fee Preview */}
              {calculatedPrice && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-3">
                    Fee Breakdown
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-blue-800 dark:text-blue-400">
                        Subtotal:
                      </span>
                      <span className="font-medium text-blue-900 dark:text-blue-300">
                        {calculatedPrice.subtotal.toFixed(2)}{" "}
                        {calculatedPrice.currency}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-blue-800 dark:text-blue-400">
                        Fees:
                      </span>
                      <span className="font-medium text-blue-900 dark:text-blue-300">
                        {calculatedPrice.fees.toFixed(2)}{" "}
                        {calculatedPrice.currency}
                      </span>
                    </div>
                    <div className="border-t border-blue-300 dark:border-blue-700 pt-2 flex justify-between">
                      <span className="font-semibold text-blue-900 dark:text-blue-300">
                        Total:
                      </span>
                      <span className="font-bold text-blue-900 dark:text-blue-300 text-lg">
                        {calculatedPrice.total.toFixed(2)}{" "}
                        {calculatedPrice.currency}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                onClick={handlePayout}
                disabled={
                  loading ||
                  !amount ||
                  parseFloat(amount) <= 0 ||
                  !calculatedPrice
                }
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors shadow-sm"
              >
                {loading ? "Processing..." : "Send Payout"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
