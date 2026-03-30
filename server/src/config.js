import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || "replace_with_strong_secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  aiProvider: process.env.AI_PROVIDER || "mock",
  nvidiaApiKey: process.env.NVIDIA_API_KEY || "",
  nimModel: process.env.NIM_MODEL || "meta/llama3-70b-instruct",
  nimBaseUrl: process.env.NIM_BASE_URL || "https://integrate.api.nvidia.com/v1",
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS || 20000),
  aiDebug: String(process.env.AI_DEBUG || "").toLowerCase() === "true"
};
