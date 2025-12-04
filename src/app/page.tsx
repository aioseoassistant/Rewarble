"use client";

import { useState, useEffect } from "react";
import RedeemTab from "@/components/RedeemTab";
import BalanceTab from "@/components/BalanceTab";
import PayoutTab from "@/components/PayoutTab";

type Tab = "redeem" | "balance" | "payout";

interface APIStatus {
  configured: boolean;
  mode: string;
  message: string;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("redeem");
  const [apiStatus, setAPIStatus] = useState<APIStatus | null>(null);

  useEffect(() => {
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
  }, []);

  const tabs = [
    {
      id: "redeem" as Tab,
      label: "Redeem",
      icon: (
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
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      ),
    },
    {
      id: "balance" as Tab,
      label: "Balance",
      icon: (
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
            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          />
        </svg>
      ),
    },
    {
      id: "payout" as Tab,
      label: "Payout",
      icon: (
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
            d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
          />
        </svg>
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Rewarble
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Manage your vouchers, balance, and payouts
              </p>
            </div>

            {/* API Status Badge */}
            {apiStatus && (
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${
                  apiStatus.configured
                    ? "bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300"
                    : "bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300"
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    apiStatus.configured ? "bg-green-600" : "bg-red-600"
                  }`}
                />
                <span>
                  {apiStatus.configured
                    ? `${apiStatus.mode} mode`
                    : "Not configured"}
                </span>
              </div>
            )}
          </div>

          {/* Tab Navigation */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-1">
            <div className="flex gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
                    activeTab === tab.id
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="transition-all duration-300">
          {activeTab === "redeem" && <RedeemTab />}
          {activeTab === "balance" && <BalanceTab />}
          {activeTab === "payout" && <PayoutTab />}
        </div>

        {/* Footer */}
        <footer className="mt-12 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>
            Powered by{" "}
            <a
              href="https://rewarble.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              Rewarble API
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
