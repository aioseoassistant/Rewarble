import { getPayoutProducts, isAPIConfigured } from "@/lib/rewarble";
import { NextResponse } from "next/server";

/**
 * GET /api/products
 * Get available payout products
 */
export async function GET() {
  try {
    if (!isAPIConfigured()) {
      return NextResponse.json(
        { error: "Rewarble API is not configured" },
        { status: 500 }
      );
    }

    const products = await getPayoutProducts();
    return NextResponse.json(products);
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to fetch products",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
