// Browser test: the hidden way to the "System owner login". Run from
// tests/e2e (see README).
//
// The bottom-right corner of the window, tapped 6 times. The corner is the
// same place on a phone and on a computer. It replaced two separate secrets
// (3 wall lights in the photo on a computer, 5 taps on the logo's flame on a
// phone). It replaced two separate secrets (3
// wall lights in the photo on a computer, 5 taps on the logo's flame on a
// phone). It is only a shortcut to the form: the server decides who may log
// in either way.
import { chromium, devices } from "playwright-core";
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };

const browser = await chromium.launch();
const errors = [];
const dialogOpen = (page) => page.getByRole("dialog", { name: "System owner login" }).isVisible().catch(() => false);
// The invisible square pinned to the bottom-right corner.
const spots = (page) => page.locator("span[aria-hidden=true].fixed.bottom-0.right-0");
const tapMany = async (page, spot, times, gap = 130) => {
  for (let i = 0; i < times; i += 1) { await spot.click(); await page.waitForTimeout(gap); }
};

try {
  // ------------------------------------------------------------ a phone
  const phone = await browser.newContext({ ...devices["Pixel 7"] });
  const mobile = await phone.newPage();
  mobile.on("pageerror", (e) => errors.push(e.message));
  await mobile.goto("http://localhost:5173/");
  await mobile.waitForTimeout(2000);

  const onPhone = spots(mobile).filter({ visible: true });
  check("phone: the corner has a tap spot", (await onPhone.count()) >= 1, `${await onPhone.count()} visible`);
  check("phone: it is hidden from screen readers", (await onPhone.first().getAttribute("aria-hidden")) === "true");
  check("phone: it cannot be reached with Tab", (await onPhone.first().getAttribute("tabindex")) === null);
  check("phone: double-tap zoom will not swallow the taps", /manipulation/.test(await onPhone.first().evaluate((el) => getComputedStyle(el).touchAction)), await onPhone.first().evaluate((el) => getComputedStyle(el).touchAction));

  // Five taps are not enough.
  for (let i = 0; i < 5; i += 1) { await onPhone.first().tap(); await mobile.waitForTimeout(120); }
  check("phone: five taps do nothing", !(await dialogOpen(mobile)));
  // The sixth opens it, by real touch.
  await onPhone.first().tap();
  await mobile.waitForTimeout(700);
  check("phone: six taps open the System owner login", await dialogOpen(mobile));

  // A pause in the middle of the six starts the count over.
  await mobile.reload();
  await mobile.waitForTimeout(2000);
  const again = spots(mobile).filter({ visible: true }).first();
  for (let i = 0; i < 3; i += 1) { await again.tap(); await mobile.waitForTimeout(120); }
  await mobile.waitForTimeout(3400);
  for (let i = 0; i < 3; i += 1) { await again.tap(); await mobile.waitForTimeout(120); }
  check("phone: a pause over 3 seconds starts the count over", !(await dialogOpen(mobile)));
  for (let i = 0; i < 3; i += 1) { await again.tap(); await mobile.waitForTimeout(120); }
  await mobile.waitForTimeout(700);
  check("phone: finishing the six without a pause opens it", await dialogOpen(mobile));
  await phone.close();

  // -------------------------------------------------------- a computer
  for (const [w, h] of [[1366, 768], [1920, 1080]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://localhost:5173/");
    await page.waitForTimeout(1800);

    const spot = spots(page).filter({ visible: true }).first();
    check(`${w}x${h}: the corner has a tap spot`, (await spot.count()) === 1);
    await tapMany(page, spot, 5);
    check(`${w}x${h}: five clicks do nothing`, !(await dialogOpen(page)));
    await spot.click();
    await page.waitForTimeout(700);
    check(`${w}x${h}: six clicks open the System owner login`, await dialogOpen(page));
    await context.close();
  }

  // ------------------------------------------- nothing gives it away
  const plain = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await plain.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://localhost:5173/");
  await page.waitForTimeout(1800);
  const spot = spots(page).filter({ visible: true }).first();
  const where = await spot.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
  });
  // A gap the width of the scrollbar is the page's edge, not a misplacement.
  check("it sits in the bottom-right corner", where.right <= 20 && where.bottom === 0, JSON.stringify(where));
  check("it is a small square, not a wide strip", where.w <= 80 && where.h <= 80, `${where.w}x${where.h}`);
  // Nothing that can be pressed hides underneath it.
  const covered = await page.evaluate(() => {
    const el = document.elementFromPoint(innerWidth - 32, innerHeight - 32);
    return el?.getAttribute("aria-hidden") === "true";
  });
  check("the corner is the thing under the pointer there", covered);
  check("the Log in button still works with the spot on the page", await page.getByRole("button", { name: "Log in", exact: true }).isEnabled());
  check("the spot shows no pointer cursor", (await spot.evaluate((el) => getComputedStyle(el).cursor)) !== "pointer");
  check("it has no title to hover", (await spot.getAttribute("title")) === null);
  check("the owner login is not on the page until it is opened", !(await dialogOpen(page)));
  // Tabbing through the page never lands on it.
  let landed = false;
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => document.activeElement?.getAttribute("aria-hidden") === "true")) landed = true;
  }
  check("tabbing never lands on it", !landed);
  await plain.close();

  check("no page errors", errors.length === 0, errors.join(" | "));
} finally {
  await browser.close();
  console.log(`${pass}/${total} passed`);
}
