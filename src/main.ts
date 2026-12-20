import "./styles.css";
import { scenes, type Scene } from "./scenes";
import { chapters, projects, studio } from "./projects";

const SCENE_COUNT = scenes.length;
const imageCache = new Map<number, HTMLImageElement>();

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function chapterFor(order: number) {
  return chapters.find((chapter) => order >= chapter.from && order <= chapter.to) ?? chapters[0];
}

function loadImage(index: number) {
  const cached = imageCache.get(index);
  if (cached) return cached;
  const img = new Image();
  img.decoding = "async";
  img.src = scenes[index].src;
  imageCache.set(index, img);
  return img;
}

function whenReady(img: HTMLImageElement) {
  if (img.complete && img.naturalWidth > 0) {
    return img.decode?.().catch(() => undefined) ?? Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    const done = () => {
      img.decode?.().then(() => resolve()).catch(() => resolve());
    };
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", () => resolve(), { once: true });
  });
}

function preloadAround(index: number) {
  for (let i = index - 2; i <= index + 4; i += 1) {
    if (i >= 0 && i < SCENE_COUNT) loadImage(i);
  }
}

function route() {
  const hash = location.hash.replace(/^#/, "") || "/";
  if (hash.startsWith("/cong-trinh/")) {
    return { name: "project" as const, slug: hash.slice("/cong-trinh/".length) };
  }
  if (hash === "/cong-trinh") return { name: "collection" as const };
  if (hash === "/lien-he") return { name: "contact" as const };
  return { name: "journey" as const };
}

function navHtml(current: string) {
  return `
    <header class="nav">
      <div class="nav-group">
        <a href="#/" ${current === "journey" ? 'aria-current="page"' : ""}>Hành trình</a>
        <a href="#/cong-trinh" ${current === "collection" || current === "project" ? 'aria-current="page"' : ""}>Công trình</a>
      </div>
      <a class="wordmark" href="#/">
        <strong>NAW</strong>
        <span>Studio · Đà Nẵng</span>
      </a>
      <div class="nav-group right">
        <a href="#/lien-he" ${current === "contact" ? 'aria-current="page"' : ""}>Liên hệ</a>
        <a href="${studio.facebook}" target="_blank" rel="noreferrer">Facebook</a>
      </div>
    </header>
  `;
}

function footerHtml() {
  return `
    <footer class="site-footer">
      <div>${studio.credit}</div>
      <div>${studio.location} · ${studio.phone} · ${studio.email}</div>
    </footer>
  `;
}

class Journey {
  root: HTMLElement;
  layerA: HTMLImageElement;
  layerB: HTMLImageElement;
  track: HTMLElement;
  ui: HTMLElement;
  shown = -1;
  nextShown = -1;
  display = 0;
  raf = 0;
  running = false;
  hintHidden = false;
  painting = false;
  lastInteraction = 0;
  lastTs = 0;
  ignoreScroll = false;
  autoScrollY = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    this.root.innerHTML = `
      <div class="stage" id="stage">
        <img class="layer" id="layer-a" alt="" />
        <img class="layer" id="layer-b" alt="" />
        <div class="shade-top"></div>
        <div class="shade-bottom"></div>
      </div>
      <div class="scroll-track" id="scroll-track"></div>
      <div class="ui" id="journey-ui"></div>
    `;
    this.layerA = this.root.querySelector("#layer-a")!;
    this.layerB = this.root.querySelector("#layer-b")!;
    this.track = this.root.querySelector("#scroll-track")!;
    this.ui = this.root.querySelector("#journey-ui")!;
    this.track.style.height = `${SCENE_COUNT * 100}vh`;
    this.renderUi();
    this.bind();
  }

  renderUi() {
    const ticks = scenes
      .map((scene, index) => {
        const top = (index / (SCENE_COUNT - 1)) * 100;
        const major = scene.order === 1 || scene.order === 9 || scene.order === 18 || scene.order === 26 || scene.order === 33;
        return `
          <i class="rail-tick ${major ? "major" : ""}" style="top:${top}%"></i>
          ${major ? `<span class="rail-label" style="top:${top}%">${pad(scene.order)}</span>` : ""}
        `;
      })
      .join("");

    this.ui.innerHTML = `
      ${navHtml("journey")}
      <div class="chapter">
        <div class="chapter-label" id="chapter-label"></div>
        <h1 id="chapter-title"><span></span><span></span></h1>
        <p class="scene-meta"><strong id="scene-title"></strong><span id="scene-caption"></span></p>
      </div>
      <div class="scene-aside">
        <a class="next-scene" id="next-card" href="#/">
          <small>Tiếp theo</small>
          <b id="next-title"></b>
          <em id="next-caption"></em>
        </a>
        <div class="scene-count">
          <b id="scene-index">01</b>
          <span> / 33 · </span>
          <span id="scene-mood">Ánh sáng ban ngày</span>
        </div>
      </div>
      <div class="rail" aria-hidden="true">
        <div class="rail-line"></div>
        ${ticks}
        <div class="rail-dot" id="rail-dot"></div>
      </div>
      <div class="hint" id="scroll-hint">
        <div class="mouse"></div>
        Cuộn để đi tiếp
      </div>
    `;

    this.ui.querySelector("#next-card")?.addEventListener("click", (event) => {
      event.preventDefault();
      this.markInteraction();
      this.goTo(Math.min(SCENE_COUNT - 1, this.shown + 1));
    });
  }

  bind() {
    const interact = () => this.markInteraction();
    window.addEventListener("wheel", interact, { passive: true });
    window.addEventListener("touchstart", interact, { passive: true });
    window.addEventListener("touchmove", interact, { passive: true });
    window.addEventListener("pointerdown", interact);
    window.addEventListener("scroll", () => {
      this.hideHint();
      const autoplaying = performance.now() - this.lastInteraction >= 5000;
      const matchesAuto = Math.abs(window.scrollY - this.autoScrollY) < 2;
      if (this.ignoreScroll || (autoplaying && matchesAuto)) return;
      this.markInteraction();
    }, { passive: true });
    window.addEventListener("keydown", (event) => {
      if (!this.running) return;
      this.markInteraction();
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        this.goTo(Math.min(SCENE_COUNT - 1, Math.round(this.display) + 1));
      }
      if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        this.goTo(Math.max(0, Math.round(this.display) - 1));
      }
    });
    this.ui.addEventListener("click", (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("a")) this.markInteraction();
    });
  }

  markInteraction() {
    this.lastInteraction = performance.now();
  }

  reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  hideHint() {
    if (this.hintHidden) return;
    this.hintHidden = true;
    this.ui.querySelector("#scroll-hint")?.classList.add("is-hidden");
  }

  sceneHeight() {
    return window.innerHeight;
  }

  target() {
    return clamp(window.scrollY / this.sceneHeight(), 0, SCENE_COUNT - 1);
  }

  goTo(index: number) {
    this.markInteraction();
    this.autoScrollY = index * this.sceneHeight();
    window.scrollTo({ top: this.autoScrollY, behavior: "smooth" });
  }

  async start() {
    cancelAnimationFrame(this.raf);
    this.running = true;
    this.root.classList.remove("hidden");
    document.body.style.overflow = "";
    this.lastInteraction = performance.now();
    this.lastTs = 0;
    this.autoScrollY = window.scrollY;
    preloadAround(0);
    await whenReady(loadImage(0));
    this.paint(0, true);
    this.loop();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.root.classList.add("hidden");
  }

  maybeAutoAdvance(now: number, dt: number) {
    if (this.reducedMotion()) return;
    if (now - this.lastInteraction < 5000) return;
    const max = (SCENE_COUNT - 1) * this.sceneHeight();
    this.autoScrollY = Math.min(max, this.autoScrollY + 0.075 * this.sceneHeight() * dt);
    this.ignoreScroll = true;
    window.scrollTo(0, this.autoScrollY);
    window.setTimeout(() => {
      this.ignoreScroll = false;
    }, 80);
  }

  loop = () => {
    if (!this.running) return;
    const now = performance.now();
    const dt = this.lastTs ? Math.min(0.05, (now - this.lastTs) / 1000) : 0;
    this.lastTs = now;
    if (now - this.lastInteraction >= 5000) this.maybeAutoAdvance(now, dt);
    else this.autoScrollY = window.scrollY;
    const target = this.target();
    this.display += (target - this.display) * (this.reducedMotion() ? 1 : 0.18);
    if (Math.abs(target - this.display) < 0.0008) this.display = target;
    this.paint(this.display, false);
    this.raf = requestAnimationFrame(this.loop);
  };

  setLayer(layer: HTMLImageElement, scene: Scene, index: number) {
    const img = loadImage(index);
    if (!(img.complete && img.naturalWidth > 0)) {
      void whenReady(img).then(() => {
        if (this.running) this.paint(this.display, true);
      });
      return false;
    }
    if (layer.getAttribute("src") !== scene.src) {
      layer.src = scene.src;
      layer.alt = `${scene.title} · ${scene.project}`;
    }
    layer.classList.add("is-ready");
    return true;
  }

  paint(position: number, force: boolean) {
    if (this.painting && !force) return;
    this.painting = true;
    const index = clamp(Math.floor(position), 0, SCENE_COUNT - 1);
    const frac = position - index;
    const nextIndex = Math.min(SCENE_COUNT - 1, index + 1);
    preloadAround(index);

    const currentReady = this.setLayer(this.layerA, scenes[index], index);
    if (currentReady && (force || this.shown !== index)) {
      this.shown = index;
      this.updateCopy(scenes[index], scenes[nextIndex]);
    }

    const nextReady = this.setLayer(this.layerB, scenes[nextIndex], nextIndex);
    if (nextReady) this.nextShown = nextIndex;

    const current = scenes[this.shown >= 0 ? this.shown : index];
    const next = scenes[nextIndex];
    const canBlend = nextReady && nextIndex !== index && this.shown === index;
    const blend = canBlend ? frac : 0;

    const drift = this.reducedMotion() ? 0 : (Math.sin(performance.now() / 9000) * 0.5 + 0.5) * 0.025;
    this.layerA.style.opacity = "1";
    this.layerB.style.opacity = String(blend);
    this.layerA.style.transform = `scale(${1.04 + frac * 0.04 + drift})`;
    this.layerB.style.transform = `scale(${1.07 - blend * 0.03 + drift})`;

    const rail = this.ui.querySelector<HTMLElement>("#rail-dot");
    if (rail) rail.style.top = `${(position / (SCENE_COUNT - 1)) * 100}%`;

    const mood = blend > 0.5 ? next.moodLabel : current.moodLabel;
    const moodEl = this.ui.querySelector("#scene-mood");
    if (moodEl) moodEl.textContent = mood;
    this.painting = false;
  }

  updateCopy(scene: Scene, next: Scene) {
    const chapter = chapterFor(scene.order);
    const label = this.ui.querySelector("#chapter-label");
    const title = this.ui.querySelector("#chapter-title");
    if (label) label.textContent = chapter.label;
    if (title) {
      title.innerHTML = `<span>${chapter.lines[0]}</span><span>${chapter.lines[1]}</span>`;
    }
    const sceneTitle = this.ui.querySelector("#scene-title");
    const sceneCaption = this.ui.querySelector("#scene-caption");
    if (sceneTitle) sceneTitle.textContent = `${scene.project} · ${scene.title}`;
    if (sceneCaption) sceneCaption.textContent = scene.caption;
    const indexEl = this.ui.querySelector("#scene-index");
    if (indexEl) indexEl.textContent = pad(scene.order);
    const nextTitle = this.ui.querySelector("#next-title");
    const nextCaption = this.ui.querySelector("#next-caption");
    if (nextTitle) nextTitle.textContent = next.title;
    if (nextCaption) nextCaption.textContent = next.project;
  }
}

function renderCollection(app: HTMLElement) {
  app.innerHTML = `
    <div class="page-nav">${navHtml("collection")}</div>
    <main class="page">
      <p class="lede">${studio.tagline}</p>
      <h1>Sáu công trình tại Đà Nẵng</h1>
      <p class="lede">Tuyển tập nhà ở của NAW Studio, đi từ mặt tiền trắng dưới trời xanh đến The Lantern House sáng đèn trong đêm.</p>
      <section class="project-grid">
        ${projects
          .map(
            (project) => `
          <a class="project-tile" href="#/cong-trinh/${project.slug}">
            <img src="${project.cover}" alt="${project.name}" />
            <div>
              <h2>${project.name}</h2>
              <p>${project.facts}</p>
            </div>
          </a>`,
          )
          .join("")}
      </section>
      ${footerHtml()}
    </main>
  `;
}

function renderProject(app: HTMLElement, slug: string) {
  const project = projects.find((item) => item.slug === slug);
  if (!project) {
    renderCollection(app);
    return;
  }
  const photos = scenes.filter((scene) => scene.projectSlug === slug);
  app.innerHTML = `
    <div class="page-nav">${navHtml("project")}</div>
    <main class="page">
      <p class="lede">${project.facts}</p>
      <h1>${project.name}</h1>
      <p class="lede">${project.summary}</p>
      <section class="gallery">
        ${photos
          .map(
            (scene) => `
          <figure>
            <img src="${scene.src}" alt="${scene.title}" />
            <figcaption>
              <strong>${scene.title}</strong>
              <span>${scene.caption}</span>
            </figcaption>
          </figure>`,
          )
          .join("")}
      </section>
      ${footerHtml()}
    </main>
  `;
}

function renderContact(app: HTMLElement) {
  app.innerHTML = `
    <div class="page-nav">${navHtml("contact")}</div>
    <main class="page">
      <p class="lede">${studio.tagline}</p>
      <h1>Liên hệ NAW Studio</h1>
      <p class="lede">Kiến trúc sư chủ trì: ${studio.lead}. Studio thiết kế nhà ở nhiệt đới đương đại tại Đà Nẵng.</p>
      <div class="contact-list">
        <p><small>Địa điểm</small>${studio.location}</p>
        <p><small>Điện thoại</small><a href="${studio.phoneHref}">${studio.phone}</a></p>
        <p><small>Email</small><a href="mailto:${studio.email}">${studio.email}</a></p>
        <p><small>Facebook</small><a href="${studio.facebook}" target="_blank" rel="noreferrer">facebook.com/NAWstudio.Architect</a></p>
      </div>
      ${footerHtml()}
    </main>
  `;
}

async function boot() {
  const app = document.querySelector<HTMLElement>("#app")!;
  const loader = document.createElement("div");
  loader.className = "loader";
  loader.innerHTML = `
    <div>
      <div class="loader-mark">NAW</div>
      <div class="loader-bar"><span id="loader-fill"></span></div>
    </div>
  `;
  document.body.appendChild(loader);

  const fill = loader.querySelector<HTMLElement>("#loader-fill")!;
  let loaded = 0;
  await Promise.all(
    scenes.slice(0, 4).map(async (_, index) => {
      await whenReady(loadImage(index));
      loaded += 1;
      fill.style.width = `${(loaded / 4) * 100}%`;
    }),
  );
  scenes.forEach((_, index) => {
    if (index >= 4) loadImage(index);
  });

  const journeyHost = document.createElement("div");
  journeyHost.id = "journey-host";
  const pageHost = document.createElement("div");
  pageHost.id = "page-host";
  app.append(journeyHost, pageHost);
  const journey = new Journey(journeyHost);

  const sync = async () => {
    const current = route();
    if (current.name === "journey") {
      pageHost.innerHTML = "";
      pageHost.classList.add("hidden");
      await journey.start();
    } else {
      journey.stop();
      pageHost.classList.remove("hidden");
      document.body.style.overflow = "";
      window.scrollTo(0, 0);
      if (current.name === "collection") renderCollection(pageHost);
      if (current.name === "project") renderProject(pageHost, current.slug);
      if (current.name === "contact") renderContact(pageHost);
    }
  };

  window.addEventListener("hashchange", () => {
    void sync();
  });
  await sync();
  loader.classList.add("is-done");
}

void boot();
