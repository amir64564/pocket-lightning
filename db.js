// src/db.js
// Single-file SQLite database. No external DB server needed — keeps the
// foundation layer self-contained and easy to run on any machine.

const path = require("path");
const Database = require("better-sqlite3");

const DB_PATH = path.join(__dirname, "..", "data", "pocket-lightning.db");

const fs = require("fs");
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    google_id   TEXT UNIQUE NOT NULL,
    email       TEXT NOT NULL,
    name        TEXT,
    avatar_url  TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- The wallet a user connects via MetaMask/WalletConnect for identity and
  -- portfolio display. The platform never has access to its private key.
  CREATE TABLE IF NOT EXISTS owner_wallets (
    id            TEXT PRIMARY KEY,
    user_id       TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    address       TEXT NOT NULL,
    network       TEXT NOT NULL DEFAULT 'ethereum',
    connected_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- The small, dedicated wallet the platform generates per user so the bot
  -- can sign mint transactions automatically (the "hybrid" model). The user
  -- funds this wallet themselves with only what's needed for minting — it
  -- is never the user's main wallet. The private key is encrypted at rest.
  CREATE TABLE IF NOT EXISTS mint_wallets (
    id                      TEXT PRIMARY KEY,
    user_id                 TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    address                 TEXT NOT NULL,
    encrypted_private_key   TEXT NOT NULL,
    label                   TEXT NOT NULL DEFAULT 'Mint Wallet',
    created_at              TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS mint_tasks (
    id                TEXT PRIMARY KEY,
    user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mint_wallet_id    TEXT REFERENCES mint_wallets(id),
    contract_address  TEXT NOT NULL,
    quantity          INTEGER NOT NULL,
    chain             TEXT NOT NULL DEFAULT 'ethereum',
    scheduled_time    TEXT,
    status            TEXT NOT NULL DEFAULT 'pending',
    created_at        TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

module.exports = db;
