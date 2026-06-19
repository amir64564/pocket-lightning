// src/routes/settings.js
const express = require("express");
const router = express.Router();

const { requireAuth } = require("../auth");
const { getMintWallet, createMintTask, listMintTasks } = require("../store");

const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;

// POST /api/settings/save
// body: { contractAddress, quantity, scheduledTime, chain }
// Foundation layer only: this stores the task as 'pending'. Part 2 (the
// mint engine) is what actually reads the contract, schedules, and executes.
router.post("/save", requireAuth, (req, res) => {
  const { contractAddress, quantity, scheduledTime, chain } = req.body;

  if (!contractAddress || !ADDRESS_RE.test(contractAddress)) {
    return res.status(400).json({ error: "Invalid contract address" });
  }
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
    return res.status(400).json({ error: "Quantity must be a whole number between 1 and 50" });
  }

  const mintWallet = getMintWallet(req.userId);
  if (!mintWallet) {
    return res.status(400).json({ error: "Create your mint wallet before scheduling a task" });
  }

  const task = createMintTask(req.userId, {
    mintWalletId: mintWallet.id,
    contractAddress,
    quantity: qty,
    chain: chain || "ethereum",
    scheduledTime: scheduledTime || null,
  });

  res.json({ task });
});

router.get("/tasks", requireAuth, (req, res) => {
  res.json({ tasks: listMintTasks(req.userId) });
});

module.exports = router;
