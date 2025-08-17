import { NextResponse } from "next/server";
import { getCurrentUser } from "@/database/queries";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ points: 0 }, { status: 401 });
    }

    return NextResponse.json({ points: user.points });
  } catch (error) {
    console.error("Failed to fetch user points:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
