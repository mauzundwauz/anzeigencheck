import { NextResponse } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const body = z.object({ id: z.string().uuid() });

/** DELETE /api/account/devices — removes one own device (0002 unlink_device, as the person). */
export async function DELETE(req: Request) {
  if (!(await sameOrigin(req))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  let parsed;
  try {
    parsed = body.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const { data, error } = await supabase.rpc("anzeigencheck_unlink_device", { p_id: parsed.data.id });
  if (error) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ removed: data === true });
}
