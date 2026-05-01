import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import JSZip from "jszip";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_DOCS_FREE = 3;
const MAX_DOCS_PRO = 10;
const MAX_EXTRACTED_CHARS = 12_000;

const ALLOWED_EXTS = [".pdf", ".docx", ".txt", ".md", ".tsx", ".skill"];

// MIME types are often missing or wrong for custom extensions — extension is the source of truth
const ALLOWED_MIME_PREFIX = ["text/", "application/pdf", "application/vnd.", "application/octet-stream", "application/zip", ""];

async function extractTextFromZip(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const textParts: string[] = [];

  const readableExts = [".md", ".txt", ".skill", ".tsx", ".ts", ".js", ".json"];
  const entries = Object.values(zip.files).filter(
    (f) => !f.dir && readableExts.some((e) => f.name.toLowerCase().endsWith(e)),
  );

  // Sort so SKILL.md / README come first
  entries.sort((a, b) => {
    const priority = (name: string) => (name.toLowerCase().includes("skill") || name.toLowerCase().includes("readme") ? 0 : 1);
    return priority(a.name) - priority(b.name);
  });

  for (const entry of entries) {
    const content = await entry.async("string");
    textParts.push(`### ${entry.name}\n\n${content.trim()}`);
  }

  return textParts.join("\n\n---\n\n").trim();
}

function looksLikeBinary(buffer: Buffer): boolean {
  // Scan first 512 bytes for null bytes — reliable indicator of binary content
  const sample = buffer.slice(0, 512);
  for (let i = 0; i < sample.length; i++) {
    if (sample[i] === 0) return true;
  }
  return false;
}

async function extractText(buffer: Buffer, mimeType: string, filename: string): Promise<string> {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));

  if (ext === ".pdf" || mimeType === "application/pdf") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse") as (buf: Buffer) => Promise<{ text: string }>;
    const result = await pdfParse(buffer);
    return result.text.trim();
  }

  if (ext === ".docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mammoth = require("mammoth") as { extractRawText: (opts: { buffer: Buffer }) => Promise<{ value: string }> };
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  }

  if (ext === ".skill") {
    // .skill files are ZIP archives — try ZIP first, fall back to plain text
    if (looksLikeBinary(buffer)) {
      return extractTextFromZip(buffer);
    }
    return buffer.toString("utf-8").trim();
  }

  // .txt, .md, .tsx, .ts — plain UTF-8 source text
  return buffer.toString("utf-8").trim();
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const docs = await prisma.businessDocument.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, filename: true, fileType: true, sizeBytes: true, createdAt: true },
  });

  return NextResponse.json({ documents: docs });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limit = user.isPro ? MAX_DOCS_PRO : MAX_DOCS_FREE;
  const count = await prisma.businessDocument.count({ where: { userId: user.id } });
  if (count >= limit) {
    return NextResponse.json(
      { error: `Document limit reached (${limit}). ${!user.isPro ? "Upgrade to Pro for up to 10 documents." : "Delete a document to free up space."}` },
      { status: 403 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf("."));
  if (!ALLOWED_EXTS.includes(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type. Allowed: PDF, DOCX, TXT, MD, TSX, SKILL` },
      { status: 400 },
    );
  }
  // Only reject clearly wrong MIME types — .skill and .tsx often arrive as octet-stream or empty
  const mimeOk = file.type === "" || ALLOWED_MIME_PREFIX.some((p) => file.type.startsWith(p));
  if (!mimeOk) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "File too large (max 5 MB)" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let extractedText: string;
  try {
    extractedText = await extractText(buffer, file.type, file.name);
  } catch {
    return NextResponse.json({ error: "Could not extract text from file. Make sure it is not encrypted or corrupt." }, { status: 422 });
  }

  if (!extractedText || extractedText.length < 10) {
    return NextResponse.json({ error: "File appears to be empty or contains no readable text." }, { status: 422 });
  }

  const truncated = extractedText.slice(0, MAX_EXTRACTED_CHARS);
  const fileType = ext.replace(".", "");

  const doc = await prisma.businessDocument.create({
    data: {
      userId: user.id,
      filename: file.name,
      fileType,
      extractedText: truncated,
      sizeBytes: file.size,
    },
    select: { id: true, filename: true, fileType: true, sizeBytes: true, createdAt: true },
  });

  return NextResponse.json({ document: doc }, { status: 201 });
}
