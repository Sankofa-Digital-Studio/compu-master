import { NextRequest } from "next/server";
import { getApiMeta, isSameOriginWrite, jsonError, jsonOk } from "@/lib/apiRuntime";
import { checkRateLimit } from "@/lib/rateLimit";
import { evaluateComptiaModuleTwo } from "@/lib/comptiaModuleTwo";

export async function POST(request: NextRequest) {
  const meta = getApiMeta(request);
  if (!isSameOriginWrite(request)) return jsonError(request, meta, 403, "csrf_origin_rejected");
  const rate = checkRateLimit(request, "comptia:module-two:post", 20, 60_000);
  if (!rate.allowed) return jsonError(request, meta, 429, "rate_limited", { retryAfterSeconds: rate.retryAfterSeconds });
  const body = await request.json() as { scenarioId?: string; selectedId?: string; rejectedId?: string };
  if (!body.scenarioId || !body.selectedId || !body.rejectedId) return jsonError(request, meta, 400, "scenarioId, selectedId, and rejectedId are required");
  const result = evaluateComptiaModuleTwo({ scenarioId: body.scenarioId, selectedId: body.selectedId, rejectedId: body.rejectedId });
  if (!result) return jsonError(request, meta, 400, "unknown_scenario");
  const integrityTag = `M02-${meta.requestId.slice(-8)}-${Date.now().toString(36)}`;
  return jsonOk({ ...result, integrityTag, integrityNotice: "Practice telemetry only; it is not a secure examination record." }, request, meta);
}

