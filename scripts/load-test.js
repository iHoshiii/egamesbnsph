// Run locally: k6 run -e BASE_URL=http://localhost:3000 scripts/load-test.js
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "20s", target: 20 },
    { duration: "40s", target: 50 },
    { duration: "20s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<800"],
  },
};

const BASE = __ENV.BASE_URL || "http://localhost:3000";

export default function runLoadTest() {
  const health = http.get(`${BASE}/api/health`);
  check(health, { "health 200": (r) => r.status === 200 });

  const market = http.get(`${BASE}/marketplace`);
  check(market, { "marketplace 200": (r) => r.status === 200 });

  const midmen = http.get(`${BASE}/midmen`);
  check(midmen, { "midmen 200": (r) => r.status === 200 });

  sleep(1);
}
