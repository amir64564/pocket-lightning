// server.js
require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

const authRoutes = require("./src/routes/auth");
const userRoutes = require("./src/routes/user");
const walletRoutes = require("./src/routes/wallet");
const settingsRoutes = require("./src/routes/settings");

const REQUIRED_ENV = ["JWT_SECRET", "GOOGLE_CLIENT_ID", "MINT_WALLET_MASTER_KEY"];
const missing = REQUIRED_ENV.filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  console.error("Copy .env.example to .env and fill these in before starting the server.");
  process.exit(1);
}

const app = express();

app.use(express.json());
app.use(cookieParser());

// Exposes only the public Google client ID to the frontend, generated at
// request time so the static HTML/JS never needs a build step.
app.get("/js/config.js", (req, res) => {
  res.type("application/javascript");
  res.send(`window.GOOGLE_CLIENT_ID = ${JSON.stringify(process.env.GOOGLE_CLIENT_ID)};`);
});

app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/settings", settingsRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Pocket Lightning running at http://localhost:${PORT}`);
});
