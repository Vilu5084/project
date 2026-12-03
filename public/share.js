async function loadSharedResult() {
  const id = location.pathname.split("/").pop();
  const loading = document.querySelector("#shareLoading");
  const result = document.querySelector("#shareResult");

  try {
    const response = await fetch(`/api/share/${encodeURIComponent(id)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The result could not be loaded.");

    document.querySelector("#shareOriginal").textContent = data.original;
    document.querySelector("#shareRewritten").textContent = data.rewritten;
    loading.hidden = true;
    result.hidden = false;
  } catch (error) {
    loading.textContent = error.message;
  }
}

loadSharedResult();
