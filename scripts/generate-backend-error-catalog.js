/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const ADMIN_PANEL_ROOT = path.resolve(__dirname, "..");

const TARGET_DIR = path.join(ADMIN_PANEL_ROOT, "src", "lib", "i18n");
const GENERATED_CODES_TS = path.join(TARGET_DIR, "backend-error-codes.generated.ts");
const MISSING_RU_JSON = path.join(TARGET_DIR, "backend-error-ru.missing.json");
const RU_MAP_TS = path.join(TARGET_DIR, "backend-error-ru.ts");

// Keep this catalog strictly scoped to Auth + Guard (+ Gateway proxy controllers for those services).
const SCAN_PATHS = [
  // Auth
  path.join(REPO_ROOT, "RPlus.Kernel", "src", "RPlus.Kernel.Auth", "src", "RPlus.Auth.Application"),
  path.join(REPO_ROOT, "RPlus.Kernel", "src", "RPlus.Kernel.Auth", "src", "RPlus.Auth.API"),
  path.join(REPO_ROOT, "RPlus.Kernel", "src", "RPlus.Kernel.Auth", "src", "RPlus.Auth.Infrastructure"),

  // Guard
  path.join(REPO_ROOT, "RPlus.Kernel", "src", "RPlus.Kernel.Guard", "src", "RPlus.Kernel.Guard.Application"),
  path.join(REPO_ROOT, "RPlus.Kernel", "src", "RPlus.Kernel.Guard", "src", "RPlus.Kernel.Guard.API"),
  path.join(REPO_ROOT, "RPlus.Kernel", "src", "RPlus.Kernel.Guard", "src", "RPlus.Kernel.Guard.Infrastructure"),

  // Gateway proxy controllers for Auth/Guard
  path.join(
    REPO_ROOT,
    "RPlus.Kernel",
    "src",
    "RPlus.Kernel.Gateway",
    "src",
    "RPlus.Gateway.API",
    "Controllers",
    "AuthGatewayController.cs",
  ),
  path.join(
    REPO_ROOT,
    "RPlus.Kernel",
    "src",
    "RPlus.Kernel.Gateway",
    "src",
    "RPlus.Gateway.API",
    "Controllers",
    "GuardGatewayController.cs",
  ),

  // Contracts
  path.join(REPO_ROOT, "RPlusGrpc", "Protos", "auth.proto"),
  path.join(REPO_ROOT, "RPlusGrpc", "Protos", "guard.proto"),
  path.join(REPO_ROOT, "RPlus.SDK", "RPlus.SDK.Auth", "Enums", "OtpVerifyStatus.cs"),
];

const IGNORE_DIRS = new Set([
  "bin",
  "obj",
  "node_modules",
  ".git",
  "Recovery",
  "smoke_test_results",
]);

const ALLOWED_EXTENSIONS = new Set([".cs", ".proto"]);

function* walkFiles(rootDir) {
  if (!fs.existsSync(rootDir)) return;
  const stack = [rootDir];
  while (stack.length) {
    const current = stack.pop();
    let stat;
    try {
      stat = fs.statSync(current);
    } catch {
      continue;
    }
    if (stat.isDirectory()) {
      const base = path.basename(current);
      if (IGNORE_DIRS.has(base)) continue;
      let entries;
      try {
        entries = fs.readdirSync(current, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        stack.push(path.join(current, entry.name));
      }
      continue;
    }
    if (stat.isFile()) {
      const ext = path.extname(current).toLowerCase();
      if (ALLOWED_EXTENSIONS.has(ext)) yield current;
    }
  }
}

function extractOtpVerifyStatusEnum(sourceText) {
  const enumStart = sourceText.indexOf("enum OtpVerifyStatus");
  if (enumStart < 0) return [];
  const braceOpen = sourceText.indexOf("{", enumStart);
  const braceClose = sourceText.indexOf("}", braceOpen);
  if (braceOpen < 0 || braceClose < 0) return [];
  const body = sourceText.slice(braceOpen + 1, braceClose);
  return body
    .split(/[\r\n,]+/g)
    .map((s) => s.trim())
    .filter((s) => s && /^[A-Za-z_][A-Za-z0-9_]*$/.test(s));
}

function extractStringErrorCodes(sourceText) {
  const codes = new Set();

  // error = "code"
  for (const match of sourceText.matchAll(/\berror\s*=\s*"([^"]+)"/g)) {
    codes.add(match[1].trim());
  }

  // ErrorCode: "code"
  for (const match of sourceText.matchAll(/\bErrorCode\s*:\s*"([^"]+)"/g)) {
    codes.add(match[1].trim());
  }

  // new SomethingResponse(..., "code")  or  return new SomethingResponse(..., "code")
  for (const match of sourceText.matchAll(/\bnew\s+\w+Response\s*\([^)]*?"([a-z0-9_]+)"\s*[),]/gi)) {
    codes.add(match[1]);
  }

  // new PowVerifyResult(false, "code", ...)
  for (const match of sourceText.matchAll(/\bnew\s+\w+\s*\([^)]*?"([a-z0-9_]+)"\s*[),]/gi)) {
    const candidate = match[1];
    // filter to typical error-code shapes to avoid pulling unrelated strings
    if (/^[a-z][a-z0-9_]{2,}$/.test(candidate)) {
      if (
        candidate.startsWith("pow_") ||
        candidate.startsWith("otp_") ||
        candidate.endsWith("_failed") ||
        candidate.endsWith("_exceeded") ||
        candidate.endsWith("_invalid") ||
        candidate.endsWith("_required") ||
        candidate.includes("token") ||
        candidate.includes("session") ||
        candidate.includes("user_") ||
        candidate.includes("device_") ||
        candidate.includes("rate_limit") ||
        candidate.startsWith("upstream_") ||
        candidate === "invalid_request" ||
        candidate === "internal_error" ||
        candidate === "unauthorized" ||
        candidate === "forbidden" ||
        candidate === "not_found"
      ) {
        codes.add(candidate);
      }
    }
  }

  // "TokenResponse.Error = result.Status.ToString()" -> OtpVerifyStatus strings are PascalCase, handled separately.
  // Direct mappings in AuthController (snake_case)
  for (const match of sourceText.matchAll(/\berror\s*=\s*"([a-z0-9_]+)"/g)) {
    codes.add(match[1]);
  }

  return Array.from(codes);
}

function loadRuMapKeys() {
  if (!fs.existsSync(RU_MAP_TS)) return new Set();
  const text = fs.readFileSync(RU_MAP_TS, "utf8");
  const keys = new Set();
  for (const match of text.matchAll(/"([^"]+)"\s*:/g)) keys.add(match[1]);
  for (const match of text.matchAll(/'([^']+)'\s*:/g)) keys.add(match[1]);
  return keys;
}

function ensureRuMapFileExists() {
  if (fs.existsSync(RU_MAP_TS)) return;
  fs.mkdirSync(TARGET_DIR, { recursive: true });
  fs.writeFileSync(
    RU_MAP_TS,
    `// Add Russian translations here. This file is NOT overwritten.\n` +
      `// Run: npm run gen:errors  -> it will write backend-error-ru.missing.json with new keys.\n` +
      `\n` +
      `export const backendErrorRu: Record<string, string> = {\n` +
      `  // "invalid_request": "Некорректный запрос",\n` +
      `};\n`,
    "utf8",
  );
}

function generate() {
  const codes = new Set();
  const otpStatuses = new Set();

  for (const scanPath of SCAN_PATHS) {
    const stat = fs.existsSync(scanPath) ? fs.statSync(scanPath) : null;
    const files = [];

    if (stat?.isFile()) files.push(scanPath);
    else if (stat?.isDirectory()) {
      for (const filePath of walkFiles(scanPath)) files.push(filePath);
    } else {
      continue;
    }

    for (const filePath of files) {
      let text;
      try {
        text = fs.readFileSync(filePath, "utf8");
      } catch {
        continue;
      }

      if (filePath.endsWith(path.join("OtpVerifyStatus.cs"))) {
        for (const status of extractOtpVerifyStatusEnum(text)) otpStatuses.add(status);
      }

      for (const code of extractStringErrorCodes(text)) codes.add(code);
    }
  }

  // Always include gateway-level baseline errors we rely on.
  for (const base of [
    "invalid_request",
    "internal_error",
    "unauthorized",
    "forbidden",
    "not_found",
    "upstream_unavailable",
    "upstream_timeout",
    "upstream_error",
  ]) {
    codes.add(base);
  }

  const sortedCodes = Array.from(codes).sort((a, b) => a.localeCompare(b));
  const sortedOtp = Array.from(otpStatuses).sort((a, b) => a.localeCompare(b));

  fs.mkdirSync(TARGET_DIR, { recursive: true });

  const ts =
    `// AUTO-GENERATED. Do not edit.\n` +
    `// Generated by scripts/generate-backend-error-catalog.js\n\n` +
    `export const BACKEND_ERROR_CODES = ${JSON.stringify(sortedCodes, null, 2)} as const;\n` +
    `export type BackendErrorCode = (typeof BACKEND_ERROR_CODES)[number];\n\n` +
    `export const OTP_VERIFY_STATUS = ${JSON.stringify(sortedOtp, null, 2)} as const;\n` +
    `export type OtpVerifyStatus = (typeof OTP_VERIFY_STATUS)[number];\n`;

  fs.writeFileSync(GENERATED_CODES_TS, ts, "utf8");

  ensureRuMapFileExists();
  const ruKeys = loadRuMapKeys();

  const missing = {
    generatedAt: new Date().toISOString(),
    missing: sortedCodes.filter((c) => !ruKeys.has(c)),
    missingOtpVerifyStatus: sortedOtp.filter((c) => !ruKeys.has(c)),
  };

  fs.writeFileSync(MISSING_RU_JSON, JSON.stringify(missing, null, 2), "utf8");

  console.log(`[gen:errors] codes: ${sortedCodes.length}`);
  console.log(`[gen:errors] otpStatus: ${sortedOtp.length}`);
  console.log(`[gen:errors] wrote: ${path.relative(ADMIN_PANEL_ROOT, GENERATED_CODES_TS)}`);
  console.log(`[gen:errors] wrote: ${path.relative(ADMIN_PANEL_ROOT, MISSING_RU_JSON)}`);
  console.log(`[gen:errors] ru map: ${path.relative(ADMIN_PANEL_ROOT, RU_MAP_TS)}`);
}

generate();
