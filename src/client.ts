import { THEME_STORAGE_KEY } from "./theme";

const root = document.documentElement;
const themeToggle = document.querySelector<HTMLButtonElement>("#theme-toggle");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const isDark = () =>
  root.dataset.theme === "dark" || (!root.dataset.theme && systemTheme.matches);

function updateThemeControl() {
  const dark = isDark();
  themeToggle?.setAttribute("aria-checked", String(dark));
  themeToggle?.setAttribute(
    "title",
    `Switch to ${dark ? "light" : "dark"} mode`,
  );
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", dark ? "#000000" : "#ffffff");
}

updateThemeControl();
if (themeToggle) {
  themeToggle.hidden = false;
  themeToggle.addEventListener("pointerdown", () => {
    themeToggle.dataset.motion = "animate";
  });
  themeToggle.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") {
      themeToggle.dataset.motion = "instant";
    }
  });
  themeToggle.addEventListener("click", (event) => {
    themeToggle.dataset.motion = event.detail === 0 ? "instant" : "animate";
    const theme = isDark() ? "light" : "dark";
    root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* Preference still works when storage is unavailable. */
    }
    updateThemeControl();
  });
}
systemTheme.addEventListener("change", updateThemeControl);

for (const scrollArea of document.querySelectorAll<HTMLElement>(
  ".table-scroll",
)) {
  const updateOverflow = () => {
    const overflowing = scrollArea.scrollWidth > scrollArea.clientWidth + 1;
    scrollArea.parentElement?.setAttribute(
      "data-overflow",
      String(overflowing),
    );
    scrollArea.tabIndex = overflowing ? 0 : -1;
  };
  updateOverflow();
  new ResizeObserver(updateOverflow).observe(scrollArea);
}

const dialog = document.querySelector<HTMLDialogElement>("#image-dialog");
const preview = document.querySelector<HTMLImageElement>("#image-dialog-image");
const caption = document.querySelector<HTMLElement>("#image-dialog-caption");
const original = document.querySelector<HTMLAnchorElement>(
  "#image-dialog-original",
);

if (
  dialog &&
  preview &&
  caption &&
  original &&
  typeof dialog.showModal === "function"
) {
  let lastTrigger: HTMLAnchorElement | undefined;
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "[data-image-preview]",
  )) {
    link.setAttribute("role", "button");
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const image = link.querySelector("img");
      if (!image) return;
      event.preventDefault();
      lastTrigger = link;
      preview.src = image.currentSrc || image.src;
      preview.alt = image.alt;
      caption.textContent = image.alt;
      original.href = link.href;
      dialog.showModal();
      root.classList.add("image-preview-open");
    });
    link.addEventListener("keydown", (event) => {
      if (event.key === " ") {
        event.preventDefault();
        link.click();
      }
    });
  }
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    root.classList.remove("image-preview-open");
    preview.removeAttribute("src");
    lastTrigger?.focus({ preventScroll: true });
  });
}
