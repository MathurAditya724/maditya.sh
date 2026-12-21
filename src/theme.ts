export const THEME_STORAGE_KEY = "maditya-theme";

// Run before the stylesheet so a saved preference is applied on first paint.
export const themeInitScript = `try{const theme=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(theme==="light"||theme==="dark")document.documentElement.dataset.theme=theme}catch{}`;
