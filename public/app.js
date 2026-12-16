let selectedMode = "natural";
let lastResult = null;

const inputText = document.querySelector("#inputText");
const analysisInput = document.querySelector("#analysisInput");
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
const shareMenu = document.querySelector("#shareMenu");
const shareTelegram = document.querySelector("#shareTelegram");
const shareEmail = document.querySelector("#shareEmail");
const copyShareLink = document.querySelector("#copyShareLink");
const analyzeButton = document.querySelector("#analyzeButton");
const analysisResult = document.querySelector("#analysisResult");
const cnuAssessmentResult = document.querySelector("#cnuAssessmentResult");
let shareUrl = "";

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

function resizeInputToContent(textarea, minHeight) {
  textarea.style.height = `${minHeight}px`;
  textarea.style.height = `${Math.max(minHeight, textarea.scrollHeight)}px`;
}

function syncTextInputs(source, target) {
  target.value = source.value;
  charCount.textContent = `${source.value.length.toLocaleString("en-US")} / 10,000`;
  resizeInputToContent(inputText, 359);
  resizeInputToContent(analysisInput, 180);
}

inputText.addEventListener("input", () => syncTextInputs(inputText, analysisInput));
analysisInput.addEventListener("input", () => syncTextInputs(analysisInput, inputText));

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
    if (tab.dataset.panel === "aiCheck") resizeInputToContent(analysisInput, 180);
    if (tab.dataset.panel === "edit") resizeInputToContent(inputText, 359);
  });
});

function appendHighlightedText(element, text, matches) {
  let position = 0;
  for (const match of matches) {
    if (match.start < position) continue;
    element.append(document.createTextNode(text.slice(position, match.start)));
    const mark = document.createElement("mark");
    mark.textContent = text.slice(match.start, match.end);
    mark.title = "Common stylistic pattern; not proof of AI authorship.";
    element.append(mark);
    position = match.end;
  }
  element.append(document.createTextNode(text.slice(position)));
}

function renderAnalysis(result) {
  analysisResult.replaceChildren();

  if (!result.enoughText) {
    const note = document.createElement("p");
    note.className = "analysis-empty";
    note.textContent = "Add at least 100 characters and three sentences for a more useful style check.";
    analysisResult.append(note);
    return;
  }

  const heading = document.createElement("h3");
  heading.className = "analysis-score";
  const label = document.createElement("span");
  label.textContent = "AI-like style signal score";
  const score = document.createElement("strong");
  score.textContent = `${result.score}/100`;
  heading.append(label, score);
  analysisResult.append(heading);

  const meter = document.createElement("div");
  meter.className = "analysis-meter";
  meter.setAttribute("role", "meter");
  meter.setAttribute("aria-label", "AI-like style signal score");
  meter.setAttribute("aria-valuemin", "0");
  meter.setAttribute("aria-valuemax", "100");
  meter.setAttribute("aria-valuenow", String(result.score));
  const fill = document.createElement("span");
  fill.style.width = `${result.score}%`;
  meter.append(fill);
  analysisResult.append(meter);

  const caveat = document.createElement("p");
  caveat.className = "analysis-caveat";
  caveat.textContent = "This experimental local score counts a few predefined style patterns. It is not the percentage of text written by AI; human and AI writing can both show these patterns.";
  analysisResult.append(caveat);

  if (result.signals.length) {
    const list = document.createElement("ul");
    list.className = "analysis-signals";
    for (const signal of result.signals) {
      const item = document.createElement("li");
      item.textContent = signal;
      list.append(item);
    }
    analysisResult.append(list);
  } else {
    const note = document.createElement("p");
    note.className = "analysis-caveat";
    note.textContent = "No common style signals were found. This does not prove that the text was written by a person.";
    analysisResult.append(note);
  }

  const paragraphs = document.createElement("div");
  paragraphs.className = "analysis-paragraphs";
  result.paragraphs.forEach((paragraph, index) => {
    const article = document.createElement("article");
    article.className = "analysis-paragraph";
    const title = document.createElement("h3");
    title.textContent = `Section ${index + 1} · ${paragraph.matches.length} highlighted phrase${paragraph.matches.length === 1 ? "" : "s"}`;
    const content = document.createElement("p");
    appendHighlightedText(content, paragraph.text, paragraph.matches);
    article.append(title, content);
    paragraphs.append(article);
  });
  analysisResult.append(paragraphs);
}

function renderCnuAssessment(assessment) {
  cnuAssessmentResult.replaceChildren();

  const heading = document.createElement("h3");
  heading.className = "analysis-score";
  const label = document.createElement("span");
  label.textContent = "CNU AI style estimate";
  const score = document.createElement("strong");
  score.textContent = `${assessment.score}/100`;
  heading.append(label, score);
  cnuAssessmentResult.append(heading);

  const summary = document.createElement("p");
  summary.className = "analysis-caveat";
  summary.textContent = assessment.summary;
  cnuAssessmentResult.append(summary);

  const caveat = document.createElement("p");
  caveat.className = "analysis-caveat";
  caveat.textContent = "This is an AI model's approximate judgment of writing style, not a probability or proof of AI authorship.";
  cnuAssessmentResult.append(caveat);

  if (!assessment.signals.length) return;

  const list = document.createElement("ul");
  list.className = "analysis-signals";
  for (const signal of assessment.signals) {
    const item = document.createElement("li");
    const quote = document.createElement("blockquote");
    const mark = document.createElement("mark");
    mark.textContent = signal.excerpt;
    quote.append(mark);
    const reason = document.createElement("p");
    reason.className = "cnu-assessment-reason";
    reason.textContent = signal.reason;
    item.append(quote, reason);
    list.append(item);
  }
  cnuAssessmentResult.append(list);
}

analyzeButton.addEventListener("click", async () => {
  const text = analysisInput.value;
  const localAssessment = window.CleanMyTextStyleAnalysis.analyzeText(text);
  renderAnalysis(localAssessment);
  cnuAssessmentResult.replaceChildren();

  if (!localAssessment.enoughText) {
    const note = document.createElement("p");
    note.className = "analysis-empty";
    note.textContent = "Add at least 100 characters and three sentences before requesting the CNU AI review.";
    cnuAssessmentResult.append(note);
    return;
  }

  analyzeButton.disabled = true;
  analyzeButton.textContent = "Checking with CNU AI...";
  const pending = document.createElement("p");
  pending.className = "analysis-empty";
  pending.textContent = "Sending the text to CNU API for an approximate second opinion...";
  cnuAssessmentResult.append(pending);

  try {
    const response = await fetch("/api/analyze-style", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "CNU AI assessment could not be completed.");
    renderCnuAssessment(data);
  } catch (error) {
    cnuAssessmentResult.replaceChildren();
    const note = document.createElement("p");
    note.className = "analysis-empty";
    note.textContent = error.message;
    cnuAssessmentResult.append(note);
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.textContent = "Run local + CNU AI check";
  }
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

    shareUrl = new URL(data.url, location.origin).href;
    window.history.replaceState({}, "", data.url);
    shareTelegram.href = `https://t.me/share/url?${new URLSearchParams({
      url: shareUrl,
      text: "Check out my improved text on Clean My Text.",
    })}`;
    shareEmail.href = `mailto:?${new URLSearchParams({
      subject: "Text shared from Clean My Text",
      body: `Check out my improved text:\n${shareUrl}`,
    })}`;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: "Clean My Text",
          text: "Check out my improved text.",
          url: shareUrl,
        });
        shareMenu.hidden = true;
        message.style.color = "#76e4e6";
        message.textContent = "Shared successfully.";
        return;
      } catch (error) {
        if (error.name === "AbortError") {
          message.textContent = "Sharing canceled.";
          return;
        }
      }
    }

    shareMenu.hidden = false;
    message.style.color = "#76e4e6";
    message.textContent = "Choose an app or copy the share link.";
  } catch (error) {
    message.style.color = "#b54b4b";
    message.textContent = error.message;
  }
});

copyShareLink.addEventListener("click", async () => {
  if (!shareUrl) return;
  try {
    await navigator.clipboard.writeText(shareUrl);
    message.style.color = "#76e4e6";
    message.textContent = "Share link copied.";
  } catch (_error) {
    message.style.color = "#b54b4b";
    message.textContent = "Could not copy. Check your browser permissions.";
  }
});
