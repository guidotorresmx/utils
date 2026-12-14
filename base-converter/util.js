(function () {
  const UTIL_ID = "base-converter";

  if (new URLSearchParams(window.location.search).get("embed") === "1") {
    document.body.classList.add("is-embed");
  }

  const decInput = document.getElementById("bc-dec");
  const hexInput = document.getElementById("bc-hex");
  const binInput = document.getElementById("bc-bin");
  const octInput = document.getElementById("bc-oct");
  const errEl = document.getElementById("bc-err");
  const widthsEl = document.getElementById("bc-widths");
  const signedEl = document.getElementById("bc-signed");
  const opsEl = document.getElementById("bc-ops");
  const presetsEl = document.getElementById("bc-presets");
  const bytesEl = document.getElementById("bc-bytes");
  const bitsTitleEl = document.getElementById("bc-bits-title");

  const outHexPad = document.getElementById("out-hex-pad");
  const outBinGrp = document.getElementById("out-bin-grp");
  const outOctPre = document.getElementById("out-oct-pre");
  const outSignedPair = document.getElementById("out-signed-pair");
  const outBytes = document.getElementById("out-bytes");
  const outMeta = document.getElementById("out-meta");

  const inputs = { dec: decInput, hex: hexInput, bin: binInput, oct: octInput };

  let bitWidth = 32;
  let signedMode = false;
  let currentVal = 255n; // Stored as unsigned BigInt masked to bitWidth

  const getMask = (w = bitWidth) => (1n << BigInt(w)) - 1n;
  const getMod = (w = bitWidth) => 1n << BigInt(w);
  const getSignBit = (w = bitWidth) => 1n << BigInt(w - 1);

  const toSigned = (val, w = bitWidth) => {
    const masked = val & getMask(w);
    return (masked & getSignBit(w)) !== 0n ? masked - getMod(w) : masked;
  };

  const groupNibbles = (binStr) => binStr.replace(/(.{4})(?=.)/g, "$1 ");

  const parseRadixBigInt = (digits, radix) => {
    const base = BigInt(radix);
    let acc = 0n;
    for (const ch of digits) {
      const d = parseInt(ch, radix);
      if (Number.isNaN(d)) return null;
      acc = acc * base + BigInt(d);
    }
    return acc;
  };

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

  const clearErrors = () => {
    Object.values(inputs).forEach((el) => el.classList.remove("is-invalid"));
    errEl.textContent = "";
  };

  const renderBytesGrid = () => {
    const byteCount = bitWidth / 8;
    bytesEl.innerHTML = "";
    bytesEl.classList.remove("bc-bytes--compact", "bc-bytes--single");
    if (byteCount === 1) bytesEl.classList.add("bc-bytes--single");
    else if (byteCount === 2) bytesEl.classList.add("bc-bytes--compact");

    for (let byteIdx = byteCount - 1; byteIdx >= 0; byteIdx--) {
      const byteVal = Number((currentVal >> BigInt(byteIdx * 8)) & 0xffn);
      const box = document.createElement("div");
      box.className = "nm-octet";
      box.innerHTML = `
        <div class="nm-octet-title">
          <span>Byte ${byteIdx}</span>
          <span>0x${byteVal.toString(16).toUpperCase().padStart(2, "0")}</span>
        </div>
        <div class="nm-octet-bits"></div>
      `;
      const bitsRow = box.querySelector(".nm-octet-bits");

      for (let b = 7; b >= 0; b--) {
        const bitPos = byteIdx * 8 + b;
        const bitVal = Number((currentVal >> BigInt(bitPos)) & 1n);
        const isSign = signedMode && bitPos === bitWidth - 1;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `nm-bit ${bitVal ? "is-one" : "is-zero"}${isSign ? " is-sign" : ""}`;
        btn.textContent = String(bitVal);
        btn.title = `Bit ${bitPos}${isSign ? " (Sign bit)" : ""} — click to flip`;
        btn.addEventListener("click", () => {
          currentVal = (currentVal ^ (1n << BigInt(bitPos))) & getMask();
          clearErrors();
          render();
        });
        bitsRow.appendChild(btn);
      }

      bytesEl.appendChild(box);
    }
  };

  const render = (skipField = null) => {
    currentVal = currentVal & getMask();

    const unsignedVal = currentVal;
    const signedVal = toSigned(currentVal);
    const decStr = (signedMode ? signedVal : unsignedVal).toString(10);
    const hexStr = unsignedVal.toString(16).toUpperCase();
    const binStr = unsignedVal.toString(2);
    const octStr = unsignedVal.toString(8);

    if (skipField !== "dec") decInput.value = decStr;
    if (skipField !== "hex") hexInput.value = hexStr;
    if (skipField !== "bin") binInput.value = binStr;
    if (skipField !== "oct") octInput.value = octStr;

    widthsEl.querySelectorAll(".nm-chip").forEach((chip) => {
      chip.classList.toggle("is-active", Number(chip.dataset.width) === bitWidth);
    });
    signedEl.querySelectorAll(".nm-chip").forEach((chip) => {
      chip.classList.toggle("is-active", (chip.dataset.signed === "1") === signedMode);
    });
    presetsEl.querySelectorAll(".nm-chip").forEach((chip) => {
      chip.classList.toggle("is-active", BigInt(chip.dataset.val) === unsignedVal);
    });

    const hexWidth = bitWidth / 4;
    const paddedHex = `0x${hexStr.padStart(hexWidth, "0")}`;
    const paddedBin = binStr.padStart(bitWidth, "0");
    const groupedBin = groupNibbles(paddedBin);
    const prefixedOct = `0o${octStr}`;

    outHexPad.textContent = paddedHex;
    outBinGrp.textContent = groupedBin;
    outOctPre.textContent = prefixedOct;
    outSignedPair.textContent = `Signed: ${signedVal.toString(10)}\nUnsigned: ${unsignedVal.toString(10)}`;

    const byteCount = bitWidth / 8;
    const beBytes = [];
    const asciiChars = [];
    for (let i = byteCount - 1; i >= 0; i--) {
      const b = Number((unsignedVal >> BigInt(i * 8)) & 0xffn);
      beBytes.push(b.toString(16).toUpperCase().padStart(2, "0"));
      if (b >= 32 && b <= 126) {
        asciiChars.push(String.fromCharCode(b));
      }
    }
    const leBytes = [...beBytes].reverse();
    outBytes.textContent = `BE: ${beBytes.join(" ")}\nLE: ${leBytes.join(" ")}`;

    let popcount = 0;
    for (const ch of paddedBin) {
      if (ch === "1") popcount++;
    }
    const asciiLabel = asciiChars.length ? `"${asciiChars.join("")}"` : "—";
    outMeta.textContent = `${popcount}/${bitWidth} ones · ASCII: ${asciiLabel}`;

    bitsTitleEl.textContent = `Interactive ${bitWidth}-Bit Grid (click any bit to flip)`;
    renderBytesGrid();
    requestAnimationFrame(notifyParentHeight);
  };

  const handleInput = (field) => {
    const el = inputs[field];
    const raw = el.value.trim();

    if (raw === "" || (field === "dec" && (raw === "-" || raw === "+"))) {
      clearErrors();
      if (raw === "") {
        currentVal = 0n;
        render(field);
      }
      return;
    }

    const mask = getMask();
    const signBit = getSignBit();
    let parsed = null;

    if (field === "dec") {
      const clean = raw.replace(/[\s,_]/g, "");
      if (!/^[+-]?\d+$/.test(clean)) {
        el.classList.add("is-invalid");
        errEl.textContent = "Enter a valid base-10 integer (digits 0–9, optional sign).";
        return;
      }
      const n = BigInt(clean);
      if (signedMode) {
        const min = -signBit;
        const max = signBit - 1n;
        if (n < min || n > max) {
          el.classList.add("is-invalid");
          errEl.textContent = `Signed ${bitWidth}-bit range is ${min.toString()} to ${max.toString()}.`;
          return;
        }
        parsed = n < 0n ? (getMod() + n) & mask : n;
      } else {
        if (n < 0n) {
          el.classList.add("is-invalid");
          errEl.textContent = "Switch to Signed (2's Comp) mode for negative decimal values.";
          return;
        }
        if (n > mask) {
          el.classList.add("is-invalid");
          errEl.textContent = `Value exceeds unsigned ${bitWidth}-bit max (${mask.toString()}). Increase bit width.`;
          return;
        }
        parsed = n;
      }
    } else if (field === "hex") {
      const clean = raw.replace(/^0[xX]/, "").replace(/[\s_]/g, "");
      if (!clean || !/^[0-9a-fA-F]+$/.test(clean)) {
        el.classList.add("is-invalid");
        errEl.textContent = "Enter valid hexadecimal digits (0–9, A–F).";
        return;
      }
      const n = parseRadixBigInt(clean, 16);
      if (n === null || n > mask) {
        el.classList.add("is-invalid");
        errEl.textContent = `Hex value exceeds ${bitWidth}-bit width (max 0x${mask.toString(16).toUpperCase()}).`;
        return;
      }
      parsed = n;
    } else if (field === "bin") {
      const clean = raw.replace(/^0[bB]/, "").replace(/[\s_]/g, "");
      if (!clean || !/^[01]+$/.test(clean)) {
        el.classList.add("is-invalid");
        errEl.textContent = "Enter valid binary digits (0 or 1 only).";
        return;
      }
      const n = parseRadixBigInt(clean, 2);
      if (n === null || n > mask) {
        el.classList.add("is-invalid");
        errEl.textContent = `Binary value exceeds ${bitWidth}-bit width.`;
        return;
      }
      parsed = n;
    } else if (field === "oct") {
      const clean = raw.replace(/^0[oO]/, "").replace(/[\s_]/g, "");
      if (!clean || !/^[0-7]+$/.test(clean)) {
        el.classList.add("is-invalid");
        errEl.textContent = "Enter valid octal digits (0–7 only).";
        return;
      }
      const n = parseRadixBigInt(clean, 8);
      if (n === null || n > mask) {
        el.classList.add("is-invalid");
        errEl.textContent = `Octal value exceeds ${bitWidth}-bit width (max 0o${mask.toString(8)}).`;
        return;
      }
      parsed = n;
    }

    clearErrors();
    currentVal = parsed & mask;
    render(field);
  };

  decInput.addEventListener("input", () => handleInput("dec"));
  hexInput.addEventListener("input", () => handleInput("hex"));
  binInput.addEventListener("input", () => handleInput("bin"));
  octInput.addEventListener("input", () => handleInput("oct"));

  widthsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".nm-chip");
    if (!btn) return;
    bitWidth = Number(btn.dataset.width);
    currentVal = currentVal & getMask();
    clearErrors();
    render();
  });

  signedEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".nm-chip");
    if (!btn) return;
    signedMode = btn.dataset.signed === "1";
    clearErrors();
    render();
  });

  opsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".bc-op-btn");
    if (!btn) return;
    const op = btn.dataset.op;
    const mask = getMask();
    const signBit = getSignBit();

    if (op === "shl") {
      currentVal = (currentVal << 1n) & mask;
    } else if (op === "shr") {
      currentVal =
        signedMode && (currentVal & signBit) !== 0n
          ? ((currentVal >> 1n) | signBit) & mask
          : currentVal >> 1n;
    } else if (op === "not") {
      currentVal = ~currentVal & mask;
    } else if (op === "inc") {
      currentVal = (currentVal + 1n) & mask;
    } else if (op === "dec") {
      currentVal = (currentVal - 1n) & mask;
    } else if (op === "zero") {
      currentVal = 0n;
    } else if (op === "max") {
      currentVal = signedMode ? signBit - 1n : mask;
    }

    clearErrors();
    render();
  });

  presetsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".nm-chip");
    if (!btn) return;
    const val = BigInt(btn.dataset.val);
    if (val > getMask()) {
      bitWidth = val > 0xffffffffn ? 64 : val > 0xffffn ? 32 : 16;
    }
    currentVal = val & getMask();
    clearErrors();
    render();
  });

  document.querySelectorAll(".nm-copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const beOnly = outBytes.textContent.split("\n")[0].replace(/^BE:\s*/, "").trim();
      const map = {
        dec: decInput.value,
        hex: `0x${hexInput.value}`,
        bin: `0b${binInput.value}`,
        oct: `0o${octInput.value}`,
        "hex-pad": outHexPad.textContent,
        "bin-grp": outBinGrp.textContent,
        "oct-pre": outOctPre.textContent,
        "bytes-be": beOnly,
      };
      const val = map[btn.dataset.copy] || "";
      try {
        await navigator.clipboard.writeText(val);
        const old = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = old;
        }, 1100);
      } catch {
        // clipboard not available
      }
    });
  });

  window.addEventListener("resize", notifyParentHeight);
  render();
})();
