// public/js/app.js

function showBanner(message, kind) {
  const el = document.getElementById("banner");
  if (!message) {
    el.className = "";
    el.textContent = "";
    return;
  }
  el.className = `banner ${kind || ""}`;
  el.textContent = message;
}

function shortAddr(addr) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

// --- live precision clock — the product's whole promise is exact timing --
function tickClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  document.getElementById("clock-readout").textContent = `${hh}:${mm}:${ss}.${ms}`;
}
setInterval(tickClock, 50);
tickClock();

// --- profile load ----------------------------------------------------

async function loadProfile() {
  const res = await fetch("/api/user/profile");
  if (res.status === 401) {
    window.location.href = "/index.html";
    return null;
  }
  const data = await res.json();
  renderProfile(data);
  return data;
}

function renderProfile(data) {
  const chip = document.getElementById("user-chip");
  chip.innerHTML = "";
  if (data.user.avatarUrl) {
    const img = document.createElement("img");
    img.src = data.user.avatarUrl;
    chip.appendChild(img);
  }
  const span = document.createElement("span");
  span.textContent = data.user.name;
  chip.appendChild(span);
  const logout = document.createElement("button");
  logout.className = "logout-btn";
  logout.textContent = "Sign out";
  logout.onclick = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/index.html";
  };
  chip.appendChild(logout);

  // owner wallet
  const ownerDot = document.querySelector("#owner-status .status-dot");
  const ownerText = document.getElementById("owner-status-text");
  const ownerAddr = document.getElementById("owner-address");
  if (data.ownerWallet) {
    ownerDot.classList.add("connected");
    ownerText.textContent = `Connected · ${data.ownerWallet.network}`;
    ownerAddr.textContent = data.ownerWallet.address;
  } else {
    ownerText.textContent = "Not connected";
    ownerAddr.textContent = "";
  }

  // mint wallet
  const mintDot = document.querySelector("#mint-status .status-dot");
  const mintText = document.getElementById("mint-status-text");
  const mintAddr = document.getElementById("mint-address");
  const createBtn = document.getElementById("create-mint-wallet-btn");
  if (data.mintWallet) {
    mintDot.classList.add("connected");
    mintText.textContent = "Ready";
    mintAddr.textContent = data.mintWallet.address;
    createBtn.textContent = "Mint Wallet Created";
    createBtn.disabled = true;
  } else {
    mintDot.classList.add("warn");
    mintText.textContent = "Not created";
  }

  renderTasks(data.tasks || []);
}

function renderTasks(tasks) {
  const list = document.getElementById("task-list");
  if (!tasks.length) {
    list.innerHTML = '<div class="empty-state">No mint tasks yet.</div>';
    return;
  }
  list.innerHTML = "";
  for (const task of tasks) {
    const row = document.createElement("div");
    row.className = "task-row";
    row.innerHTML = `
      <span class="addr">${shortAddr(task.contract_address)} · qty ${task.quantity} · ${task.chain}</span>
      <span class="pill ${task.status}">${task.status}</span>
    `;
    list.appendChild(row);
  }
}

// --- owner wallet connect (MetaMask / injected provider) -----------------

document.getElementById("connect-wallet-btn").addEventListener("click", async () => {
  if (!window.ethereum) {
    showBanner("No wallet extension found. Install MetaMask to connect.", "error");
    return;
  }
  try {
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    const chainIdHex = await window.ethereum.request({ method: "eth_chainId" });
    const network = chainIdHex === "0x1" ? "ethereum" : chainIdHex;

    const res = await fetch("/api/wallet/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: accounts[0], network }),
    });
    if (!res.ok) throw new Error((await res.json()).error);
    showBanner("Wallet connected.", "success");
    loadProfile();
  } catch (err) {
    showBanner(err.message || "Could not connect wallet", "error");
  }
});

// --- mint wallet creation (hybrid model) ----------------------------------

document.getElementById("create-mint-wallet-btn").addEventListener("click", async () => {
  try {
    const res = await fetch("/api/wallet/mint-wallet/create", { method: "POST" });
    if (!res.ok) throw new Error((await res.json()).error);
    const data = await res.json();
    showBanner(data.notice || "Mint wallet created.", "success");
    loadProfile();
  } catch (err) {
    showBanner(err.message || "Could not create mint wallet", "error");
  }
});

// --- mint task form --------------------------------------------------

document.getElementById("task-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const body = {
    contractAddress: form.contractAddress.value.trim(),
    quantity: Number(form.quantity.value),
    chain: form.chain.value,
    scheduledTime: form.scheduledTime.value || null,
  };
  try {
    const res = await fetch("/api/settings/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error((await res.json()).error);
    showBanner("Mint task saved.", "success");
    form.reset();
    form.quantity.value = 1;
    loadProfile();
  } catch (err) {
    showBanner(err.message || "Could not save mint task", "error");
  }
});

loadProfile();
