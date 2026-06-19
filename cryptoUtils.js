// src/cryptoUtils.js
// Encrypt / decrypt secrets (mint wallet private keys) at rest using
// AES-256-GCM. The master key lives outside the database (env var here;
// swap for a KMS-backed secret in production — see README "Security notes").

const crypto = require("crypto");

function getMasterKey() {
  const hex = process.env.MINT_WALLET_MASTER_KEY;
  if (!hex || hex.length !== 64) {
    throw new Error(
      "MINT_WALLET_MASTER_KEY must be set to a 64-character hex string (32 bytes). " +
        "Generate one with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\""
    );
  }
  return Buffer.from(hex, "hex");
}

// Returns a single string: iv:authTag:ciphertext (all hex), safe to store in a TEXT column.
function encryptSecret(plaintext) {
  const key = getMasterKey();
  const iv = crypto.randomBytes(12); // 96-bit IV, standard for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv.toString("hex"), authTag.toString("hex"), ciphertext.toString("hex")].join(":");
}

function decryptSecret(payload) {
  const key = getMasterKey();
  const [ivHex, authTagHex, ciphertextHex] = payload.split(":");
  if (!ivHex || !authTagHex || !ciphertextHex) {
    throw new Error("Malformed encrypted payload");
  }
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, "hex")),
    decipher.final(),
  ]);
  return plaintext.toString("utf8");
}

module.exports = { encryptSecret, decryptSecret };
