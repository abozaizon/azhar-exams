// المختبرات الافتراضية (منقولة من النسخة السابقة) – تعمل داخل صفحة المراجع
let showAllLabsOverride = false;
const gradeSelect = { get value() { const el = document.getElementById("gradeSelect"); return el ? el.value : "all"; } };
const LAB_GRADES = [{"id": "prim-3-6", "short": "الابتدائية (3 - 6)", "name": "المرحلة الابتدائية الأزهرية (الصفوف 3 - 6)"}, {"id": "prep-1", "short": "الأول الإعدادي", "name": "الصف الأول الإعدادي الأزهري"}, {"id": "prep-2", "short": "الثاني الإعدادي", "name": "الصف الثاني الإعدادي الأزهري"}, {"id": "prep-3", "short": "الشهادة الإعدادية", "name": "الشهادة الإعدادية الأزهرية (الثالث الإعدادي)"}, {"id": "sec-1", "short": "الأول الثانوي", "name": "الصف الأول الثانوي الأزهري"}, {"id": "sec-2-sci", "short": "الثاني الثانوي علمي", "name": "الصف الثاني الثانوي الأزهري - علمي (تحديث 2026: يشمل التاريخ وبدون أحياء)"}, {"id": "sec-2-lit", "short": "الثاني الثانوي أدبي", "name": "الصف الثاني الثانوي الأزهري - أدبي"}, {"id": "lang-track", "short": "مسار اللغات", "name": "مسار اللغات (Azhar Science & Math in English)"}];
function getGradeMeta(gId) {
  if (gId === "all") return { id: "all", short: "جميع الصفوف", name: "جميع الصفوف والمراحل الأزهرية" };
  return LAB_GRADES.find((g) => g.id === gId) || LAB_GRADES[0];
}
  function renderLabsVisibility() {
    const g = gradeSelect.value;
    const gMeta = getGradeMeta(g);
    const cards = document.querySelectorAll('#labsContainer .lab-card');
    let visibleCount = 0;

    cards.forEach(card => {
      const labGrades = (card.getAttribute('data-lab-grades') || '').split(',').map(s => s.trim());
      const isMatch = g === 'all' || showAllLabsOverride || labGrades.includes(g);
      card.style.display = isMatch ? 'block' : 'none';
      if (isMatch) visibleCount++;
    });

    const toggleBtn = document.getElementById('toggleAllLabsBtn');
    if (toggleBtn) {
      toggleBtn.style.display = g === 'all' ? 'none' : 'inline-flex';
      toggleBtn.textContent = showAllLabsOverride ? 'عرض مختبرات صفي فقط' : 'عرض جميع المختبرات (3)';
    }

    document.getElementById('labsGradeNote').textContent = showAllLabsOverride
      ? `🔬 يتم عرض جميع المختبرات الافتراضية المتاحة في البوابة (3 مختبرات تفاعلية)`
      : `🔬 المختبرات المرتبطة بـ (${gMeta.name}): ${visibleCount} مختبر تفاعلي`;

    drawAllLabs();
  }
  function drawSnell() {
    const c = document.getElementById('snellCanvas');
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height, cx = w / 2, cy = h / 2;
    const t1 = parseFloat(document.getElementById('incAngleSlider').value);
    const n1 = parseFloat(document.getElementById('n1Slider').value);
    const n2 = parseFloat(document.getElementById('n2Slider').value);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, cy);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, cy, w, cy);

    ctx.strokeStyle = '#64748b';
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();

    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, h - 12);
    ctx.stroke();
    ctx.setLineDash([]);

    const r1 = t1 * Math.PI / 180, len = 115;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - len * Math.sin(r1), cy - len * Math.cos(r1));
    ctx.lineTo(cx, cy);
    ctx.stroke();

    const s2 = (n1 * Math.sin(r1)) / n2;
    if (s2 > 1) {
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + len * Math.sin(r1), cy - len * Math.cos(r1));
      ctx.stroke();
      document.getElementById('snellReadout').textContent = `⚠️ انعكاس كلي داخلي! زاوية السقوط (${t1}°) أكبر من الزاوية الحرجة.`;
    } else {
      const r2 = Math.asin(s2);
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + len * Math.sin(r2), cy + len * Math.cos(r2));
      ctx.stroke();
      document.getElementById('snellReadout').textContent = `✅ زاوية السقوط θ₁=${t1}° (n₁=${n1}) ⇐ زاوية الانكسار θ₂=${(r2 * 180 / Math.PI).toFixed(1)}° (n₂=${n2})`;
    }
  }

  function drawOhm() {
    const c = document.getElementById('ohmCanvas');
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height;
    const V = parseFloat(document.getElementById('voltSlider').value);
    const R = parseFloat(document.getElementById('resSlider').value);
    const I = V / R;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Circuit loop
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(90, 45, w - 180, h - 90);

    // Battery box
    ctx.fillStyle = '#0d6e52';
    ctx.fillRect(55, 85, 70, 70);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${V} V`, 90, 125);

    // Resistor box
    ctx.fillStyle = '#d97706';
    ctx.fillRect(w - 125, 85, 70, 70);
    ctx.fillStyle = '#fff';
    ctx.fillText(`${R} Ω`, w - 90, 125);

    // Ammeter badge
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(w / 2, 45, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.stroke();
    ctx.fillStyle = '#10b981';
    ctx.fillText(`${I.toFixed(2)}A`, w / 2, 50);

    document.getElementById('ohmReadout').textContent = `⚡ شدة التيار I = V ÷ R = ${V} ÷ ${R} = ${I.toFixed(2)} أمبير`;
  }

  function drawGeo() {
    const c = document.getElementById('geoCanvas');
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, h = c.height, cx = w / 2, cy = h / 2;
    const lon = parseFloat(document.getElementById('lonSlider').value);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Globe circle
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.fillStyle = '#1e3a5f';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Greenwich meridian
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 92);
    ctx.lineTo(cx, cy + 92);
    ctx.stroke();

    // Selected longitude line
    const offsetX = (lon / 180) * 85;
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + offsetX, cy - 88);
    ctx.lineTo(cx + offsetX, cy + 88);
    ctx.stroke();

    const diffHours = lon / 15;
    const sign = diffHours >= 0 ? '+' : '';
    const dirLabel = lon > 0 ? `${lon}° شرق جرينتش` : (lon < 0 ? `${Math.abs(lon)}° غرب جرينتش` : 'خط جرينتش 0°');
    document.getElementById('geoReadout').textContent = `🌍 الموقع: ${dirLabel} ⇐ فرق التوقيت عن جرينتش: (${sign}${diffHours} ساعة)`;
  }
function drawAllLabs() { drawSnell(); drawOhm(); drawGeo(); }
function initLabs() {
  document.getElementById("gradeSelect")?.addEventListener("change", renderLabsVisibility);
  document.getElementById("toggleAllLabsBtn")?.addEventListener("click", () => {
    showAllLabsOverride = !showAllLabsOverride; renderLabsVisibility();
  });
  ["incAngleSlider", "n1Slider", "n2Slider"].forEach((id) => document.getElementById(id)?.addEventListener("input", drawSnell));
  ["voltSlider", "resSlider"].forEach((id) => document.getElementById(id)?.addEventListener("input", drawOhm));
  document.getElementById("lonSlider")?.addEventListener("input", drawGeo);
  renderLabsVisibility();
}
