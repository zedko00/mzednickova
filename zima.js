/* Zimní grafika – sněžení.
   Zapnutí: v index.html těsně před </body> je řádek <script src="zima.js" defer></script>
   Vypnutí po zimě: smazat tento řádek z index.html (soubor zima.js pak lze z repozitáře smazat).
   Soubor je samostatný, na zbytek stránky nemá žádný vliv. */
(function () {
    var ZIMA_ZAPNUTA = true;
    if (!ZIMA_ZAPNUTA) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var canvas = document.createElement('canvas');
    canvas.id = 'zima-snih';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:40;';
    document.body.appendChild(canvas);

    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var barvy = ['210,145,86', '180,116,60', '243,229,216']; // barvy z webu: accent, accentDark, sand
    var vlocky = [];

    function nova(nahodneY) {
        var velka = Math.random() < 0.25;
        return {
            x: Math.random() * w,
            y: nahodneY ? Math.random() * h : -10,
            r: velka ? 2.5 + Math.random() * 2 : 1 + Math.random() * 1.8,
            v: 0.4 + Math.random() * 0.9,
            f: Math.random() * Math.PI * 2,
            fv: 0.01 + Math.random() * 0.015,
            a: 0.35 + Math.random() * 0.4,
            b: barvy[Math.floor(Math.random() * barvy.length)]
        };
    }

    function rozmer() {
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var novy = Math.round(Math.min(90, Math.max(30, w / 16)));
        while (vlocky.length < novy) vlocky.push(nova(true));
        vlocky.length = novy;
    }

    function krok() {
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < vlocky.length; i++) {
            var s = vlocky[i];
            s.f += s.fv;
            s.y += s.v;
            s.x += Math.sin(s.f) * 0.5;
            if (s.y > h + 10) { vlocky[i] = nova(false); continue; }
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(' + s.b + ',' + s.a + ')';
            ctx.fill();
        }
        requestAnimationFrame(krok);
    }

    window.addEventListener('resize', rozmer);
    rozmer();
    requestAnimationFrame(krok);
})();
