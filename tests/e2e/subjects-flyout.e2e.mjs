// Browser test: the student sidebar's Subjects pop-out (fits the window at
// 80-125% zoom on 1366x768 and 1920x1080 with 6 and 12 subjects; hover,
// keyboard and touch; Subjects active only on subject pages) and the
// "Pending approval" note's contrast. Run from tests/e2e (see README).
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { agreeToPrivacy } from "./helpers.mjs";
import { chromium } from "playwright-core";
const backend = process.argv[2] ?? fileURLToPath(new URL("../../backend", import.meta.url));
const require = createRequire(backend + "/package.json");
require("dotenv").config({ path: backend + "/.env", quiet: true });
const mysql = require("mysql2/promise"); const bcrypt = require("bcrypt");
const db = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME, port: process.env.DB_PORT });
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const startedAt = new Date(Date.now() - 2000);
const pw = "Flyout!Check2026";
const [r] = await db.query("INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES ('Audit', 'Flyout', 'zz.audit.flyout@srtvhs.edu.ph', 'zz.audit.flyout', ?, 'student', 'active')", [await bcrypt.hash(pw, 10)]);
const student = r.insertId;
await db.query("INSERT INTO user_profiles (user_id, is_owner, must_change_password) VALUES (?, 0, 0)", [student]);
await agreeToPrivacy(db);
await db.query("INSERT INTO app_settings (setting_key, setting_value) VALUES ('otp_channel', 'off') ON DUPLICATE KEY UPDATE setting_value = 'off'");
// One class per subject: the first 12 subjects that have an active class.
const [classes] = await db.query(`SELECT MIN(c.class_id) class_id FROM classes c JOIN subjects s ON s.subject_id = c.subject_id
                                  WHERE s.status = 'active' AND c.status = 'active' GROUP BY c.subject_id ORDER BY MIN(c.class_id) LIMIT 12`);
const enroll = async (count) => {
  await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [student]);
  await db.query("INSERT INTO class_enrollments (class_id, student_id) VALUES ?", [classes.slice(0, count).map((c) => [c.class_id, student])]);
};
const lum = (rgb) => { const c = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const b = await chromium.launch(); const errors = [];
const login = async (ctx) => {
  const p = await ctx.newPage(); p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1000);
  await p.getByLabel(/Email or username/i).fill("zz.audit.flyout"); await p.locator("input[type=password]").fill(pw);
  await p.getByRole("button", { name: "Log in", exact: true }).click(); await p.waitForTimeout(3500);
  if (!(await p.locator("aside").count())) { await p.screenshot({ path: "screenshots/flyout-login.png" }); console.log((await p.locator("body").innerText()).slice(0, 400)); }
  return p;
};
const subjectsButton = (p) => p.locator("aside").getByRole("button", { name: "Subjects", exact: true });
const flyout = (p) => p.locator("#subjects-flyout");
try {
  // Each screen at each zoom: the browser's zoom is a smaller CSS window at a
  // higher pixel ratio. Heights are the page area (window minus browser bars).
  const screens = [["1366x768", 1366, 657], ["1920x1080", 1920, 969]];
  for (const count of [6, Math.min(12, classes.length)]) {
    await enroll(count);
    for (const [name, width, height] of screens) {
      for (const zoom of [0.8, 1, 1.1, 1.25]) {
        const viewport = { width: Math.round(width / zoom), height: Math.round(height / zoom) };
        const ctx = await b.newContext({ viewport, deviceScaleFactor: zoom }); const p = await login(ctx);
        await subjectsButton(p).hover(); await p.waitForTimeout(250);
        const box = await flyout(p).boundingBox();
        const fits = box && box.y >= 0 && box.x >= 0 && box.y + box.height <= viewport.height + 0.5 && box.x + box.width <= viewport.width + 0.5;
        const rows = await flyout(p).getByRole("menuitem").count();
        const list = flyout(p).locator("[data-subject-list]");
        const scrolls = await list.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
        // Scrolled to the bottom: the header is still at the top.
        await list.evaluate((el) => { el.scrollTop = el.scrollHeight; });
        const header = await flyout(p).getByText(/Enrolled ·/).boundingBox();
        const headerKept = header && Math.abs(header.y - box.y) < 3;
        const lastRow = await flyout(p).getByRole("menuitem").last().boundingBox();
        check(`${count} subjects, ${name} at ${zoom * 100}%: fits the window, all ${count} rows reachable, header stays`, fits && rows === count && headerKept && lastRow.y + lastRow.height <= box.y + box.height + 1,
          `rows ${rows}, box ${JSON.stringify(box && { y: Math.round(box.y), h: Math.round(box.height) })} of ${viewport.height}, scrolls ${scrolls}`);
        if (zoom === 1.25 && name === "1366x768") await p.screenshot({ path: `screenshots/subjects-flyout-${count}-1366-125.png` });
        await ctx.close();
      }
    }
  }

  // Low on the screen (short window, scrolled sidebar): moves up instead of off the bottom.
  {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 420 } }); const p = await login(ctx);
    await subjectsButton(p).hover(); await p.waitForTimeout(250);
    const box = await flyout(p).boundingBox(); const item = await subjectsButton(p).boundingBox();
    check("short window: stays on screen and below the top bar", box.y + box.height <= 420.5 && box.y >= 70, `top ${Math.round(box.y)}, bottom ${Math.round(box.y + box.height)}, item ${Math.round(item.y)}`);
    // Resize (or zoom): placed again.
    await p.setViewportSize({ width: 1100, height: 700 }); await p.waitForTimeout(250);
    const after = await flyout(p).boundingBox();
    check("resize: placed again (taller window, taller list)", after && after.height > box.height && after.y + after.height <= 700.5, `${Math.round(box.height)} -> ${Math.round(after?.height)}`);
    await ctx.close();
  }

  // Hover, timing and closing.
  const ctx = await b.newContext({ viewport: { width: 1366, height: 657 } }); const p = await login(ctx);
  check("closed until hovered", await flyout(p).count() === 0);
  await subjectsButton(p).hover(); await p.waitForTimeout(150);
  check("opens on hover", await flyout(p).isVisible());
  // Across the gap into the pop-out: stays open.
  const fb = await flyout(p).boundingBox();
  await p.mouse.move(fb.x + 40, fb.y + 60, { steps: 4 }); await p.waitForTimeout(400);
  check("moving onto the pop-out keeps it open", await flyout(p).isVisible());
  await p.mouse.move(fb.x + fb.width + 200, fb.y + 60); await p.waitForTimeout(100);
  const stillOpen = await flyout(p).count() === 1;
  await p.waitForTimeout(300);
  check("leaves: closes after about 200 ms", stillOpen && await flyout(p).count() === 0);
  await subjectsButton(p).hover(); await p.waitForTimeout(150);
  await p.keyboard.press("Escape"); await p.waitForTimeout(100);
  check("Escape closes it", await flyout(p).count() === 0);
  const rehover = async () => { await p.mouse.move(900, 400); await p.waitForTimeout(300); await subjectsButton(p).hover(); await p.waitForTimeout(150); };
  await rehover();
  await flyout(p).hover();
  await p.mouse.wheel(0, 200); await p.waitForTimeout(100);
  check("scrolling inside the list keeps it open", await flyout(p).count() === 1);
  await p.locator("main").first().click({ position: { x: 600, y: 300 } }); await p.waitForTimeout(100);
  check("a click elsewhere closes it", await flyout(p).count() === 0);
  await rehover();
  await p.mouse.move(900, 400); await p.mouse.wheel(0, 300); await p.waitForTimeout(150);
  check("page scroll closes it", await flyout(p).count() === 0);
  await p.locator("aside").getByRole("button", { name: "Peer Learning", exact: true }).click(); await p.waitForTimeout(1500);
  check("Subjects not active on Peer Learning", await subjectsButton(p).getAttribute("aria-current") === null && await p.locator("aside").getByRole("button", { name: "Peer Learning", exact: true }).getAttribute("aria-current") === "page");
  await rehover();
  const first = await flyout(p).getByRole("menuitem").first().innerText();
  await flyout(p).getByRole("menuitem").first().click(); await p.waitForTimeout(1500);
  check("choosing a subject opens it and closes the pop-out", await flyout(p).count() === 0 && (await p.locator("main").first().innerText()).includes(first.split("\n")[0]));
  check("Subjects active on a subject page", await subjectsButton(p).getAttribute("aria-current") === "page");

  // Keyboard.
  await p.mouse.move(900, 400);
  await p.locator("aside").getByRole("button", { name: "Dashboard", exact: true }).focus();
  await p.keyboard.press("Tab"); await p.waitForTimeout(150);
  check("keyboard focus on Subjects opens it", await flyout(p).isVisible());
  await p.keyboard.press("Enter"); await p.waitForTimeout(100);
  const focused = await p.evaluate(() => document.activeElement?.closest("#subjects-flyout") !== null && document.activeElement?.getAttribute("role") === "menuitem");
  await p.keyboard.press("ArrowDown"); await p.waitForTimeout(50);
  const second = await p.evaluate(() => [...document.querySelectorAll("#subjects-flyout [role=menuitem]")].indexOf(document.activeElement));
  check("Enter moves into the list; Down goes to the next subject", focused && second === 1);
  await p.keyboard.press("Escape"); await p.waitForTimeout(100);
  check("Escape closes it and focus is back on Subjects", await flyout(p).count() === 0 && await subjectsButton(p).evaluate((el) => el === document.activeElement));
  await p.keyboard.press("Enter"); await p.waitForTimeout(100);
  await p.keyboard.press("Tab"); await p.waitForTimeout(150);
  const next = await p.evaluate(() => document.activeElement?.textContent?.trim());
  check("Tab closes it and goes on to the next item", await flyout(p).count() === 0 && /My Schedule/.test(next), next);

  // "Pending approval. Visible only to you." readable in light and dark mode.
  const [[subject]] = await db.query("SELECT c.subject_id FROM classes c WHERE c.class_id = ?", [classes[0].class_id]);
  await db.query("INSERT INTO discussions (subject_id, created_by, title, content, type, status) VALUES (?, ?, 'Audit pending post', 'Waiting for approval.', 'question', 'pending')", [subject.subject_id, student]);
  for (const theme of ["light", "dark"]) {
    await p.evaluate((value) => localStorage.setItem("traiski-theme", value), theme);
    await p.reload(); await p.waitForTimeout(2500);
    await p.locator("aside").getByRole("button", { name: "Peer Learning", exact: true }).click(); await p.waitForTimeout(1800);
    const note = p.locator("article", { hasText: "Audit pending post" }).locator("div", { hasText: /^Pending approval\. Visible only to you\./ }).last();
    // Computed colours can be oklch(); a canvas turns them into rgb.
    const colors = await note.evaluate((el) => {
      const rgb = (value) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = value; c.fillRect(0, 0, 1, 1); return `rgb(${[...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(", ")})`; };
      return { color: rgb(getComputedStyle(el).color), background: rgb(getComputedStyle(el).backgroundColor) };
    });
    const ratio = contrast(colors.color, colors.background);
    check(`pending note contrast in ${theme} mode is at least 4.5:1 (WCAG AA)`, ratio >= 4.5, `${ratio.toFixed(2)}:1 ${colors.color} on ${colors.background}`);
    await note.screenshot({ path: `screenshots/pending-note-${theme}.png` });
  }
  await ctx.close();

  // Touch: a tap opens the Subjects page (no hover pop-out).
  const touch = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const t = await login(touch);
  await t.getByRole("button", { name: /Open navigation|menu/i }).first().tap().catch(() => {}); await t.waitForTimeout(500);
  await subjectsButton(t).tap(); await t.waitForTimeout(1500);
  check("touch: tapping Subjects opens the Subjects page", await flyout(t).count() === 0 && await subjectsButton(t).getAttribute("aria-current") === "page");
  await touch.close();
} finally {
  await db.query("DELETE FROM app_settings WHERE setting_key = 'otp_channel'");
  await db.query("DELETE FROM discussions WHERE created_by = ?", [student]);
  await db.query("DELETE FROM class_enrollments WHERE student_id = ?", [student]);
  for (const table of ["school_mail", "sign_in_challenges", "user_sessions", "login_events", "notifications", "user_profiles"]) await db.query(`DELETE FROM ${table} WHERE user_id = ?`, [student]).catch(() => {});
  await db.query("DELETE FROM users WHERE user_id = ?", [student]);
  await db.query("DELETE FROM login_failures WHERE bucket LIKE '%zz.audit.flyout%' OR bucket = ?", [`login-user:${student}`]);
  await db.query("DELETE FROM activity_logs WHERE created_at >= ? AND actor_id = ?", [startedAt, student]);
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close(); await db.end();
}
