import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import {
  getScriptUpload,
  getScriptUploadDirectory,
} from "@/lib/interventionStore";
import { getStudentAccessSession } from "@/lib/routeAuth";

type Context = {
  params: Promise<{ uploadId: string }>;
};

export async function GET(request: NextRequest, context: Context) {
  const studentSession = await getStudentAccessSession(request);
  if (!studentSession) {
    return NextResponse.json({ error: "student_access_required" }, { status: 401 });
  }

  const { uploadId } = await context.params;
  const upload = await getScriptUpload(uploadId);
  if (!upload) {
    return NextResponse.json({ error: "upload_not_found" }, { status: 404 });
  }

  if (
    upload.studentCode !== studentSession.studentCode ||
    upload.subjectCode !== studentSession.subjectCode
  ) {
    return NextResponse.json({ error: "upload_scope_mismatch" }, { status: 403 });
  }

  if (upload.externalUrl) {
    return NextResponse.redirect(upload.externalUrl, 302);
  }

  const root = getScriptUploadDirectory();
  const absolutePath = path.join(root, upload.relativePath);
  let bytes: Buffer;
  try {
    bytes = await readFile(absolutePath);
  } catch {
    return NextResponse.json({ error: "upload_file_missing" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": upload.mimeType || "application/octet-stream",
      "Cache-Control": "private, max-age=60",
      "Content-Disposition": `inline; filename="${encodeURIComponent(upload.originalFileName)}"`,
    },
  });
}
