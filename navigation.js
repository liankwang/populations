"use strict";

const simulatorViews = [
  { route: "model", title: "The model" },
  { route: "raising", title: "Transparent /aɪ/-raising" },
  { route: "short-a", title: "Philadelphia short-a split" }
];
const groups = [...document.querySelectorAll(".navGroup")];
let loadedPreset = -1;
let pinnedMenu;

for (const toggle of document.querySelectorAll(".sectionToggle")) {
  const content = document.getElementById(toggle.getAttribute("aria-controls"));
  toggle.addEventListener("click", () => {
    content.hidden = !content.hidden;
    toggle.setAttribute("aria-expanded", String(!content.hidden));
  });
}

function showMenu(active) {
  for (const group of groups) {
    const open = group === active;
    group.querySelector("button").setAttribute("aria-expanded", String(open));
    group.querySelector(".submenu").hidden = !open;
  }
  if (active !== pinnedMenu) pinnedMenu = undefined;
}

for (const group of groups) {
  const trigger = group.querySelector("button");
  group.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showMenu(group);
  });
  group.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && pinnedMenu !== group &&
        !group.contains(document.activeElement)) showMenu();
  });
  trigger.addEventListener("click", () => {
    if (pinnedMenu === group) showMenu();
    else { showMenu(group); pinnedMenu = group; }
  });
  group.addEventListener("focusout", event => {
    if (!group.contains(event.relatedTarget)) showMenu();
  });
  group.addEventListener("keydown", event => {
    if (event.key === "Escape") { trigger.focus(); showMenu(); }
    if (event.key === "ArrowDown" && event.target === trigger) {
      event.preventDefault();
      showMenu(group);
      group.querySelector("a").focus();
    }
  });
}
document.addEventListener("click", event => {
  if (!event.target.closest(".navGroup") || event.target.closest("a")) showMenu();
});

function navigate() {
  const route = location.hash.slice(1);
  const index = simulatorViews.findIndex(view => view.route === route);
  const reading = ["nested-domains", "rare-canonical"].includes(route);
  $("simulator").hidden = index < 0;
  for (const page of document.querySelectorAll(".reading")) page.hidden = page.id !== route;
  document.body.classList.toggle("home", index < 0 && !reading);
  if (index >= 0) {
    $("viewTitle").textContent = simulatorViews[index].title;
    if (loadedPreset !== index) { loadPreset(index); loadedPreset = index; }
  }
  showMenu();
  window.scrollTo(0, 0);
}

$("reset").onclick = () => loadPreset(loadedPreset);
window.addEventListener("hashchange", navigate);
navigate();
