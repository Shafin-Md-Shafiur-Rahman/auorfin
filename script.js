// ===== Auorfin site interactions =====
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Year
$("#year").textContent = new Date().getFullYear();

// Nav state + scroll progress
const nav = $("#nav");
const progress = $(".progress");
const onScroll = () => {
  const y = window.scrollY;
  nav.classList.toggle("scrolled", y > 30);
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Mobile menu
const burger = $("#burger");
const links = $("#navLinks");
burger.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  burger.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", open);
});
$$("#navLinks a").forEach((a) =>
  a.addEventListener("click", () => {
    links.classList.remove("open");
    burger.classList.remove("open");
    burger.setAttribute("aria-expanded", false);
  })
);

// Active nav link by section
const sections = $$("main section[id]");
const navMap = new Map($$("#navLinks a").map((a) => [a.getAttribute("href").slice(1), a]));
const activeObs = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    navMap.forEach((a) => a.classList.remove("active"));
    navMap.get(e.target.id)?.classList.add("active");
  }),
  { rootMargin: "-45% 0px -50% 0px" }
);
sections.forEach((s) => activeObs.observe(s));

// Reveal on scroll, with stagger for siblings
const revealObs = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add("in");
      revealObs.unobserve(e.target);
    }
  }),
  { threshold: 0.12 }
);
$$(".reveal").forEach((el) => {
  const siblings = $$(":scope > .reveal", el.parentElement);
  el.style.setProperty("--d", `${Math.min(siblings.indexOf(el), 6) * 0.08}s`);
  revealObs.observe(el);
});

// Animated counters
const countObs = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || "";
    const dur = 1400;
    const start = performance.now();
    const tick = (t) => {
      const p = Math.min((t - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    reduced ? (el.textContent = target + suffix) : requestAnimationFrame(tick);
    countObs.unobserve(el);
  }),
  { threshold: 0.6 }
);
$$("[data-count]").forEach((el) => countObs.observe(el));

// Typing rotator in hero
const words = ["simplify taxes", "keep spaces clean", "grow your business", "get you there"];
const rot = $("#rotator");
if (!reduced) {
  let wi = 0, ci = words[0].length, deleting = true;
  const type = () => {
    const w = words[wi];
    ci += deleting ? -1 : 1;
    rot.textContent = w.slice(0, ci);
    let delay = deleting ? 45 : 85;
    if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; delay = 300; }
    else if (!deleting && ci === words[wi].length) { deleting = true; delay = 2000; }
    setTimeout(type, delay);
  };
  setTimeout(type, 2200);
}

// Cursor glow
const glow = $(".cursor-glow");
if (!reduced && matchMedia("(pointer: fine)").matches) {
  addEventListener("pointermove", (e) => {
    glow.style.left = e.clientX + "px";
    glow.style.top = e.clientY + "px";
  }, { passive: true });
}

// 3D tilt + spotlight on cards
$$(".tilt").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    card.style.setProperty("--mx", x * 100 + "%");
    card.style.setProperty("--my", y * 100 + "%");
    if (!reduced) card.style.transform = `rotateX(${(0.5 - y) * 8}deg) rotateY(${(x - 0.5) * 8}deg) translateY(-6px)`;
  });
  card.addEventListener("pointerleave", () => (card.style.transform = ""));
});

// Card links preselect the company in the form
$$("[data-subject]").forEach((a) =>
  a.addEventListener("click", () => ($("#service").value = a.dataset.subject))
);

// Contact form → opens the visitor's mail app (static site, no backend)
const form = $("#contactForm");
const note = $("#formNote");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  let ok = true;
  $$("input, textarea", form).forEach((f) => {
    const bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
    f.parentElement.classList.toggle("invalid", bad);
    if (bad) ok = false;
  });
  if (!ok) { note.textContent = "Please fill in every field with a valid email address."; return; }

  const to = $("#contactEmail").textContent.trim();
  const d = Object.fromEntries(new FormData(form));
  const subject = encodeURIComponent(`[${d.service}] Enquiry from ${d.name}`);
  const body = encodeURIComponent(`${d.message}\n\n— ${d.name} (${d.email})`);
  location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  note.textContent = "Your email app should open now with the message filled in.";
  form.reset();
});
