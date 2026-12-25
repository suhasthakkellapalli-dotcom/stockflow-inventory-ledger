"use strict";
const $ = (id) => document.getElementById(id);
const show = (message) => ($("status").textContent = message);
function element(tag, text, cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
function bind(id, fn) {
  const node = $(id);
  node.addEventListener(
    node.tagName === "FORM" ? "submit" : "click",
    async (event) => {
      event.preventDefault();
      const button = event.submitter || node;
      button.disabled = true;
      show("Working…");
      try {
        await fn();
        if ($("status").textContent === "Working…") show("");
      } catch (error) {
        show(error.message);
      } finally {
        button.disabled = false;
      }
    },
  );
}

async function loadStock(body) {
  const response = await fetch(
    "/stock",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/x-stock" },
          body,
        }
      : {},
  );
  const text = await response.text();
  if (!response.ok) throw Error(text);
  for (const id of ["stock", "history"]) $(id).replaceChildren();
  for (const line of text.trim().split("\n").filter(Boolean)) {
    const [type, sku, n, time] = line.split("|");
    const row = element("div", sku, "item row");
    if (time) row.append(element("small", time));
    row.append(
      element(
        "b",
        type === "stock" && Number(n) <= 5 ? "Reorder · " + n : n + " units",
      ),
    );
    $(type).append(row);
  }
  for (const id of ["stock", "history"])
    if (!$(id).childElementCount) $(id).textContent = "No movements yet.";
}
bind("move", () =>
  loadStock(
    $("sku").value.toUpperCase() +
      "|" +
      Number($("units").value) * ($("direction").value === "Issue" ? -1 : 1),
  ),
);
loadStock().catch((e) => show(e.message));
