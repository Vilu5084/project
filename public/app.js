let selectedMode = "natural";
let lastResult = null;

const inputText = document.querySelector("#inputText");
const outputText = document.querySelector("#outputText");
const charCount = document.querySelector("#charCount");
const rewriteButton = document.querySelector("#rewriteButton");
const copyButton = document.querySelector("#copyButton");
const shareButton = document.querySelector("#shareButton");
const message = document.querySelector("#message");
const styleSample = document.querySelector("#styleSample");
const styleSampleCount = document.querySelector("#styleSampleCount");
const serverStatus = document.querySelector("#serverStatus");
const serverStatusText = document.querySelector("#serverStatusText");

function setServerStatus(state, label) {
  serverStatus.dataset.state = state;
  serverStatusText.textContent = label;
}

function setAvailableStatus(aiEnabled) {
  setServerStatus(
    aiEnabled ? "ai" : "demo",
    aiEnabled ? "Online · AI ready" : "Online · Demo mode",
  );
}

async function checkServerStatus() {
  if (!navigator.onLine) {
    setServerStatus("offline", "Server unavailable");
    return;
  }

  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    if (!response.ok) throw new Error("Health check failed.");

    const health = await response.json();
    if (health.status !== "ok" || typeof health.ai !== "boolean") {
      throw new Error("Invalid health check response.");
    }

    setAvailableStatus(health.ai);
  } catch {
    setServerStatus("offline", "Server unavailable");
  }
}

void checkServerStatus();
window.addEventListener("online", checkServerStatus);
window.addEventListener("offline", () => setServerStatus("offline", "Server unavailable"));

function resizeInputToContent() {
  inputText.style.height = "359px";
  inputText.style.height = `${Math.max(359, inputText.scrollHeight)}px`;
}

inputText.addEventListener("input", () => {
  charCount.textContent = `${inputText.value.length.toLocaleString("en-US")} / 10,000`;
  resizeInputToContent();
});

styleSample.addEventListener("input", () => {
  styleSampleCount.textContent = `${styleSample.value.length.toLocaleString("en-US")} / 3,000`;
});

document.querySelectorAll(".mode").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode").forEach((item) => {
      item.classList.remove("active");
      item.setAttribute("aria-checked", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-checked", "true");
    selectedMode = button.dataset.mode;
  });
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelectorAll(".panel").forEach((panel) => panel.classList.remove("active"));
    document.querySelector(`#${tab.dataset.panel}Panel`).classList.add("active");
  });
});

rewriteButton.addEventListener("click", async () => {
  const text = inputText.value.trim();
  message.textContent = "";
  message.style.color = "";
  if (!text) {
    message.textContent = "Please enter some text first.";
    inputText.focus();
    return;
  }

  rewriteButton.disabled = true;
  copyButton.disabled = true;
  shareButton.disabled = true;
  rewriteButton.querySelector("span:first-child").textContent = "Improving...";
  outputText.className = "output loading";
  outputText.textContent = "Finding the clearest expression...";

  try {
    const response = await fetch("/api/rewrite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        mode: selectedMode,
        tone: document.querySelector("#tone").value,
        styleSample: styleSample.value.trim(),
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || data.detail || "Unable to improve the text. Please try again.");

    lastResult = data;
    if (typeof data.aiPowered === "boolean") setAvailableStatus(data.aiPowered);
    outputText.className = "output";
    outputText.textContent = data.rewritten;
    outputText.scrollTop = 0;
    document.querySelector("#beforeText").textContent = data.original;
    document.querySelector("#afterText").textContent = data.rewritten;
    copyButton.disabled = false;
    shareButton.disabled = false;
    if (styleSample.value.trim()) {
      message.style.color = data.voiceMatched ? "#76e4e6" : "#f2c879";
      message.textContent = data.voiceMatched
        ? "Your writing sample guided this rewrite. It is not included in share links."
        : "Voice matching needs the CNU AI service; this result was generated in demo mode.";
    }
  } catch (error) {
    outputText.className = "output";
    outputText.innerHTML = '<span class="placeholder">The result could not be generated.</span>';
    message.textContent = error.message;
  } finally {
    rewriteButton.disabled = false;
    rewriteButton.querySelector("span:first-child").textContent = "Improve Text";
  }
});

copyButton.addEventListener("click", async () => {
  if (!lastResult) return;
  try {
    await navigator.clipboard.writeText(lastResult.rewritten);
    message.style.color = "#76e4e6";
    message.textContent = "Copied to clipboard.";
  } catch (_error) {
    message.style.color = "#b54b4b";
    message.textContent = "Could not copy. Check your browser permissions.";
  }
});

shareButton.addEventListener("click", async () => {
  if (!lastResult) return;
  try {
    const response = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lastResult),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not create a share link.");

    const url = new URL(data.url, location.origin).href;
    await navigator.clipboard?.writeText(url);
    window.history.replaceState({}, "", data.url);
    message.style.color = "#76e4e6";
    message.textContent = `Share link ready: ${url}`;
  } catch (error) {
    message.style.color = "#b54b4b";
    message.textContent = error.message;
  }
});
