/* ==========================================================================
   المختبرات التفاعلية والمحاكاة التعليمية — بوابة الأزهر الشريف 2026/2027
   ========================================================================== */
(function () {
  function mountInteractiveLabs() {
    const mount =
      document.getElementById("labsMount") ||
      document.getElementById("interactiveLabsMount") ||
      (document.body.dataset.page === "resources" ? document.querySelector("main") : null);

    if (!mount || document.getElementById("azharInteractiveLabsSection")) return;

    const section = document.createElement("section");
    section.id = "azharInteractiveLabsSection";
    section.className = "card";
    section.style.marginBlock = "1.25rem";
    section.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
        <div>
          <h2 style="margin:0; font-size:1.2rem; color:var(--primary, #0f5132);">🔬 المختبرات العلمية والشرعية التفاعلية</h2>
          <p style="margin:0.25rem 0 0; font-size:0.9rem; color:var(--text-muted, #475569);">جرّب القوانين العلمية وأحكام التجويد عملياً باللمس والمحاكاة المباشرة.</p>
        </div>
      </div>

      <div class="azhar-labs-grid">
        <!-- 1. مختبر البصريات (قانون سنيل) -->
        <article class="azhar-lab-card">
          <h3 style="margin:0; font-size:1.02rem; color:var(--primary, #0f5132);">1️⃣ مختبر البصريات: انكسار الضوء (قانون سنيل)</h3>
          <canvas id="snellCanvas" width="320" height="170" style="width:100%; height:170px; border-radius:10px; background:#0f172a;"></canvas>
          <label style="font-size:0.86rem; font-weight:700;">زاوية السقوط: <span id="snellAngleVal" dir="ltr">35°</span>
            <input type="range" id="snellAngleRange" class="azhar-lab-slider" min="0" max="80" value="35" />
          </label>
          <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap; font-size:0.85rem;">
            <label for="snellMediumSelect" style="font-weight:700;">الوسط الثاني:</label>
            <select id="snellMediumSelect" style="padding:0.35rem 0.6rem; border-radius:8px; border:1px solid #cbd5e1;">
              <option value="1.33">الماء (n = 1.33)</option>
              <option value="1.52">الزجاج (n = 1.52)</option>
              <option value="2.42">الماس (n = 2.42)</option>
            </select>
            <span id="snellResultText" style="font-weight:800; color:#0f5132;"></span>
          </div>
        </article>

        <!-- 2. مختبر الكهرباء (قانون أوم) -->
        <article class="azhar-lab-card">
          <h3 style="margin:0; font-size:1.02rem; color:var(--primary, #0f5132);">2️⃣ مختبر الفيزياء: الدائرة الكهربية وقانون أوم</h3>
          <div style="padding:0.85rem; border-radius:10px; background:rgba(15,81,50,0.06); border:1px dashed #0f5132; text-align:center;">
            <div style="font-size:0.85rem; color:var(--text-muted);">شدة التيار الكهربي (I = V / R)</div>
            <div id="ohmCurrentDisplay" style="font-size:1.6rem; font-weight:900; color:#0f5132; font-variant-numeric:tabular-nums;" dir="ltr">1.20 A</div>
            <div id="ohmPowerDisplay" style="font-size:0.84rem; font-weight:700; margin-top:0.25rem;" dir="ltr">القدرة المستنفذة: 14.4 W</div>
          </div>
          <label style="font-size:0.86rem; font-weight:700;">فرق الجهد (V): <span id="ohmVoltVal" dir="ltr">12 V</span>
            <input type="range" id="ohmVoltRange" class="azhar-lab-slider" min="1" max="24" value="12" />
          </label>
          <label style="font-size:0.86rem; font-weight:700;">المقاومة الأومية (R): <span id="ohmResVal" dir="ltr">10 Ω</span>
            <input type="range" id="ohmResRange" class="azhar-lab-slider" min="2" max="50" value="10" />
          </label>
        </article>

        <!-- 3. مختبر التجويد التفاعلي -->
        <article class="azhar-lab-card">
          <h3 style="margin:0; font-size:1.02rem; color:var(--primary, #0f5132);">3️⃣ محاكي أحكام النون الساكنة والتنوين</h3>
          <p style="margin:0; font-size:0.85rem; color:var(--text-muted);">اختر الحرف الواقع بعد النون الساكنة لمعرفة الحكم والمثال القرآني:</p>
          <select id="tajweedLetterSelect" style="padding:0.5rem; border-radius:8px; border:1px solid #cbd5e1; font-weight:700;">
            <option value="خ">حرف الخاء (خ) — من حروف الحلق</option>
            <option value="ي">حرف الياء (ي) — من حروف ينمو</option>
            <option value="ل">حرف اللام (ل) — بدون غنة</option>
            <option value="ب">حرف الباء (ب) — الإقلاب</option>
            <option value="ق">حرف القاف (ق) — الإخفاء الحقيقي</option>
          </select>
          <div id="tajweedOutputBox" style="padding:0.75rem; border-radius:10px; background:rgba(201,162,39,0.12); border:1px solid #c9a227; font-size:0.9rem; line-height:1.7;"></div>
        </article>
      </div>
    `;

    mount.appendChild(section);

    // تشغيل مختبر سنيل
    const canvas = document.getElementById("snellCanvas");
    const angleRange = document.getElementById("snellAngleRange");
    const mediumSelect = document.getElementById("snellMediumSelect");
    const angleVal = document.getElementById("snellAngleVal");
    const resText = document.getElementById("snellResultText");

    function drawSnell() {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const w = canvas.width, h = canvas.height;
      const cx = w / 2, cy = h / 2;
      const theta1 = Number(angleRange.value) * Math.PI / 180;
      const n2 = Number(mediumSelect.value);
      const sin2 = Math.sin(theta1) / n2;
      const theta2 = Math.asin(Math.min(1, sin2));
      const deg2 = (theta2 * 180 / Math.PI).toFixed(1);

      angleVal.textContent = angleRange.value + "°";
      resText.textContent = `زاوية الانكسار: ${deg2}°`;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
      ctx.fillRect(0, cy, w, cy);

      // العمود المقام والسطح الفاصل
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 10); ctx.lineTo(cx, h - 10);
      ctx.moveTo(10, cy); ctx.lineTo(w - 10, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // الشعاع الساقط
      const len = 75;
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - len * Math.sin(theta1), cy - len * Math.cos(theta1));
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // الشعاع المنكسر
      ctx.strokeStyle = "#34d399";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + len * Math.sin(theta2), cy + len * Math.cos(theta2));
      ctx.stroke();
    }
    angleRange.addEventListener("input", drawSnell);
    mediumSelect.addEventListener("change", drawSnell);
    drawSnell();

    // تشغيل مختبر قانون أوم
    const vRange = document.getElementById("ohmVoltRange");
    const rRange = document.getElementById("ohmResRange");
    function updateOhm() {
      const v = Number(vRange.value);
      const r = Number(rRange.value);
      const i = v / r;
      const p = v * i;
      document.getElementById("ohmVoltVal").textContent = v + " V";
      document.getElementById("ohmResVal").textContent = r + " Ω";
      document.getElementById("ohmCurrentDisplay").textContent = i.toFixed(2) + " A";
      document.getElementById("ohmPowerDisplay").textContent = `القدرة المستنفذة: ${p.toFixed(1)} W`;
    }
    vRange.addEventListener("input", updateOhm);
    rRange.addEventListener("input", updateOhm);
    updateOhm();

    // تشغيل مختبر التجويد
    const tajSelect = document.getElementById("tajweedLetterSelect");
    const tajOut = document.getElementById("tajweedOutputBox");
    const tajMap = {
      "خ": "<strong>الحكم: الإظهار الحلقي</strong><br>المثال: ﴿مِنْ خَوْفٍ﴾ — تُنطق النون واضحة من مخرجها دون غنة زائدة.",
      "ي": "<strong>الحكم: الإدغام بغنة</strong><br>المثال: ﴿فَمَن يَعْمَلْ﴾ — تُدغم النون في الياء مع غنة بمقدار حركتين.",
      "ل": "<strong>الحكم: الإدغام بغير غنة</strong><br>المثال: ﴿مِن لَّدُنْهُ﴾ — إدغام كامل في اللام دون غنة.",
      "ب": "<strong>الحكم: الإقلاب</strong><br>المثال: ﴿مِن بَعْدِ﴾ — تُقلب النون الساكنة ميماً مخفاة مع الغنة.",
      "ق": "<strong>الحكم: الإخفاء الحقيقي</strong><br>المثال: ﴿مِن قَبْلُ﴾ — نطق النون بحالة وسط بين الإظهار والإدغام مع غنة مفخمة."
    };
    function updateTajweed() {
      tajOut.innerHTML = tajMap[tajSelect.value] || "";
    }
    tajSelect.addEventListener("change", updateTajweed);
    updateTajweed();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountInteractiveLabs);
  } else {
    mountInteractiveLabs();
  }
})();
