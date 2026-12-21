// Explicitly shadow .env.local so this preview cannot reach Square or Redis.
import { spawn } from "node:child_process";
const env = { ...process.env, SQUARE_ACCESS_TOKEN: "", SQUARE_ENVIRONMENT: "sandbox",
  NEXT_PUBLIC_SQUARE_APPLICATION_ID: "", SQUARE_ORDERING_STATIONS_URL: "",
  SQUARE_INSEAT_SECTIONS: "107,108,109,110,111", SQUARE_INSEAT_SLOT: "4",
  UPSTASH_REDIS_REST_URL: "", UPSTASH_REDIS_REST_TOKEN: "", KV_REST_API_URL: "", KV_REST_API_TOKEN: "",
  VERCEL: "", STAFF_PASSCODE: "", ORDER_PROMO_CODE: "" };
for (let i = 1; i <= 4; i++) env[`SQUARE_STAND_SLOT_${i}_LOCATION_ID`] = "";
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", process.env.PORT || "3017"], { env, stdio: "inherit" });
child.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
