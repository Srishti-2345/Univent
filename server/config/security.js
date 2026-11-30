const DEFAULT_DEV_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"];

const parseAllowedOrigins = (rawOrigins = process.env.CORS_ORIGIN) => {
  if (typeof rawOrigins === "string" && rawOrigins.trim()) {
    return rawOrigins
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
  return process.env.NODE_ENV === "production" ? [] : DEFAULT_DEV_ORIGINS;
};

const validateSecurityEnv = () => {
  const jwtSecret = process.env.JWT_SECRET;
  if (typeof jwtSecret !== "string" || !jwtSecret.trim()) {
    throw new Error("JWT_SECRET environment variable is required");
  }
  if (process.env.NODE_ENV === "production" && jwtSecret.trim().length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production");
  }
  if (process.env.NODE_ENV === "production" && parseAllowedOrigins().length === 0) {
    throw new Error("CORS_ORIGIN environment variable is required in production");
  }
};

const buildCorsOptions = (rawOrigins = process.env.CORS_ORIGIN) => {
  const allowedOrigins = parseAllowedOrigins(rawOrigins);

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error("Origin not allowed by CORS");
      corsError.status = 403;
      return callback(corsError);
    },
    credentials: true,
  };
};

export { parseAllowedOrigins, validateSecurityEnv, buildCorsOptions };
