(function () {
  document.addEventListener("DOMContentLoaded", () => {
    const mount = document.getElementById("labsMount");
    if (!mount || !window.EXTRA_DATA || !Array.isArray(window.EXTRA_DATA.labs)) return;
    mount.innerHTML = `
      <div class="grid-3">
        ${window.EXTRA_DATA.labs.map((lab) => `
          <div class="card">
            <span class="badge badge-grade">${lab.stage}</span>
            <h3 style="font-size:1.06rem; font-weight:800; margin:0.5rem 0;">${lab.title}</h3>
            <p style="font-size:0.9rem; color:var(--text-muted); margin-bottom:0.85rem;">${lab.desc}</p>
            <a class="btn btn-primary btn-sm" href="${lab.link}">فتح التدريب العملي</a>
          </div>
        `).join("")}
      </div>
    `;
  });
})();
