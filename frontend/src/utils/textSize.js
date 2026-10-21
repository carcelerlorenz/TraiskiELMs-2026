// "Text size" in the profile menu, for anyone who finds the portal's text too
// small. It sets the page's base font size, and since every size and space
// in the portal is measured from it, the whole portal grows like zooming in.
// Saved per device, like dark mode.

export const textSizes = [
  ["default", "Default", "100%"],
  ["large", "Large", "112.5%"],
  ["larger", "Larger", "125%"],
];

const storageKey = "traiski-text-size";

export function savedTextSize() {
  try {
    const saved = localStorage.getItem(storageKey);
    return textSizes.some(([key]) => key === saved) ? saved : "default";
  } catch {
    return "default";
  }
}

export function applyTextSize(size) {
  const [key, , percent] = textSizes.find(([name]) => name === size) ?? textSizes[0];
  document.documentElement.style.fontSize = key === "default" ? "" : percent;
  try {
    localStorage.setItem(storageKey, key);
  } catch {
    // Private windows may refuse; the size still applies until the page closes.
  }
}
