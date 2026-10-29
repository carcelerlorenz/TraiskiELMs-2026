// Passes a value to the next page (read once), e.g. Reports -> Content Monitoring.
const prefix = "traiski-handoff:";

export function handOff(name, value) {
  try {
    sessionStorage.setItem(prefix + name, JSON.stringify(value));
  } catch {
    // storage blocked: the page just opens unfiltered
  }
}

export function takeHandOff(name) {
  try {
    const value = sessionStorage.getItem(prefix + name);
    sessionStorage.removeItem(prefix + name);
    return value === null ? null : JSON.parse(value);
  } catch {
    return null;
  }
}
