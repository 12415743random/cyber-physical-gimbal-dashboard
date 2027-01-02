/* Solar-Step Field Manual — Editorial Micro-Interactions + Vercel Blob Cloud Sync */
(() => {
  // 1. Scroll-linked Sanzo Wada progress hairline
  const root = document.documentElement;
  let ticking = false;
  const updateScroll = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
    root.style.setProperty("--scroll", p.toFixed(4));
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(updateScroll); }
  }, { passive: true });
  updateScroll();

  // 2. Reveal on enter (threshold 0 so tall sections NEVER stay hidden!)
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px -10px 0px" });
    reveals.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 20) el.classList.add("in");
      else io.observe(el);
    });
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // 3. Full-screen museum-plate Lightbox viewer
  const plates = document.querySelectorAll("figure.plate");
  if (plates.length) {
    const box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = `<img alt=""><div class="lightbox-bar"><span class="lb-cap"></span><a class="lb-raw" target="_blank" rel="noopener">Open full file ↗</a><button type="button" class="secondary" style="padding:5px 10px;color:#faf6ed;border-color:rgba(250,246,237,0.4)">Close · Esc</button></div>`;
    document.body.appendChild(box);
    const lbImg = box.querySelector("img");
    const lbCap = box.querySelector(".lb-cap");
    const lbRaw = box.querySelector(".lb-raw");
    const close = () => box.classList.remove("open");
    box.addEventListener("click", (e) => { if (e.target === box || e.target.tagName === "BUTTON") close(); });
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

    plates.forEach((fig) => {
      const link = fig.querySelector("a");
      const img = fig.querySelector("img");
      if (!img) return;
      fig.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const src = (link && link.getAttribute("href")) || img.src;
        lbImg.src = src;
        lbImg.alt = img.alt || "";
        const cap = fig.querySelector("figcaption");
        lbCap.textContent = cap ? cap.textContent.trim().slice(0, 96) : "";
        lbRaw.href = src;
        box.classList.add("open");
      });
    });
  }

  // 4. Smooth rolling INR counter (used on Cost Ledger)
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const active = new WeakMap();
  window.rollCurrency = (el, target, prefix = "₹") => {
    if (!el) return;
    const prev = active.get(el);
    if (prev) cancelAnimationFrame(prev);
    const raw = parseFloat((el.dataset.val ?? el.textContent).replace(/[^0-9.-]/g, "")) || 0;
    const end = Math.round(target);
    el.dataset.val = String(end);
    if (reduce || Math.abs(end - raw) < 2) {
      el.textContent = prefix + end.toLocaleString("en-IN");
      return;
    }
    const start = performance.now();
    const dur = 360;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = prefix + Math.round(raw + (end - raw) * eased).toLocaleString("en-IN");
      if (t < 1) active.set(el, requestAnimationFrame(step));
      else el.textContent = prefix + end.toLocaleString("en-IN");
    };
    active.set(el, requestAnimationFrame(step));
  };

  // 5. Shared Cloud Database Sync (Private Vercel Blob via /api/state) + local cache fallback
  window.createCloudStore = (doc, localKey, onSync) => {
    const badge = document.querySelector(".save-note");
    const setStatus = (txt) => { if (badge) badge.textContent = txt; };
    let timer = null;
    let state = {};
    try { state = JSON.parse(localStorage.getItem(localKey) || "{}") || {}; } catch { state = {}; }

    const push = (next) => {
      state = next;
      try { localStorage.setItem(localKey, JSON.stringify(state)); } catch {}
      setStatus("Syncing to cloud…");
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          const res = await fetch(`/api/state?doc=${encodeURIComponent(doc)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ data: state }),
          });
          if (res.ok) setStatus("Saved to cloud (shared)");
          else setStatus("Saved on device (offline)");
        } catch {
          setStatus("Saved on device (offline)");
        }
      }, 280);
    };

    const load = async () => {
      setStatus("Loading cloud state…");
      try {
        const res = await fetch(`/api/state?doc=${encodeURIComponent(doc)}`, { cache: "no-store" });
        if (!res.ok) { setStatus("Saved on device (offline)"); return state; }
        const json = await res.json();
        if (json && json.ok && json.data && typeof json.data === "object") {
          if (Object.keys(json.data).length > 0 || Object.keys(state).length === 0) {
            state = json.data;
            try { localStorage.setItem(localKey, JSON.stringify(state)); } catch {}
            setStatus("Synced · shared DB");
            if (onSync) onSync(state);
          } else {
            // Migrate existing local checks up to the cloud DB automatically on first visit!
            push(state);
          }
        } else {
          setStatus("Saved on device (offline)");
        }
      } catch {
        setStatus("Saved on device (offline)");
      }
      return state;
    };

    return { get: () => state, save: push, load };
  };
})();
