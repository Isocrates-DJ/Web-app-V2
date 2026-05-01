import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

const ROOT = process.cwd();

const FILE_MAP: Record<string, { file: string; downloadName: string }> = {
  strategy: {
    file: join(ROOT, "ELEVIQ-STRATEGY-MASTER.tsx"),
    downloadName: "ELEVIQ-STRATEGY-MASTER.tsx",
  },
  roadmap: {
    file: join(ROOT, "ELEVIQ-ROADMAP-IMPORT.tsx"),
    downloadName: "ELEVIQ-ROADMAP-IMPORT.tsx",
  },
};

export async function GET(
  _request: Request,
  { params }: { params: { kind: string } },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const kind = params.kind?.toLowerCase();
  const entry = FILE_MAP[kind];
  if (!entry) {
    return NextResponse.json({ error: "Unknown template kind. Use strategy or roadmap." }, { status: 404 });
  }

  try {
    const contents = await readFile(entry.file, "utf-8");
    return new NextResponse(contents, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${entry.downloadName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Template file not found. Run roadmap generator first." }, { status: 404 });
  }
}

