import { NextRequest } from "next/server";
import { getApiMeta, isSameOriginWrite, jsonError, jsonOk } from "@/lib/apiRuntime";
import { checkRateLimit } from "@/lib/rateLimit";
import { evaluateComptiaModuleThree } from "@/lib/comptiaModuleThree";
export async function POST(request:NextRequest){const meta=getApiMeta(request);if(!isSameOriginWrite(request))return jsonError(request,meta,403,"csrf_origin_rejected");const rate=checkRateLimit(request,"comptia:module-three:post",20,60_000);if(!rate.allowed)return jsonError(request,meta,429,"rate_limited",{retryAfterSeconds:rate.retryAfterSeconds});const body=await request.json() as {scenarioId?:string;selectedId?:string};if(!body.scenarioId||!body.selectedId)return jsonError(request,meta,400,"scenarioId and selectedId are required");const result=evaluateComptiaModuleThree({scenarioId:body.scenarioId,selectedId:body.selectedId});if(!result)return jsonError(request,meta,400,"unknown_scenario");return jsonOk({...result,integrityTag:`M03-${meta.requestId.slice(-8)}-${Date.now().toString(36)}`,integrityNotice:"Practice telemetry only; it is not a secure examination record."},request,meta);}

