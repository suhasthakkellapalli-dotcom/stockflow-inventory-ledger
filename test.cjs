const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
(async () => {
  const child = spawn(...["java", ["-cp", ".;h2.jar", "StockFlow"]], {
    stdio: "inherit",
    env: { ...process.env, ...{ STOCK_DB: "jdbc:h2:mem:test" } },
  });
  let browser;
  try {
    browser = await chromium.launch({ channel: "msedge" });
    const p = await browser.newPage();
    p.setDefaultTimeout(12000);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const url = "http://127.0.0.1:4313";
    for (let i = 0; i < 60; i++) {
      if (child.exitCode !== null) throw Error("Server stopped");
      try {
        await p.goto(url);
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    const click = (id) => p.click("#" + id),
      fill = (id, v) => p.fill("#" + id, v),
      see = (t) => p.getByText(t, { exact: false }).first().waitFor();
    await fill("sku", "USB-C");
    await fill("units", "10");
    await click("move button");
    await see("10 units");
    await p.selectOption("#direction", "Issue");
    await fill("units", "7");
    await click("move button");
    await see("Reorder · 3");
    await fill("stock input", "2");
    await click("stock button");
    await see("Threshold saved");
    await p.reload();
    await see("3 units");
    assert.equal(await p.inputValue("#stock input"), "2");
    assert.equal(await p.locator("#history .item").count(), 2);
    await fill("sku", "USB-C");
    await fill("units", "7");
    await p.selectOption("#direction", "Issue");
    await p.screenshot({ path: "preview.png", fullPage: true });
    await click("move button");
    await see("available stock");
    const issue = () =>
      p.request.post(url + "/stock", {
        headers: { "Content-Type": "application/x-stock" },
        data: "USB-C|-3",
      });
    assert.deepEqual(
      (await Promise.all([issue(), issue()])).map((r) => r.status()).sort(),
      [200, 400],
    );
    await p.reload();
    await see("Reorder · 0");
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(child.exitCode, null);
    assert.deepEqual(errors, []);
    console.log("PASS StockFlow");
  } finally {
    require("node:child_process").spawnSync("taskkill", [
      "/PID",
      String(child.pid),
      "/T",
      "/F",
    ]);
    await browser?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
