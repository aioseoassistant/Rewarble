import { getBalance, isAPIConfigured } from "@/lib/rewarble";
import { NextResponse } from "next/server";

/**
 * GET /api/balance
 * Get account balance
 */
export async function GET() {
  try {
    if (!isAPIConfigured()) {
      return NextResponse.json(
        { error: "Rewarble API is not configured" },
        { status: 500 }
      );
    }

    const balance = await getBalance();
    return NextResponse.json(balance);
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to fetch balance",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
