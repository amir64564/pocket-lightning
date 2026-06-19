// src/store.js
// All SQL lives here so routes stay readable and queries aren't duplicated.

const { v4: uuid } = require("uuid");
const db = require("./db");

// --- users ---------------------------------------------------------------

function findUserByGoogleId(googleId) {
  return db.prepare("SELECT * FROM users WHERE google_id = ?").get(googleId);
}

function findUserById(id) {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id);
}

function createUser({ googleId, email, name, avatarUrl }) {
  const id = uuid();
  db.prepare(
    `INSERT INTO users (id, google_id, email, name, avatar_url) VALUES (?, ?, ?, ?, ?)`
  ).run(id, googleId, email, name, avatarUrl);
  return findUserById(id);
}

function findOrCreateUser(googleProfile) {
  const existing = findUserByGoogleId(googleProfile.googleId);
  if (existing) return existing;
  return createUser(googleProfile);
}

// --- owner wallet (display / verification only, never holds a key here) -

function upsertOwnerWallet(userId, address, network) {
  const existing = db.prepare("SELECT * FROM owner_wallets WHERE user_id = ?").get(userId);
  if (existing) {
    db.prepare(
      "UPDATE owner_wallets SET address = ?, network = ?, connected_at = datetime('now') WHERE user_id = ?"
    ).run(address, network, userId);
  } else {
    db.prepare(
      "INSERT INTO owner_wallets (id, user_id, address, network) VALUES (?, ?, ?, ?)"
    ).run(uuid(), userId, address, network);
  }
  return db.prepare("SELECT * FROM owner_wallets WHERE user_id = ?").get(userId);
}

function getOwnerWallet(userId) {
  return db.prepare("SELECT * FROM owner_wallets WHERE user_id = ?").get(userId);
}

// --- mint wallet (hybrid model: dedicated, encrypted key) ----------------

function getMintWallet(userId) {
  return db.prepare("SELECT * FROM mint_wallets WHERE user_id = ?").get(userId);
}

function createMintWallet(userId, address, encryptedPrivateKey) {
  const id = uuid();
  db.prepare(
    "INSERT INTO mint_wallets (id, user_id, address, encrypted_private_key) VALUES (?, ?, ?, ?)"
  ).run(id, userId, address, encryptedPrivateKey);
  return getMintWallet(userId);
}

// --- mint tasks ------------------------------------------------------------

function createMintTask(userId, { mintWalletId, contractAddress, quantity, chain, scheduledTime }) {
  const id = uuid();
  db.prepare(
    `INSERT INTO mint_tasks (id, user_id, mint_wallet_id, contract_address, quantity, chain, scheduled_time, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`
  ).run(id, userId, mintWalletId || null, contractAddress, quantity, chain, scheduledTime || null);
  return db.prepare("SELECT * FROM mint_tasks WHERE id = ?").get(id);
}

function listMintTasks(userId) {
  return db
    .prepare("SELECT * FROM mint_tasks WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
    .all(userId);
}

module.exports = {
  findUserByGoogleId,
  findUserById,
  createUser,
  findOrCreateUser,
  upsertOwnerWallet,
  getOwnerWallet,
  getMintWallet,
  createMintWallet,
  createMintTask,
  listMintTasks,
};
