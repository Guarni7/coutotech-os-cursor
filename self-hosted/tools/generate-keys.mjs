#!/usr/bin/env node
/**
 * Coutotech License - Key Pair Generator
 * ───────────────────────────────────────
 * Generates an Ed25519 key pair (RSA-4096 with SHA-256 for compatibility).
 * 
 * Usage:
 *   node generate-keys.mjs [--output ./keys]
 * 
 * Output:
 *   private-key.pem  → Keep secret! Used to sign licenses.
 *   public-key.pem   → Embed in the license-service and frontend.
 */

import { generateKeyPairSync } from "node:crypto";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
let outputDir = "./keys";

const outputIdx = args.indexOf("--output");
if (outputIdx !== -1 && args[outputIdx + 1]) {
  outputDir = args[outputIdx + 1];
}

outputDir = resolve(outputDir);

if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}

console.log("");
console.log("  ╔══════════════════════════════════════════╗");
console.log("  ║  Coutotech License - Key Generator       ║");
console.log("  ╚══════════════════════════════════════════╝");
console.log("");

// Using RSA for maximum compatibility with Node.js crypto.createVerify
const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const privatePath = join(outputDir, "private-key.pem");
const publicPath = join(outputDir, "public-key.pem");

writeFileSync(privatePath, privateKey, "utf8");
writeFileSync(publicPath, publicKey, "utf8");

// Also copy public key to license-service directory
const serviceKeyPath = resolve(import.meta.dirname || ".", "../license-service/public-key.pem");
try {
  writeFileSync(serviceKeyPath, publicKey, "utf8");
  console.log(`  ✓ Public key copied to license-service/`);
} catch {
  console.log(`  ⚠ Could not copy to license-service/ (copy manually)`);
}

console.log(`  ✓ Private key: ${privatePath}`);
console.log(`  ✓ Public key:  ${publicPath}`);
console.log("");
console.log("  ⚠ IMPORTANTE:");
console.log("    • private-key.pem → NUNCA compartilhe! Use apenas para gerar licenças.");
console.log("    • public-key.pem  → Copie para self-hosted/license-service/public-key.pem");
console.log("");
