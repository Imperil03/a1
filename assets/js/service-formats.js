/* Native radio buttons own selection, including when scripts are disabled. */
(() => {
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

  document.querySelectorAll("[data-format-picker]").forEach(picker => {
    const choices = [...picker.querySelectorAll(".format-radio")];
    const panels = [...picker.querySelectorAll(".format-panel")];
    const compact = picker.querySelector(".format-compact");
    const select = compact?.querySelector("select");
    if (!select || !choices.length || choices.length !== panels.length) return;

    const buttons = panels.map(panel => panel.querySelector(".format-playback"));
    let current = null;
    let visible = false;
    let animated = !motionPreference.matches;
    let paused = motionPreference.matches;

    function updateClock() {
      picker.toggleAttribute("data-running", animated && !paused && visible && !document.hidden);
    }

    function updatePlayback() {
      picker.toggleAttribute("data-animated", animated);
      picker.toggleAttribute("data-user-paused", paused);
      const label = paused ? "Воспроизвести анимацию" : "Приостановить анимацию";
      for (const button of buttons) {
        button.hidden = false;
        button.setAttribute("aria-label", label);
        button.title = label;
      }
      updateClock();
    }

    const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === current) visible = entry.isIntersecting;
      }
      updateClock();
    }) : null;

    function syncSelection() {
      const index = choices.findIndex(choice => choice.checked);
      if (index < 0) return;
      select.value = choices[index].value;
      panels.forEach((panel, i) => {
        panel.toggleAttribute("inert", i !== index);
        panel.classList.toggle("is-current", i === index);
      });
      const stage = panels[index].querySelector(".format-stage");
      if (stage === current) return;
      if (paused) {
        animated = false;
        picker.removeAttribute("data-animated");
      }
      observer?.disconnect();
      current = stage;
      visible = !observer;
      observer?.observe(current);
      updateClock();
    }

    picker.addEventListener("change", event => {
      if (event.target === select) choices[select.selectedIndex].checked = true;
      else if (!choices.includes(event.target)) return;
      syncSelection();
    });
    picker.addEventListener("click", event => {
      if (!event.target.closest(".format-playback")) return;
      paused = !paused;
      if (!paused) animated = true;
      updatePlayback();
    });
    motionPreference.addEventListener("change", event => {
      animated = !event.matches;
      paused = event.matches;
      updatePlayback();
    });
    document.addEventListener("visibilitychange", updateClock);
    window.addEventListener("pageshow", syncSelection);

    picker.setAttribute("data-enhanced", "");
    compact.hidden = false;
    syncSelection();
    updatePlayback();
  });
})();
