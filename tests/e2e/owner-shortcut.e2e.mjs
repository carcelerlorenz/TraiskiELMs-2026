// Browser test: owner shortcut. Run from tests/e2e (see README).
import { chromium } from "playwright-core";
let pass = 0, total = 0;
const check = (n, ok, x = "") => { total++; if (ok) pass++; console.log(ok ? "PASS" : "FAIL", n, x); };
const lights = [[303, 1323], [866, 1133], [875, 1478]]; // in the 1400 x 2489 webp
const b = await chromium.launch(); const errors = [];
const open = async (w, h) => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://localhost:5173/"); await p.waitForTimeout(1500);
  return p;
};
const dialogOpen = (p) => p.getByRole("dialog", { name: "System owner login" }).isVisible().catch(() => false);
const spots = (p) => p.locator("section span[aria-hidden=true].z-10");
const clickLights = async (p, order, gap = 200) => {
  for (const i of order) { await spots(p).nth(i).click(); await p.waitForTimeout(gap); }
};
try {
  for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1440]]) {
    const p = await open(w, h);
    check(`${w}x${h}: 3 hotspots`, await spots(p).count() === 3);
    // where the light really is on screen, from the image's box and cover crop
    const img = await p.locator("img[alt^='San Rafael']").boundingBox();
    const scale = Math.max(img.width / 1400, img.height / 2489);
    const offX = img.x + (img.width - 1400 * scale) / 2, offY = img.y + (img.height - 2489 * scale) / 2;
    for (let i = 0; i < 3; i++) {
      const box = await spots(p).nth(i).boundingBox();
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      const ex = offX + lights[i][0] * scale, ey = offY + lights[i][1] * scale;
      check(`${w}x${h}: light ${i + 1} centered (off by ${Math.hypot(cx - ex, cy - ey).toFixed(1)} px, spot ${box.width.toFixed(0)} px)`, Math.hypot(cx - ex, cy - ey) < 2);
      await p.screenshot({ path: `spot-${w}-${i + 1}.png`, clip: { x: cx - 40, y: cy - 40, width: 80, height: 80 } });
    }
    const style = await spots(p).first().evaluate((el) => { const s = getComputedStyle(el); return { cursor: s.cursor, outline: s.outlineStyle, title: el.title, tab: el.tabIndex, bg: s.backgroundColor }; });
    check(`${w}x${h}: invisible (no cursor, outline, tooltip, focus)`, ["auto", "default"].includes(style.cursor) && style.outline === "none" && !style.title && style.tab === -1 && style.bg === "rgba(0, 0, 0, 0)", JSON.stringify(style));
    if (w === 1366) {
      // the flame does nothing on desktop
      const flame = p.locator("span.relative.grid.rounded-full span[aria-hidden=true]");
      check("desktop: no flame spot", await flame.count() === 0);
      await clickLights(p, [0, 1, 2, 0, 1]);
      check("5 of 6 clicks: nothing yet", !(await dialogOpen(p)));
      await clickLights(p, [2]); await p.waitForTimeout(400);
      check("1-2-3-1-2-3: 'System owner login' opens", await dialogOpen(p));
      await p.screenshot({ path: "lights-open.png" });
      await p.keyboard.press("Escape"); await p.waitForTimeout(400);
      await p.waitForTimeout(2300); await clickLights(p, [0, 1, 2, 0, 2, 1, 2]); await p.waitForTimeout(400);
      check("wrong light (3 instead of 2): no pop-up", !(await dialogOpen(p)));
      await clickLights(p, [0, 1, 2]); await p.waitForTimeout(2300); await clickLights(p, [0, 1, 2]); await p.waitForTimeout(400);
      check("pause over 2 seconds: no pop-up", !(await dialogOpen(p)));
      await p.waitForTimeout(2300); await clickLights(p, [0, 1, 2, 0, 1, 2], 1300); await p.waitForTimeout(300);
      check("all gaps under 2 s but over 6 s in total: no pop-up", !(await dialogOpen(p)));
      await p.waitForTimeout(2300); await p.mouse.click(300, 300); await p.mouse.click(600, 600);
      await clickLights(p, [0, 1, 2, 0, 1, 2]); await p.waitForTimeout(400);
      check("after a failed try, the right sequence still works", await dialogOpen(p));
    }
    await p.close();
  }
  // phones and small windows: the flame
  for (const [w, h] of [[390, 844], [900, 700]]) {
    const p = await open(w, h);
    check(`${w}x${h}: no light spots`, await spots(p).count() === 0);
    const flame = p.locator("span.relative.grid.rounded-full span[aria-hidden=true]").first();
    for (let i = 0; i < 5; i++) await flame.click();
    await p.waitForTimeout(400);
    check(`${w}x${h}: flame 5 clicks opens the pop-up`, await dialogOpen(p));
    await p.close();
  }
} finally {
  console.log(`${pass}/${total} passed; page errors:`, errors.length ? errors : "none");
  await b.close();
}
