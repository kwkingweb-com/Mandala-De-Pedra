/* Chalé Mandala de Pedra. Todas as interações acontecem no navegador. */
"use strict";
const one = (query, root = document) => root.querySelector(query);
const all = (query, root = document) => Array.from(root.querySelectorAll(query));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const header = one(".site-header"),
  menuButton = one(".hamb");
function setMenu(open) {
  header.classList.toggle("opened", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
}
menuButton.addEventListener("click", () => setMenu(!header.classList.contains("opened")));
one("#menu").addEventListener("click", (e) => {
  if (e.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (!header.classList.contains("opened")) return;
  if (e.key === "Escape") {
    setMenu(false);
    menuButton.focus();
  }
  if (e.key === "Tab") {
    const focusables = all("a,button", header).filter((el) => el.offsetWidth);
    if (e.shiftKey && document.activeElement === focusables[0]) {
      e.preventDefault();
      focusables.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === focusables.at(-1)) {
      e.preventDefault();
      focusables[0].focus();
    }
  }
});
matchMedia("(min-width:1001px)").addEventListener("change", () => setMenu(false));
const scrollHead = () => header.classList.toggle("scrolled", scrollY > 40);
scrollHead();
addEventListener("scroll", scrollHead, { passive: true });
all("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

function swipe(el, change) {
  let touch;
  el.addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  el.addEventListener(
    "touchend",
    (e) => {
      if (!touch) return;
      const to = e.changedTouches[0],
        dx = to.clientX - touch.clientX,
        dy = to.clientY - touch.clientY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) change(dx < 0 ? 1 : -1);
      touch = null;
    },
    { passive: true },
  );
}
function carousel(section) {
  const scene = one(".landscape", section),
    thumbs = all(".thumb", section),
    play = one(".toggle-play", section);
  let index = 0,
    request = 0,
    active = false,
    timer;
  function toggle(on) {
    active = on;
    play.classList.toggle("playing", active);
    play.setAttribute("aria-label", on ? "Pausar apresentação" : "Iniciar apresentação");
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (active && !document.hidden && section.getBoundingClientRect().bottom > 0 && !one("dialog[open]")) {
      timer = setTimeout(() => select(index + 1, false), 7500);
    }
  }
  async function select(n, manual = true) {
    if (manual) toggle(false);
    index = (n + thumbs.length) % thumbs.length;
    const current = ++request;
    const item = thumbs[index],
      k = item.dataset.shot,
      img = new Image();
    img.className = "photo-" + k + " entering";
    img.alt = item.title;
    img.src = "img/" + k + ".webp";
    try {
      await img.decode();
    } catch {
      if (!img.complete || !img.naturalWidth) {
        schedule();
        return;
      }
    }
    if (current !== request) return;
    const old = Array.from(scene.children);
    scene.dataset.scene = k;
    scene.append(img);
    thumbs.forEach((b) => b.setAttribute("aria-pressed", String(b === item)));
    one(".count b").textContent = String(index + 1).padStart(2, "0");
    one(".count i").style.width = ((index + 1) * 100) / thumbs.length + "%";
    setTimeout(() => old.forEach((i) => i.remove()), reduced.matches ? 1 : 900);
    schedule();
  }
  thumbs.forEach((b, i) => b.addEventListener("click", () => select(i)));
  one(".back", section).addEventListener("click", () => select(index - 1));
  one(".forward", section).addEventListener("click", () => select(index + 1));
  play.addEventListener("click", () => toggle(!active));
  section.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") select(index - 1);
    if (e.key === "ArrowRight") select(index + 1);
  });
  swipe(section, (d) => select(index + d));
  document.addEventListener("visibilitychange", schedule);
  if ("IntersectionObserver" in window) new IntersectionObserver(schedule).observe(section);
  all("dialog").forEach((d) => d.addEventListener("close", schedule));
}
if (one(".cover")) carousel(one(".cover"));

/* A mesma ampliação atende aos pontos da fachada, à galeria e aos ambientes. */
function album(box) {
  const tiles = all("[data-photo]"),
    next = one(".following", box),
    prev = one(".prior", box),
    main = one("img", box);
  let items = [],
    pos = 0;
  all("[data-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      all("[data-filter]").forEach((el) => el.setAttribute("aria-pressed", String(el === b)));
      tiles.forEach((t) => (t.hidden = b.dataset.filter !== "Todas" && b.dataset.filter !== t.dataset.cat));
      one("#total").textContent = tiles.filter((el) => !el.hidden).length + " fotografias";
    }),
  );
  function show(n) {
    pos = (n + items.length) % items.length;
    const tile = items[pos],
      label = one("img", tile)?.alt || tile.title;
    main.alt = label;
    if (!reduced.matches && main.animate) {
      main.animate([{opacity:0.4, transform:"scale(.988)"}, {opacity:1, transform:"scale(1)"}],
        {duration:270, easing:"ease-out"});
    }
    main.src = "img/" + tile.dataset.photo + ".webp";
    one("figcaption", box).textContent = label;
    one(".view-count", box).textContent = pos + 1 + " / " + items.length;
    next.hidden = prev.hidden = items.length <= 1;
  }
  tiles.forEach((t) =>
    t.addEventListener("click", () => {
      items = tiles.filter((el) => !el.hidden && el.dataset.group === t.dataset.group);
      show(items.indexOf(t));
      box.showModal();
      one("[data-close]", box).focus();
    }),
  );
  next.addEventListener("click", () => show(pos + 1));
  prev.addEventListener("click", () => show(pos - 1));
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(pos - 1);
    if (e.key === "ArrowRight") show(pos + 1);
  });
  swipe(box, (d) => show(pos + d));
  box.addEventListener("click", (e) => {
    if (e.target === box) box.close();
  });
}
if (one("#viewer")) album(one("#viewer"));
all("[data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
all(".copy").forEach((button) => button.addEventListener("click", async (e) => {
  const span = one("span", e.currentTarget),
    el = document.getElementById(button.dataset.address || "address");
  try {
    await navigator.clipboard.writeText(el.innerText.trim().replace(/\s*\n\s*/g, ", "));
    span.textContent = "Endereço copiado";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(el);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    span.textContent = "Endereço selecionado para copiar";
  }
  setTimeout(() => (span.textContent = "Copiar endereço"), 3200);
}));

/* Calendário em horário de Brasília. Dias são números inteiros em UTC,
   evitando variações na duração das noites por conta do fuso do visitante. */
function booking(form) {
  const dialog = one("#dates"),
    grid = one(".days", dialog);
  const day = 86400000;
  function today() {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    })
      .format(new Date())
      .split("/")
      .map(Number);
    return Date.UTC(parts[2], parts[1] - 1, parts[0]) / day;
  }
  const format = (n, style = { dateStyle: "short" }) =>
    new Intl.DateTimeFormat("pt-BR", { ...style, timeZone: "UTC" }).format(n * day);
  const monthStart = (n) => {
    const d = new Date(n * day);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / day;
  };
  const offset = (n, q) => {
    const d = new Date(n * day);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + q, 1) / day;
  };
  const nights = (a, b) => b - a + (b - a === 1 ? " noite" : " noites");
  const range = (a, b) => format(a) + " a " + format(b) + " · " + nights(a, b);
  let entry = null,
    exit = null,
    guests = 2;
  let start, end, month, mode;
  function render() {
    const first = today();
    one("#calendar-head").textContent =
      mode === "in" ? "Data de entrada" : mode === "out" ? "Data de saída" : "Datas da estadia";
    const monthName = format(month, { month: "long", year: "numeric" });
    one(".cal-nav strong").textContent = monthName[0].toUpperCase() + monthName.slice(1);
    one('[data-month="-1"]').disabled = month <= monthStart(mode === "out" ? start : first);
    const cells = document.createDocumentFragment();
    const last = offset(month, 1);
    for (let i = 0; i < new Date(month * day).getUTCDay(); i++) cells.append(document.createElement("span"));
    for (let i = month; i < last; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.day = i;
      btn.textContent = i - month + 1;
      const selected = i === start || i === end;
      btn.className =
        "day" +
        (selected ? " chosen" : "") +
        (start && end && i > start && i < end ? " between" : "") +
        (i === first ? " today" : "");
      btn.disabled = i < first || (mode === "out" && i <= start);
      btn.setAttribute(
        "aria-label",
        format(i, { dateStyle: "full" }) + (i === start ? ", entrada" : i === end ? ", saída" : ""),
      );
      btn.setAttribute("aria-pressed", String(selected));
      cells.append(btn);
    }
    grid.replaceChildren(cells);
    one("[data-apply]").disabled = !(start && end && start >= first && end > start);
    one(".range-note").textContent = end
      ? range(start, end)
      : start
        ? "Entrada em " + format(start) + ". Escolha a saída."
        : "Selecione o dia de chegada.";
  }
  function pick(field) {
    if (entry && entry < today()) {
      entry = exit = null;
      refresh();
    }
    start = entry;
    end = exit;
    mode = field === "out" && start ? "out" : "in";
    month = monthStart((mode === "out" ? end || start + 1 : start) || today());
    render();
    dialog.showModal();
  }
  all("[data-pick]", form).forEach((b) => b.addEventListener("click", () => pick(b.dataset.pick)));
  function flip(m) {
    const target = offset(month, m);
    if (target < monthStart(mode === "out" ? start : today())) return;
    month = target;
    render();
  }
  all("[data-month]").forEach((b) => b.addEventListener("click", () => flip(+b.dataset.month)));
  swipe(dialog, flip);
  grid.addEventListener("click", (e) => {
    const b = e.target.closest("[data-day]");
    if (!b || b.disabled) return;
    const n = Number(b.dataset.day);
    if (mode === "out" && n > start) {
      end = n;
      mode = "done";
    } else {
      start = n;
      end = null;
      mode = "out";
      month = monthStart(start + 1);
    }
    render();
    if (mode === "done") one("[data-apply]").focus({ preventScroll: true });
    else one(".day:not(:disabled)")?.focus({ preventScroll: true });
  });
  one("[data-apply]").addEventListener("click", () => {
    if (!start || !end || start < today() || end <= start) return;
    entry = start;
    exit = end;
    refresh();
    dialog.close();
  });
  one("[data-clear]").addEventListener("click", () => {
    start = end = entry = exit = null;
    refresh();
    mode = "in";
    month = monthStart(today());
    render();
  });
  function refresh() {
    one("[data-pick=in] strong").textContent = entry ? format(entry) : "Escolher data";
    one("[data-pick=out] strong").textContent = exit ? format(exit) : "Escolher data";
    one("#guests").value = guests;
    one('[data-delta="-1"]').disabled = guests <= 1;
    one('[data-delta="1"]').disabled = guests >= 4;
    one(".stay").textContent =
      entry && exit
        ? nights(entry, exit) + " · " + guests + (guests === 1 ? " hóspede" : " hóspedes") + " · Chalé inteiro"
        : "";
  }
  all("[data-delta]").forEach((b) =>
    b.addEventListener("click", () => {
      guests = Math.max(1, Math.min(4, guests + Number(b.dataset.delta)));
      refresh();
    }),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!entry || !exit || entry < today() || exit <= entry) {
      pick("in");
      return;
    }
    const nome = form.elements.nome.value.trim(),
      obs = form.elements.obs.value.trim();
    const message = [
      "Olá!" +
        (nome ? " Meu nome é " + nome + "." : "") +
        " Gostaria de consultar a disponibilidade do Chalé Mandala de Pedra.",
      "",
      "Entrada: " + format(entry),
      "Saída: " + format(exit),
      "Estadia: " + nights(entry, exit),
      "Hóspedes: " + guests,
      ...(obs ? ["Observações: " + obs] : []),
      "",
      "Poderia me informar o valor total e as condições da reserva?",
    ].join("\n");
    window.open(
      "https://wa.me/" + form.dataset.number + "?text=" + encodeURIComponent(message),
      "_blank",
      "noopener,noreferrer",
    );
  });
  refresh();
}
if (one("#booking")) booking(one("#booking"));

/* O título conserva as duas linhas e o nome acessível durante a digitação. */
function typeWelcome() {
  const title = one(".type-title");
  const root = document.documentElement;
  if (!title) return;
  const lines = all("[data-line]", title);
  let timer;
  const complete = () => {
    clearTimeout(timer);
    title.classList.remove("typing");
    root.classList.remove("type-ready");
    lines.forEach(line => {
      line.removeAttribute("data-writing");
      line.classList.remove("caret");
    });
  };
  if (reduced.matches || lines.length !== 2) return complete();

  const letters = lines.map(line => Array.from(line.textContent));
  let row = 0, count = 0;
  title.classList.add("typing");
  root.classList.remove("type-ready");

  const tick = () => {
    if (reduced.matches || row >= lines.length) return complete();
    const line = lines[row];
    line.classList.add("caret");
    line.dataset.writing = letters[row].slice(0, ++count).join("");
    if (count < letters[row].length) {
      timer = setTimeout(tick, letters[row][count - 1] === " " ? 55 : 84);
    } else if (row + 1 < lines.length) {
      timer = setTimeout(() => {
        line.classList.remove("caret");
        row++;
        count = 0;
        tick();
      }, 175);
    } else {
      timer = setTimeout(complete, 355);
    }
  };
  timer = setTimeout(tick, 110);
  window.addEventListener("pagehide", complete, {once:true});
}
typeWelcome();

/* O recorte delimita as imagens fixas. A largura da foto lateral só é
   atualizada quando a coluna muda de tamanho, nunca durante um scroll. */
if ("ResizeObserver" in window) {
  const sizeWatch = new ResizeObserver(entries => {
    entries.forEach(({target,contentRect}) => {
      if (contentRect.width > 0) {
        target.style.setProperty("--frame-width", contentRect.width + "px");
        target.classList.add("measured");
      }
    });
  });
  all(".booking-img").forEach(el => sizeWatch.observe(el));
}

/* Entrada única de cada bloco ao ficar visível. Sem suporte a animações
   o conteúdo permanece disponível sem depender de uma classe de exibição. */
function motionOnView() {
  if (reduced.matches || !("IntersectionObserver" in window) || !Element.prototype.animate) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      observer.unobserve(el);
      if (reduced.matches) continue;
      if (el.classList.contains("route-art")) {
        el.classList.add("traced");
        continue;
      }
      const parent = el.parentElement;
      const stagger = parent.matches(".space-grid,.threepic,.other-shots,.facts,.mosaic,.frames") ?
        Array.prototype.indexOf.call(parent.children,el) % 4 : 0;
      const distance = el.matches(".thumb,.facts li,.faq details") ? 11 : 23;
      el.animate([
        { opacity: 0, transform:"translate3d(0," + distance + "px,0)" },
        { opacity: 1, transform:"translate3d(0,0,0)" }
      ], {
        duration: 675, delay: stagger * 72, fill: "backwards",
        easing: "cubic-bezier(.19,.72,.26,1)"
      });
    }
  }, {threshold:0, rootMargin:"0px 0px -2% 0px"});
  const targets = [
    ".frames .thumb", ".slide-controls", ".facts li", ".house > div", ".house figure",
    ".row-head", ".space", ".cascade .wrap", ".band span", ".pagehead", ".detail .intro",
    ".focusphoto", ".threepic .tile", ".other-shots .tile", ".itinerary article > div",
    ".itinerary .tile", ".mosaic .tile", ".filter", ".booking-img > div", ".booking form",
    ".faq .section-head", ".faq details", ".route-copy", ".route-art", ".foot-top > *",
    ".foot-bottom", ".text-page > *"
  ];
  all(targets.join(",")).forEach(el => observer.observe(el));
  reduced.addEventListener("change",e => {
    if (e.matches) observer.disconnect();
  });
}
motionOnView();
