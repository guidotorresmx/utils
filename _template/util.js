(function () {
  const UTIL_ID = "template";

  if (new URLSearchParams(window.location.search).get("embed") === "1") {
    document.body.classList.add("is-embed");
  }

  const inputEl = document.getElementById("util-input");
  const outputEl = document.getElementById("util-output");
  const errEl = document.getElementById("util-err");
  const copyBtn = document.getElementById("util-copy");

  const notifyParentHeight = () => {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: "util-resize",
          id: UTIL_ID,
          height: document.documentElement.scrollHeight,
        },
        "*"
      );
    }
  };

  const render = () => {
    const val = inputEl.value.trim();
    errEl.textContent = "";
    outputEl.textContent = val || "—";
    requestAnimationFrame(notifyParentHeight);
  };

  inputEl.addEventListener("input", render);

  copyBtn.addEventListener("click", async () => {
    const text = outputEl.textContent;
    if (!text || text === "—") return;
    try {
      await navigator.clipboard.writeText(text);
      const prev = copyBtn.textContent;
      copyBtn.textContent = "Copied!";
      setTimeout(() => {
        copyBtn.textContent = prev;
      }, 1100);
    } catch {
      // Clipboard API unavailable
    }
  });

  window.addEventListener("resize", notifyParentHeight);
  render();
})();
