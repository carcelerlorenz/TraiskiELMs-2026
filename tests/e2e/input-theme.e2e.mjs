// Browser test: every input follows the theme. Run from tests/e2e (see README).
//
// In light mode a field is light with dark text; in dark mode it is dark with
// light text. Two things used to break that. The page never said
// `color-scheme: light`, so a computer set to dark had the browser paint its
// own parts of a form dark while the page stayed light (the black "Email or
// username" box, and the school email and mobile numbers in the admin form).
// And the login screens were written with hex colours instead of the app's
// own classes, so the dark theme never reached them.
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const jwt = require("jsonwebtoken"); const crypto = require("crypto");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

// Is this colour light or dark? Fields must match the mode they are shown in.
const luminance = (css) => {
  // Tailwind writes some colours as oklch(L ...), where L is already 0 to 1.
  const oklch = css.match(/^oklch\(\s*([\d.]+)/);
  if (oklch) return Number(oklch[1]);
  const [r, g, b] = (css.match(/[\d.]+/g) ?? [255, 255, 255]).map(Number);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
const isLight = (css) => luminance(css) > 0.6;
const isDark = (css) => luminance(css) < 0.45;

const username = "zz.audit.theme";
let userId = null; let browser = null;
try {
  await db.query("DELETE FROM users WHERE username = ?", [username]);
  const [made] = await db.query(
    "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Theme', ?, ?, 'x', 'admin', 'active')",
    [`${username}@srtvhs.edu.ph`, username]
  );
  userId = made.insertId;
  const info = await fetch("http://localhost:4000/api/auth/privacy").then((r) => r.json());
  const jti = crypto.randomUUID();
  await db.query(
    "INSERT INTO user_profiles (user_id, current_session_jti, privacy_version, privacy_accepted_at, must_change_password) VALUES (?, ?, ?, NOW(), 0)",
    [userId, jti, info.data.version]
  );
  const token = jwt.sign({ user_id: userId, username, email: `${username}@srtvhs.edu.ph`, role: "admin" }, process.env.JWT_SECRET, { expiresIn: "1d", jwtid: jti });

  browser = await chromium.launch();
  const errors = [];

  // `osScheme` is the computer's dark setting, which is what used to leak
  // through; `theme` is the app's own switch.
  const look = async (page, selector) =>
    page.locator(selector).first().evaluate((el) => {
      const own = getComputedStyle(el);
      // A field inside a box with "+63" or "@srtvhs.edu.ph" beside it draws
      // nothing itself: the box behind it carries the colour.
      const painted = own.backgroundColor === "rgba(0, 0, 0, 0)" ? getComputedStyle(el.parentElement).backgroundColor : own.backgroundColor;
      return { bg: painted, text: own.webkitTextFillColor || own.color };
    });

  // The login screens are light whatever the theme, so they are checked with
  // the app's own switch left over from a dark session too: logging out keeps
  // traiski-theme, which puts .dark on <html> while these screens stay light.
  for (const [osScheme, appTheme] of [["dark", null], ["light", null], ["light", "dark"]]) {
    // ---------------------------------------------------- login + recovery
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, colorScheme: osScheme });
    if (appTheme) await context.addInitScript((mode) => localStorage.setItem("traiski-theme", mode), appTheme);
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://localhost:5173/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    const where = appTheme === "dark" ? "after logging out of dark mode" : `computer set to ${osScheme}`;

    // The labels and the subtitle must stay readable on the light panel.
    const readable = await page.evaluate(() => {
      const pick = (re, tags) => [...document.querySelectorAll(tags)].find((n) => re.test(n.textContent) && n.children.length === 0);
      const lum = (css) => {
        const ok = css.match(/^oklch\(\s*([\d.]+)/);
        if (ok) return Number(ok[1]);
        const [r, g, b] = (css.match(/[\d.]+/g) ?? [0, 0, 0]).map(Number);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      };
      const label = [...document.querySelectorAll("label")].find((l) => /Email or username/.test(l.textContent));
      const sub = pick(/TraiSki Learning Management System/, "p,span,h2,h3");
      return { label: label && lum(getComputedStyle(label).color), sub: sub && lum(getComputedStyle(sub).color) };
    });
    check(`login (${where}): the "Email or username" label is readable`, readable.label !== undefined && readable.label < 0.5, `luminance ${readable.label}`);

    const login = await look(page, "#login-account, input[autocomplete='username']");
    check(`login (${where}): the account field is light with dark text`, isLight(login.bg) && isDark(login.text), JSON.stringify(login));

    await page.locator("text=Can't access your account?").first().click();
    await page.waitForTimeout(1200);
    const idle = await look(page, "#recover-identifier");
    check(`recovery (${where}): the field is light`, isLight(idle.bg) && isDark(idle.text), JSON.stringify(idle));
    await page.locator("#recover-identifier").click();
    await page.locator("#recover-identifier").fill("adrian.cruz@srtvhs.edu.ph");
    await page.waitForTimeout(400);
    const typed = await look(page, "#recover-identifier");
    check(`recovery (${where}): still light once typed in`, isLight(typed.bg) && isDark(typed.text), JSON.stringify(typed));
    await page.screenshot({ path: `theme-login-${osScheme}-${appTheme ?? "default"}.png` });
    await context.close();
  }

  // ----------------------------------------------- the admin form, both themes
  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, colorScheme: "dark" });
    await context.addCookies([
      { name: "traiski_token", value: token, domain: "localhost", path: "/" },
      { name: "traiski_session", value: "1", domain: "localhost", path: "/" },
    ]);
    await context.addInitScript(([n, id, mode]) => {
      localStorage.setItem("user", JSON.stringify({ user_id: id, username: n, email: `${n}@srtvhs.edu.ph`, role: "admin", pendingStep: null }));
      localStorage.setItem("traiski-remember", "1");
      localStorage.setItem("traiski-theme", mode);
    }, [username, userId, theme]);
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://localhost:5173/user-management", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);

    const on = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    check(`the app is in ${theme} mode`, on === (theme === "dark"), `html.dark = ${on}`);

    await page.locator('button:has-text("Add account"), button:has-text("Add a student")').first().click();
    await page.waitForTimeout(1500);

    const want = theme === "light" ? isLight : isDark;
    const wantText = theme === "light" ? isDark : isLight;
    for (const [label, selector] of [
      ["username (plain)", "#account-username"],
      ["school email (with @srtvhs.edu.ph)", "#account-emailName"],
      ["mobile number (with +63)", "#account-contactNumber"],
    ]) {
      const v = await look(page, selector);
      check(`${theme} mode: ${label} matches the theme`, want(v.bg) && wantText(v.text), JSON.stringify(v));
    }
    await page.screenshot({ path: `theme-admin-${theme}.png` });
    await context.close();
  }

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  if (browser) await browser.close();
  if (userId) {
    await db.query("DELETE FROM user_profiles WHERE user_id = ?", [userId]);
    await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
  }
  console.log(`${pass}/${total} passed; removed the test account`);
  await db.end();
}
