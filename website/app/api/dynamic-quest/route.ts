import { generateQuestForUser } from "@/lib/quest";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const quest = await generateQuestForUser();

    if ("needsNewBook" in quest) {
      return NextResponse.json({ needsNewBook: true });
    }

    return NextResponse.json(quest);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to generate quest" }, { status: 500 });
  }
}
