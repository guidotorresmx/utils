(function () {
  const UTIL_ID = "template";

  if (new URLSearchParams(window.location.search).get("embed") === "1") {
    document.body.classList.add("is-embed");
  }

  const inputEl = document.getElementById("util-input");
  const outputEl = document.getElementById("util-output");
  const errEl = document.getElementById("util-err");
  const copyBtn = document.getElementById("util-copy");

  let lastPostedHeight = 0;

  const notifyParentHeight = () => {
    if (window.parent && window.parent !== window) {
      const root = document.querySelector(".util-wrap") || document.body;
      const height = Math.ceil(root.getBoundingClientRect().height);
      if (height <= 0 || height === lastPostedHeight) return;
      lastPostedHeight = height;
      window.parent.postMessage(
        {
          type: "util-resize",
          id: UTIL_ID,
          height,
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
