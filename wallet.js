// src/routes/wallet.js
const express = require("express");
const router = express.Router();
const { ethers } = require("ethers");

const { requireAuth } = require("../auth");
const { encryptSecret } = require("../cryptoUtils");
const { upsertOwnerWallet, getMintWallet, createMintWallet } = require("../store");

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

// POST /api/wallet/connect
// body: { address, network }
// This is the user's own wallet (MetaMask/WalletConnect). The platform only
// ever stores the public address here — never a key. It's for identity,
// balance display, and ownership verification, not for automated signing.
router.post("/connect", requireAuth, (req, res) => {
  const { address, network } = req.body;
  if (!address || !ADDRESS_RE.test(address)) {
    return res.status(400).json({ error: "Invalid wallet address" });
  }
  const wallet = upsertOwnerWallet(req.userId, address, network || "ethereum");
  res.json({ ownerWallet: { address: wallet.address, network: wallet.network } });
});

// POST /api/wallet/mint-wallet/create
// Generates the dedicated, server-signed "mint wallet" used for automated
// execution (the hybrid model). One per user for now — Part 3 adds true
// multi-wallet support. The raw private key is encrypted immediately and
// is never returned in any API response or logged.
router.post("/mint-wallet/create", requireAuth, (req, res) => {
  const existing = getMintWallet(req.userId);
  if (existing) {
    return res.json({ mintWallet: { address: existing.address, label: existing.label } });
  }

  const wallet = ethers.Wallet.createRandom();
  const encryptedPrivateKey = encryptSecret(wallet.privateKey);

  const saved = createMintWallet(req.userId, wallet.address, encryptedPrivateKey);

  res.json({
    mintWallet: { address: saved.address, label: saved.label },
    notice:
      "Save this address and send only what you need for minting. This wallet is separate from your main wallet.",
  });
});

module.exports = router;
