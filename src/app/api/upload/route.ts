import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth";
import { ALLOWED_TYPES, MAX_BYTES, storeImage } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "no_file" }, { status: 400 });
  if (!ALLOWED_TYPES.includes(file.type)) return NextResponse.json({ error: "Unsupported image type" }, { status: 415 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Image must be under 6 MB" }, { status: 413 });
  const url = await storeImage(admin.tenant.slug, file);
  return NextResponse.json({ url });
}
