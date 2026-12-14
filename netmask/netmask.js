(function () {
  if (new URLSearchParams(window.location.search).get("embed") === "1") {
    document.body.classList.add("is-embed");
  }

  const ipInput = document.getElementById("nm-ip");
  const maskInput = document.getElementById("nm-mask");
  const prefixSelect = document.getElementById("nm-prefix-select");
  const slider = document.getElementById("nm-slider");
  const cidrPill = document.getElementById("nm-cidr-pill");
  const presetsEl = document.getElementById("nm-presets");
  const errEl = document.getElementById("nm-err");
  const octetsEl = document.getElementById("nm-octets");

  const outCidr = document.getElementById("out-cidr");
  const outBcast = document.getElementById("out-bcast");
  const outWild = document.getElementById("out-wild");
  const outRange = document.getElementById("out-range");
  const outHosts = document.getElementById("out-hosts");
  const outScope = document.getElementById("out-scope");

  let currentIp = 0xc0a801d9; // 192.168.1.217
  let currentPrefix = 24;

  for (let p = 0; p <= 32; p++) {
    const opt = document.createElement("option");
    opt.value = String(p);
    opt.textContent = `/${p}`;
    if (p === 24) opt.selected = true;
    prefixSelect.appendChild(opt);
  }

  const parseIpv4 = (str) => {
    const parts = str.trim().split(".");
    if (parts.length !== 4) return null;
    let num = 0;
    for (const part of parts) {
      if (!/^\d+$/.test(part)) return null;
      const n = Number(part);
      if (n < 0 || n > 255) return null;
      num = ((num << 8) | n) >>> 0;
    }
    return num >>> 0;
  };

  const intToIp = (num) =>
    [
      (num >>> 24) & 255,
      (num >>> 16) & 255,
      (num >>> 8) & 255,
      num & 255,
    ].join(".");

  const prefixToMask = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);

  const maskToPrefix = (maskInt) => {
    const bin = maskInt.toString(2).padStart(32, "0");
    if (!/^1*0*$/.test(bin)) return null;
    const idx = bin.indexOf("0");
    return idx === -1 ? 32 : idx;
  };

  const getScope = (ip) => {
    const a = (ip >>> 24) & 255;
    const b = (ip >>> 16) & 255;
    if (a === 10) return "Private (RFC 1918 · 10/8)";
    if (a === 172 && b >= 16 && b <= 31) return "Private (RFC 1918 · 172.16/12)";
    if (a === 192 && b === 168) return "Private (RFC 1918 · 192.168/16)";
    if (a === 127) return "Loopback (127.0.0.0/8)";
    if (a === 169 && b === 254) return "Link-Local (169.254/16)";
    if (a === 100 && b >= 64 && b <= 127) return "CGNAT (RFC 6598 · 100.64/10)";
    if (a >= 224 && a <= 239) return "Multicast (224.0.0.0/4)";
    if (a >= 240) return "Reserved (240.0.0.0/4)";
    return "Public / Routable";
  };

  let lastPostedHeight = 0;

  const notifyParentHeight = () => {
    if (window.parent && window.parent !== window) {
      const root = document.querySelector(".util-wrap") || document.body;
      const h = Math.ceil(root.getBoundingClientRect().height);
      if (h <= 0 || h === lastPostedHeight) return;
      lastPostedHeight = h;
      window.parent.postMessage({ type: "util-resize", id: "netmask", height: h }, "*");
    }
  };

  const renderBits = () => {
    octetsEl.innerHTML = "";
    for (let oct = 0; oct < 4; oct++) {
      const octVal = (currentIp >>> (24 - oct * 8)) & 255;
      const box = document.createElement("div");
      box.className = "nm-octet";
      box.innerHTML = `
        <div class="nm-octet-title">
          <span>Octet ${oct + 1}</span>
          <span>${octVal}</span>
        </div>
        <div class="nm-octet-bits"></div>
      `;
      const bitsRow = box.querySelector(".nm-octet-bits");
      for (let b = 0; b < 8; b++) {
        const bitIndex = oct * 8 + b;
        const shift = 31 - bitIndex;
        const bitVal = (currentIp >>> shift) & 1;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `nm-bit ${bitIndex < currentPrefix ? "is-net" : "is-host"}`;
        btn.textContent = String(bitVal);
        btn.title = `Bit ${bitIndex + 1} (${bitIndex < currentPrefix ? "Network" : "Host"}) — click to flip`;
        btn.addEventListener("click", () => {
          currentIp = (currentIp ^ (1 << shift)) >>> 0;
          ipInput.value = intToIp(currentIp);
          ipInput.classList.remove("is-invalid");
          errEl.textContent = "";
          render();
        });
        bitsRow.appendChild(btn);
      }
      octetsEl.appendChild(box);
    }
  };

  const render = () => {
    const mask = prefixToMask(currentPrefix);
    const wildcard = (~mask) >>> 0;
    const network = (currentIp & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const total = Math.pow(2, 32 - currentPrefix);

    let usable = 0;
    let rangeStr = "";
    if (currentPrefix === 32) {
      usable = 1;
      rangeStr = `${intToIp(network)} (host route)`;
    } else if (currentPrefix === 31) {
      usable = 2;
      rangeStr = `${intToIp(network)} – ${intToIp(broadcast)} (P2P RFC 3021)`;
    } else {
      usable = Math.max(0, total - 2);
      rangeStr = `${intToIp((network + 1) >>> 0)} – ${intToIp((broadcast - 1) >>> 0)}`;
    }

    slider.value = String(currentPrefix);
    prefixSelect.value = String(currentPrefix);
    cidrPill.textContent = `/${currentPrefix}`;
    if (document.activeElement !== maskInput) {
      maskInput.value = intToIp(mask);
      maskInput.classList.remove("is-invalid");
    }

    presetsEl.querySelectorAll(".nm-chip").forEach((c) => {
      c.classList.toggle("is-active", Number(c.dataset.prefix) === currentPrefix);
    });

    outCidr.textContent = `${intToIp(network)}/${currentPrefix}`;
    outBcast.textContent = intToIp(broadcast);
    outWild.textContent = intToIp(wildcard);
    outRange.textContent = rangeStr;
    outHosts.textContent = `${usable.toLocaleString()} / ${total.toLocaleString()}`;
    outScope.textContent = getScope(currentIp);

    renderBits();
    requestAnimationFrame(notifyParentHeight);
  };

  ipInput.addEventListener("input", () => {
    const raw = ipInput.value.trim();
    const [ipPart, cidrPart] = raw.split("/");
    const parsedIp = parseIpv4(ipPart || "");
    if (parsedIp === null) {
      ipInput.classList.add("is-invalid");
      errEl.textContent = "Enter a valid IPv4 address (e.g. 192.168.1.217 or 10.0.0.1/16).";
      return;
    }
    if (cidrPart !== undefined && cidrPart !== "") {
      if (!/^\d+$/.test(cidrPart) || Number(cidrPart) < 0 || Number(cidrPart) > 32) {
        ipInput.classList.add("is-invalid");
        errEl.textContent = "CIDR prefix must be between /0 and /32.";
        return;
      }
      currentPrefix = Number(cidrPart);
    }
    currentIp = parsedIp;
    ipInput.classList.remove("is-invalid");
    errEl.textContent = "";
    render();
  });

  maskInput.addEventListener("input", () => {
    const parsedMask = parseIpv4(maskInput.value);
    const prefix = parsedMask === null ? null : maskToPrefix(parsedMask);
    if (prefix === null) {
      maskInput.classList.add("is-invalid");
      errEl.textContent = "Invalid contiguous subnet mask (e.g. 255.255.255.0).";
      return;
    }
    maskInput.classList.remove("is-invalid");
    errEl.textContent = "";
    currentPrefix = prefix;
    render();
  });

  slider.addEventListener("input", () => {
    currentPrefix = Number(slider.value);
    render();
  });

  prefixSelect.addEventListener("change", () => {
    currentPrefix = Number(prefixSelect.value);
    render();
  });

  presetsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".nm-chip");
    if (!btn) return;
    currentPrefix = Number(btn.dataset.prefix);
    render();
  });

  document.querySelectorAll(".nm-copy").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const map = {
        cidr: outCidr.textContent,
        bcast: outBcast.textContent,
        wild: outWild.textContent,
        range: outRange.textContent,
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
