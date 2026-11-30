import assert from "node:assert/strict";
import test from "node:test";
import { buildCorsOptions, parseAllowedOrigins, validateSecurityEnv } from "../config/security.js";
import { createRateLimiter } from "../middleware/rateLimit.js";

test("validateSecurityEnv requires non-empty JWT_SECRET", () => {
  const prevSecret = process.env.JWT_SECRET;
  const prevNodeEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "development";
    process.env.JWT_SECRET = "";
    assert.throws(() => validateSecurityEnv(), /JWT_SECRET/);

    process.env.JWT_SECRET = "local-dev-secret";
    assert.doesNotThrow(() => validateSecurityEnv());
  } finally {
    process.env.JWT_SECRET = prevSecret;
    process.env.NODE_ENV = prevNodeEnv;
  }
});

test("validateSecurityEnv enforces strong JWT_SECRET and CORS_ORIGIN in production", () => {
  const prevSecret = process.env.JWT_SECRET;
  const prevNodeEnv = process.env.NODE_ENV;
  const prevCors = process.env.CORS_ORIGIN;
  try {
    process.env.NODE_ENV = "production";
    process.env.JWT_SECRET = "short";
    process.env.CORS_ORIGIN = "https://univent.example";
    assert.throws(() => validateSecurityEnv(), /at least 32/);

    process.env.JWT_SECRET = "a".repeat(32);
    process.env.CORS_ORIGIN = "";
    assert.throws(() => validateSecurityEnv(), /CORS_ORIGIN/);

    process.env.CORS_ORIGIN = "https://univent.example";
    assert.doesNotThrow(() => validateSecurityEnv());
  } finally {
    process.env.JWT_SECRET = prevSecret;
    process.env.NODE_ENV = prevNodeEnv;
    process.env.CORS_ORIGIN = prevCors;
  }
});

test("buildCorsOptions allows configured origins and blocks unlisted origins", () => {
  const origins = parseAllowedOrigins("https://app.univent.edu, https://admin.univent.edu");
  assert.deepEqual(origins, ["https://app.univent.edu", "https://admin.univent.edu"]);

  const corsOptions = buildCorsOptions("https://app.univent.edu");

  corsOptions.origin(undefined, (err, allowed) => {
    assert.equal(err, null);
    assert.equal(allowed, true);
  });

  corsOptions.origin("https://app.univent.edu", (err, allowed) => {
    assert.equal(err, null);
    assert.equal(allowed, true);
  });

  corsOptions.origin("https://evil.example", (err) => {
    assert.equal(err?.status, 403);
  });
});

test("createRateLimiter allows requests within limit and blocks excess with 429", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, message: "Too many" });
  const req = { ip: "127.0.0.1" };

  const makeRes = () => {
    const headers = {};
    return {
      statusCode: 200,
      body: null,
      headers,
      setHeader(k, v) { headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.body = payload; return this; },
    };
  };

  let nextCalls = 0;
  limiter(req, makeRes(), () => { nextCalls += 1; });
  limiter(req, makeRes(), () => { nextCalls += 1; });
  assert.equal(nextCalls, 2);

  const blockedRes = makeRes();
  limiter(req, blockedRes, () => { nextCalls += 1; });
  assert.equal(nextCalls, 2);
  assert.equal(blockedRes.statusCode, 429);
  assert.equal(blockedRes.body?.success, false);
  assert.ok(Number(blockedRes.headers["Retry-After"]) >= 1);
});
