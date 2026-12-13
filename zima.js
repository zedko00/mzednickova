/* Zimní grafika – atmosféra sněžení, mrazivých odlesků a závěje.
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
    var barvy = ['210,145,86', '180,116,60', '243,229,216', '166,93,55']; // teplé tóny webu
    var vlocky = [];
    var jiskry = [];
    var vyskaZaveje = [];
    var cas = 0;
    var pointer = { x: -9999, y: -9999, active: false };

    function nakresliHvezdicku(r) {
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
            var uhel = (Math.PI / 3) * k;
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(uhel) * r, Math.sin(uhel) * r);

            var vetevLen = r * 0.36;
            var bx = Math.cos(uhel) * (r * 0.62);
            var by = Math.sin(uhel) * (r * 0.62);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(uhel + 0.65) * vetevLen, by + Math.sin(uhel + 0.65) * vetevLen);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(uhel - 0.65) * vetevLen, by + Math.sin(uhel - 0.65) * vetevLen);
        }
        ctx.stroke();
    }

    function novaVlocka(nahodneY) {
        var hloubka = 0.35 + Math.random() * 0.65;
        var roll = Math.random();
        var typ = roll < 0.25 ? 'hvezdicka' : (roll < 0.46 ? 'zare' : 'tecka');
        var zakladniR = typ === 'hvezdicka'
            ? (3.4 + Math.random() * 2.3)
            : (1.3 + Math.random() * 2.5);

        return {
            x: Math.random() * w,
            y: nahodneY ? Math.random() * (h * 0.92) : -16,
            vx: 0,
            vy: 0,
            hloubka: hloubka,
            typ: typ,
            r: zakladniR * (0.65 + hloubka * 0.55),
            v: (0.38 + Math.random() * 0.8) * (0.55 + hloubka * 0.75),
            f: Math.random() * Math.PI * 2,
            fv: 0.008 + Math.random() * 0.015,
            rotace: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.014,
            a: (0.32 + Math.random() * 0.38) * (0.55 + hloubka * 0.5),
            b: barvy[Math.floor(Math.random() * barvy.length)]
        };
    }

    function novaJiskra() {
        return {
            x: Math.random() * w,
            y: Math.random() * (h * 0.88),
            r: 1.2 + Math.random() * 2.2,
            faze: Math.random() * Math.PI * 2,
            rychlost: 0.02 + Math.random() * 0.035,
            b: Math.random() < 0.6 ? '243,229,216' : '210,145,86'
        };
    }

    function pridejNaZavej(x, mnozstvi) {
        if (!vyskaZaveje.length) return;
        var sirkaSloupce = w / vyskaZaveje.length;
        var idx = Math.floor(x / sirkaSloupce);
        if (idx < 0 || idx >= vyskaZaveje.length) return;

        var maxVyska = Math.min(26, Math.max(10, h * 0.03));
        for (var d = -2; d <= 2; d++) {
            var k = idx + d;
            if (k >= 0 && k < vyskaZaveje.length) {
                var vaha = d === 0 ? 1 : (Math.abs(d) === 1 ? 0.55 : 0.22);
                vyskaZaveje[k] = Math.min(maxVyska, vyskaZaveje[k] + mnozstvi * vaha);
            }
        }
    }

    function rozmer() {
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        var cilovyPocet = Math.round(Math.min(120, Math.max(42, w / 12)));
        while (vlocky.length < cilovyPocet) vlocky.push(novaVlocka(true));
        vlocky.length = cilovyPocet;

        var cilJisker = Math.round(Math.min(26, Math.max(10, w / 55)));
        while (jiskry.length < cilJisker) jiskry.push(novaJiskra());
        jiskry.length = cilJisker;

        var sloupce = Math.max(24, Math.min(140, Math.round(w / 14)));
        var novaZavej = new Array(sloupce);
        var zaklad = Math.min(10, Math.max(4, h * 0.01));
        for (var i = 0; i < sloupce; i++) {
            var pomer = vyskaZaveje.length ? vyskaZaveje[Math.min(vyskaZaveje.length - 1, Math.floor(i * vyskaZaveje.length / sloupce))] : zaklad;
            novaZavej[i] = Math.max(zaklad * 0.5, pomer + Math.sin(i * 0.35) * 1.4);
        }
        vyskaZaveje = novaZavej;
    }

    function vykresliOkrajovouAtmosferu() {
        // Jemný zimní závoj při okrajích, aby stránka působila chladněji/svátečněji, ale zůstala čitelná
        var okraj = Math.min(w, h) * 0.14;
        var gradTop = ctx.createLinearGradient(0, 0, 0, okraj);
        gradTop.addColorStop(0, 'rgba(243,229,216,0.22)');
        gradTop.addColorStop(1, 'rgba(243,229,216,0)');
        ctx.fillStyle = gradTop;
        ctx.fillRect(0, 0, w, okraj);

        var gradBottom = ctx.createLinearGradient(0, h - okraj * 1.2, 0, h);
        gradBottom.addColorStop(0, 'rgba(243,229,216,0)');
        gradBottom.addColorStop(1, 'rgba(243,229,216,0.32)');
        ctx.fillStyle = gradBottom;
        ctx.fillRect(0, h - okraj * 1.2, w, okraj * 1.2);
    }

    function vykresliZavej() {
        if (!vyskaZaveje.length) return;
        var step = w / (vyskaZaveje.length - 1);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h + 2);
        for (var i = 0; i < vyskaZaveje.length; i++) {
            var px = i * step;
            var vlna = Math.sin(cas * 1.5 + i * 0.4) * 1.1;
            var py = h - Math.max(2, vyskaZaveje[i] + vlna);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(w, h + 2);
        ctx.closePath();

        var grad = ctx.createLinearGradient(0, h - 32, 0, h + 2);
        grad.addColorStop(0, 'rgba(255,251,247,0.88)');
        grad.addColorStop(0.65, 'rgba(243,229,216,0.78)');
        grad.addColorStop(1, 'rgba(210,145,86,0.32)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
    }

    function krok() {
        cas += 0.005;
        ctx.clearRect(0, 0, w, h);

        vykresliOkrajovouAtmosferu();

        // Jemné mrazivé jiskřičky
        for (var j = 0; j < jiskry.length; j++) {
            var sp = jiskry[j];
            sp.faze += sp.rychlost;
            var jas = Math.max(0, Math.sin(sp.faze));
            if (jas > 0.08) {
                var alpha = jas * jas * 0.65;
                ctx.save();
                ctx.translate(sp.x, sp.y);
                var g = ctx.createRadialGradient(0, 0, 0, 0, 0, sp.r * 2.8);
                g.addColorStop(0, 'rgba(' + sp.b + ',' + alpha + ')');
                g.addColorStop(1, 'rgba(' + sp.b + ',0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(0, 0, sp.r * 2.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        // Vítr a pohyb vloček
        var vitr = Math.sin(cas * 0.9) * 0.42 + Math.sin(cas * 2.1) * 0.14;

        for (var i = 0; i < vlocky.length; i++) {
            var s = vlocky[i];
            s.f += s.fv;
            s.rotace += s.rotV;

            var cilVx = vitr * (0.5 + s.hloubka * 0.85) + Math.sin(s.f) * (0.35 + s.hloubka * 0.35);
            var cilVy = s.v;

            if (pointer.active) {
                var dx = s.x - pointer.x;
                var dy = s.y - pointer.y;
                var distSq = dx * dx + dy * dy;
                var dosah = 105;
                if (distSq > 0.01 && distSq < dosah * dosah) {
                    var dist = Math.sqrt(distSq);
                    var sila = (1 - dist / dosah) * 1.65;
                    cilVx += (dx / dist) * sila;
                    cilVy += (dy / dist) * sila * 0.45;
                }
            }

            s.vx += (cilVx - s.vx) * 0.06;
            s.vy += (cilVy - s.vy) * 0.06;
            s.x += s.vx;
            s.y += s.vy;

            if (s.x < -20) s.x = w + 20;
            if (s.x > w + 20) s.x = -20;

            var aktualniZavej = vyskaZaveje.length
                ? vyskaZaveje[Math.max(0, Math.min(vyskaZaveje.length - 1, Math.floor((s.x / w) * vyskaZaveje.length)))]
                : 0;

            if (s.y >= h - aktualniZavej * 0.65) {
                pridejNaZavej(s.x, 0.12 + s.hloubka * 0.14);
                vlocky[i] = novaVlocka(false);
                vlocky[i].x = (Math.random() * (w + 180)) - 90;
                continue;
            }

            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rotace);

            if (s.typ === 'hvezdicka') {
                ctx.strokeStyle = 'rgba(' + s.b + ',' + Math.min(0.92, s.a * 1.15) + ')';
                ctx.lineWidth = Math.max(0.85, s.r * 0.22);
                ctx.lineCap = 'round';
                nakresliHvezdicku(s.r);
            } else if (s.typ === 'zare') {
                var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s.r * 2.3);
                grad.addColorStop(0, 'rgba(' + s.b + ',' + Math.min(0.85, s.a * 1.1) + ')');
                grad.addColorStop(0.55, 'rgba(' + s.b + ',' + (s.a * 0.35) + ')');
                grad.addColorStop(1, 'rgba(' + s.b + ',0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, s.r * 2.3, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, s.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(' + s.b + ',' + s.a + ')';
                ctx.fill();
            }

            ctx.restore();
        }

        vykresliZavej();
        requestAnimationFrame(krok);
    }

    window.addEventListener('pointermove', function (e) {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
    }, { passive: true });

    window.addEventListener('pointerleave', function () {
        pointer.active = false;
    });

    window.addEventListener('resize', rozmer);
    rozmer();
    requestAnimationFrame(krok);
})();
