import { auth, assertAuthEnvironment } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

export async function GET(request: Request) {
  assertAuthEnvironment();
  return handlers.GET(request);
}

export async function POST(request: Request) {
  assertAuthEnvironment();
  return handlers.POST(request);
}
