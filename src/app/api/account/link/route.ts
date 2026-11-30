import { NextResponse } from "next/server";
import { z } from "zod";
import { sameOrigin } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/service";
import { deviceHash } from "@/lib/usage/limit";

export const runtime = "nodejs";

const body = z.object({ deviceId: z.string().uuid() });

/**
 * POST /api/account/link — links the extension's device to the signed-in
 * account (page /connect). Only the HMAC of the device id is stored (0002).
 */
export async function POST(req: Request) {
  if (!(await sameOrigin(req))) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const supabase = await createClient();
  const service = serviceClient();
  if (!supabase || !service) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let parsed;
  try {
    parsed = body.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const hash = deviceHash(parsed.data.deviceId);
  if (!hash) return NextResponse.json({ error: "unavailable" }, { status: 503 });

  const { data: devices, error } = await service.rpc("anzeigencheck_link_device", {
    p_user_id: data.user.id,
    p_device_hash: hash,
  });
  if (error) {
    const limit = error.message.includes("device_limit");
    return NextResponse.json({ error: limit ? "device_limit" : "unavailable" }, { status: limit ? 409 : 503 });
  }
  return NextResponse.json({ devices }, { headers: { "Cache-Control": "no-store" } });
}
