// src/routes/user.js
const express = require("express");
const router = express.Router();

const { requireAuth } = require("../auth");
const { findUserById, getOwnerWallet, getMintWallet, listMintTasks } = require("../store");

// GET /api/user/profile
router.get("/profile", requireAuth, (req, res) => {
  const user = findUserById(req.userId);
  if (!user) return res.status(404).json({ error: "User not found" });

  const ownerWallet = getOwnerWallet(user.id);
  const mintWallet = getMintWallet(user.id);
  const tasks = listMintTasks(user.id);

  res.json({
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatar_url },
    ownerWallet: ownerWallet ? { address: ownerWallet.address, network: ownerWallet.network } : null,
    // Address only — the encrypted private key never leaves the server.
    mintWallet: mintWallet ? { address: mintWallet.address, label: mintWallet.label } : null,
    tasks,
  });
});

module.exports = router;
