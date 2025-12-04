import { redeemCode, isAPIConfigured, getMode } from "@/lib/rewarble";
import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";

const SingleRedeemSchema = z.object({
  code: z.string().min(1, "Code is required"),
});

const BulkRedeemSchema = z.object({
  codes: z.array(z.string().min(1)).min(1, "At least one code is required"),
});

/**
 * POST /api/redeem
 * Redeem a single code or multiple codes
 */
export async function POST(req: NextRequest) {
  try {
    // Check if API is configured
    if (!isAPIConfigured()) {
      return NextResponse.json(
        { error: "Rewarble API is not configured. Please set REWARBLE_API_KEY and REWARBLE_API_BASE in environment variables." },
        { status: 500 }
      );
    }

    const body = await req.json();

    // Check if it's a single code or bulk operation
    if ("code" in body) {
      // Single code redemption
      const { code } = SingleRedeemSchema.parse(body);
      const result = await redeemCode(code);

      return NextResponse.json(result);
    } else if ("codes" in body) {
      // Bulk redemption
      const { codes } = BulkRedeemSchema.parse(body);

      // Remove duplicates and empty strings
      const uniqueCodes = [...new Set(codes.filter((c) => c.trim() !== ""))];

      if (uniqueCodes.length === 0) {
        return NextResponse.json(
          { error: "No valid codes provided" },
          { status: 400 }
        );
      }

      // Process codes one by one (frontend will handle this via multiple requests for progress tracking)
      const results = await Promise.all(
        uniqueCodes.map((code) => redeemCode(code))
      );

      const summary = {
        total: results.length,
        successful: results.filter((r) => r.success).length,
        failed: results.filter((r) => !r.success).length,
        mode: getMode(),
      };

      return NextResponse.json({
        summary,
        results,
      });
    } else {
      return NextResponse.json(
        { error: "Invalid request body. Provide either 'code' or 'codes'." },
        { status: 400 }
      );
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
        error: "Internal server error",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/redeem
 * Get API status and configuration info
 */
export async function GET() {
  return NextResponse.json({
    configured: isAPIConfigured(),
    mode: getMode(),
    message: isAPIConfigured()
      ? "Rewarble API is configured and ready"
      : "Rewarble API is not configured. Please set environment variables.",
  });
}
