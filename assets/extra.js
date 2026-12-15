(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const mmMount = document.getElementById("mindMapsMount");
    if (mmMount && window.EXTRA_DATA && Array.isArray(window.EXTRA_DATA.mindMaps)) {
      mmMount.innerHTML = `
        <div class="grid-3">
          ${window.EXTRA_DATA.mindMaps.map((m) => `
            <div class="card">
              <div style="font-size:1.5rem; margin-bottom:0.35rem;">${m.icon || "📌"}</div>
              <h3 style="font-size:1.05rem; font-weight:800; margin:0 0 0.6rem; color:var(--primary);">${m.branch}</h3>
              <ul style="padding-right:1.1rem; margin:0; font-size:0.9rem;">
                ${m.items.map((it) => `<li style="margin-bottom:0.35rem;">${it}</li>`).join("")}
              </ul>
            </div>
          `).join("")}
        </div>
      `;
    }
  });
})();
