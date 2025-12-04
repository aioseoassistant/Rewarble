import { request } from "undici";

const BASE = process.env.REWARBLE_API_BASE!;
const KEY = process.env.REWARBLE_API_KEY!;
const TEST_MODE = process.env.REWARBLE_TEST_MODE === "true";

export interface RedeemRequest {
  code: string;
}

export interface RedeemResponse {
  success: boolean;
  transactionWTRX?: string;
  balance?: number;
  currency?: string;
  error?: string;
  message?: string;
}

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
 * Generic API call helper for Rewarble API
 */
export async function rewarbleAPI<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  try {
    const res = await request(`${BASE}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
      body: init.body as any,
    });

    const txt = await res.body.text();

    if (res.statusCode >= 400) {
      throw new Error(`Rewarble API Error ${res.statusCode}: ${txt}`);
    }

    return JSON.parse(txt) as T;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error(`Unknown error calling Rewarble API: ${String(error)}`);
  }
}

/**
 * Redeem a single Rewarble code
 */
export async function redeemCode(code: string): Promise<RedeemResult> {
  const timestamp = new Date().toISOString();

  try {
    const qs = TEST_MODE ? "?test=true" : "";
    const response = await rewarbleAPI<RedeemResponse>(`/redeem${qs}`, {
      method: "POST",
      body: JSON.stringify({ code }),
    });

    return {
      code,
      success: true,
      transactionWTRX: response.transactionWTRX,
      balance: response.balance,
      currency: response.currency,
      timestamp,
    };
  } catch (error) {
    return {
      code,
      success: false,
      error: error instanceof Error ? error.message : String(error),
      timestamp,
    };
  }
}

/**
 * Redeem multiple codes with rate limiting
 */
export async function redeemCodesBatch(
  codes: string[],
  onProgress?: (completed: number, total: number, result: RedeemResult) => void
): Promise<RedeemResult[]> {
  const results: RedeemResult[] = [];
  const total = codes.length;

  for (let i = 0; i < codes.length; i++) {
    const result = await redeemCode(codes[i]);
    results.push(result);

    if (onProgress) {
      onProgress(i + 1, total, result);
    }

    // Add a small delay to avoid rate limiting (adjust as needed)
    if (i < codes.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  return results;
}

/**
 * Check if API is configured
 */
export function isAPIConfigured(): boolean {
  return !!BASE && !!KEY;
}

/**
 * Get current mode (test or production)
 */
export function getMode(): "test" | "production" {
  return TEST_MODE ? "test" : "production";
}
