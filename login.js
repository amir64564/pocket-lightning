// public/js/login.js

function showBanner(message, kind) {
  const el = document.getElementById("banner");
  el.className = `banner ${kind || ""}`;
  el.textContent = message;
}

async function handleCredentialResponse(response) {
  try {
    const res = await fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential: response.credential }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Sign-in failed");
    }
    window.location.href = "/dashboard.html";
  } catch (err) {
    showBanner(err.message, "error");
  }
}

window.addEventListener("load", () => {
  if (!window.GOOGLE_CLIENT_ID || window.GOOGLE_CLIENT_ID.includes("your-client-id")) {
    showBanner("Set GOOGLE_CLIENT_ID in your .env to enable sign-in.", "error");
    return;
  }
  google.accounts.id.initialize({
    client_id: window.GOOGLE_CLIENT_ID,
    callback: handleCredentialResponse,
  });
  google.accounts.id.renderButton(document.getElementById("google-signin-button"), {
    theme: "filled_black",
    size: "large",
    shape: "pill",
    text: "continue_with",
  });
});
