// src/routes/auth.js
const express = require("express");
const router = express.Router();

const { verifyGoogleCredential, issueSessionCookie, clearSessionCookie } = require("../auth");
const { findOrCreateUser } = require("../store");

// POST /api/auth/google
// body: { credential }  <- the id_token from Google Identity Services on the frontend
router.post("/google", async (req, res) => {
  const { credential } = req.body;
  if (!credential) return res.status(400).json({ error: "Missing credential" });

  try {
    const profile = await verifyGoogleCredential(credential);
    const user = findOrCreateUser(profile);
    issueSessionCookie(res, user);
    res.json({
      user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatar_url },
    });
  } catch (err) {
    console.error("Google sign-in failed:", err.message);
    res.status(401).json({ error: "Google sign-in failed" });
  }
});

router.post("/logout", (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

module.exports = router;
