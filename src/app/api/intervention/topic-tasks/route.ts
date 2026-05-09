import { NextResponse } from "next/server";
import { topicTaskCatalogN5 } from "@/lib/topicTaskCatalog";

export async function GET() {
  return NextResponse.json({
    subjectCode: "n5",
    tasks: topicTaskCatalogN5,
  });
}

