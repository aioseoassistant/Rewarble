import {
  executePayout,
  calculatePrice,
  isAPIConfigured,
} from "@/lib/rewarble";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

const PayoutSchema = z.object({
  productSlug: z.string().min(1),
  amount: z.number().positive(),
  currency: z.string().min(3),
  fields: z.record(z.string()),
});

const CalculatePriceSchema = z.object({
  productSlug: z.string().min(1),
  currency: z.string().min(3),
  amount: z.number().positive(),
});

/**
 * POST /api/payout
 * Execute a payout or calculate price
 */
export async function POST(req: NextRequest) {
  try {
    if (!isAPIConfigured()) {
      return NextResponse.json(
        { error: "Rewarble API is not configured" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    if (action === "calculate") {
      // Calculate price with fees
      const { productSlug, currency, amount } =
        CalculatePriceSchema.parse(body);
      const result = await calculatePrice(productSlug, currency, amount);
      return NextResponse.json(result);
    } else {
      // Execute payout
      const payoutRequest = PayoutSchema.parse(body);
      const result = await executePayout(payoutRequest);

      if (!result.success) {
        return NextResponse.json(result, { status: 400 });
      }

      return NextResponse.json(result);
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to process payout",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
