/* Zimní grafika – výraznější zimní atmosféra, mráz, vločky, jiskry a závěj.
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
    // Zimní paleta: ledově modrá, mrazivá modrošedá, sněhově bílá + jemný teplý akcent webu
    var zimniBarvy = ['148,192,226', '186,216,238', '240,248,255', '210,145,86'];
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

            var vetevLen = r * 0.4;
            var bx = Math.cos(uhel) * (r * 0.6);
            var by = Math.sin(uhel) * (r * 0.6);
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
        var typ = roll < 0.32 ? 'hvezdicka' : (roll < 0.56 ? 'zare' : 'tecka');
        var zakladniR = typ === 'hvezdicka'
            ? (4.2 + Math.random() * 3.0)
            : (1.6 + Math.random() * 2.8);

        return {
            x: Math.random() * w,
            y: nahodneY ? Math.random() * (h * 0.9) : -18,
            vx: 0,
            vy: 0,
            hloubka: hloubka,
            typ: typ,
            r: zakladniR * (0.7 + hloubka * 0.55),
            v: (0.42 + Math.random() * 0.85) * (0.55 + hloubka * 0.75),
            f: Math.random() * Math.PI * 2,
            fv: 0.01 + Math.random() * 0.016,
            rotace: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.018,
            a: (0.45 + Math.random() * 0.38) * (0.65 + hloubka * 0.35),
            b: zimniBarvy[Math.floor(Math.random() * zimniBarvy.length)]
        };
    }

    function novaJiskra() {
        return {
            x: Math.random() * w,
            y: Math.random() * (h * 0.86),
            r: 2 + Math.random() * 3.2,
            faze: Math.random() * Math.PI * 2,
            rychlost: 0.025 + Math.random() * 0.04,
            b: Math.random() < 0.75 ? '130,185,225' : '210,145,86'
        };
    }

    function pridejNaZavej(x, mnozstvi) {
        if (!vyskaZaveje.length) return;
        var sirkaSloupce = w / vyskaZaveje.length;
        var idx = Math.floor(x / sirkaSloupce);
        if (idx < 0 || idx >= vyskaZaveje.length) return;

        var maxVyska = Math.min(28, Math.max(12, h * 0.035));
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

        var cilovyPocet = Math.round(Math.min(140, Math.max(50, w / 10)));
        while (vlocky.length < cilovyPocet) vlocky.push(novaVlocka(true));
        vlocky.length = cilovyPocet;

        var cilJisker = Math.round(Math.min(36, Math.max(14, w / 42)));
        while (jiskry.length < cilJisker) jiskry.push(novaJiskra());
        jiskry.length = cilJisker;

        var sloupce = Math.max(24, Math.min(140, Math.round(w / 14)));
        var novaZavej = new Array(sloupce);
        var zaklad = Math.min(11, Math.max(5, h * 0.012));
        for (var i = 0; i < sloupce; i++) {
            var pomer = vyskaZaveje.length ? vyskaZaveje[Math.min(vyskaZaveje.length - 1, Math.floor(i * vyskaZaveje.length / sloupce))] : zaklad;
            novaZavej[i] = Math.max(zaklad * 0.5, pomer + Math.sin(i * 0.35) * 1.5);
        }
        vyskaZaveje = novaZavej;
    }

    function vykresliMrazovyRam() {
        // Mrazivý okraj po horním a spodním okraji obrazovky
        var topH = Math.min(110, h * 0.15);
        var gradTop = ctx.createLinearGradient(0, 0, 0, topH);
        gradTop.addColorStop(0, 'rgba(175,212,238,0.28)');
        gradTop.addColorStop(1, 'rgba(175,212,238,0)');
        ctx.fillStyle = gradTop;
        ctx.fillRect(0, 0, w, topH);

        var botH = Math.min(140, h * 0.18);
        var gradBot = ctx.createLinearGradient(0, h - botH, 0, h);
        gradBot.addColorStop(0, 'rgba(175,212,238,0)');
        gradBot.addColorStop(1, 'rgba(175,212,238,0.34)');
        ctx.fillStyle = gradBot;
        ctx.fillRect(0, h - botH, w, botH);
    }

    function vykresliZavej() {
        if (!vyskaZaveje.length) return;
        var step = w / (vyskaZaveje.length - 1);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h + 2);
        for (var i = 0; i < vyskaZaveje.length; i++) {
            var px = i * step;
            var vlna = Math.sin(cas * 1.6 + i * 0.4) * 1.2;
            var py = h - Math.max(3, vyskaZaveje[i] + vlna);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(w, h + 2);
        ctx.closePath();

        var grad = ctx.createLinearGradient(0, h - 34, 0, h + 2);
        grad.addColorStop(0, 'rgba(232,244,253,0.92)');
        grad.addColorStop(0.65, 'rgba(194,222,242,0.82)');
        grad.addColorStop(1, 'rgba(148,192,226,0.45)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
    }

    function krok() {
        cas += 0.0055;
        ctx.clearRect(0, 0, w, h);

        vykresliMrazovyRam();

        // Třpytivé mrazivé hvězdičkové odlesky
        for (var j = 0; j < jiskry.length; j++) {
            var sp = jiskry[j];
            sp.faze += sp.rychlost;
            var jas = Math.max(0, Math.sin(sp.faze));
            if (jas > 0.15) {
                var alpha = jas * jas * 0.78;
                ctx.save();
                ctx.translate(sp.x, sp.y);
                ctx.strokeStyle = 'rgba(' + sp.b + ',' + alpha + ')';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(-sp.r * 1.8, 0);
                ctx.lineTo(sp.r * 1.8, 0);
                ctx.moveTo(0, -sp.r * 1.8);
                ctx.lineTo(0, sp.r * 1.8);
                ctx.stroke();
                ctx.restore();
            }
        }

        // Pomalu se měnící vítr
        var vitr = Math.sin(cas * 0.9) * 0.48 + Math.sin(cas * 2.2) * 0.16;

        for (var i = 0; i < vlocky.length; i++) {
            var s = vlocky[i];
            s.f += s.fv;
            s.rotace += s.rotV;

            var cilVx = vitr * (0.5 + s.hloubka * 0.85) + Math.sin(s.f) * (0.4 + s.hloubka * 0.35);
            var cilVy = s.v;

            if (pointer.active) {
                var dx = s.x - pointer.x;
                var dy = s.y - pointer.y;
                var distSq = dx * dx + dy * dy;
                var dosah = 115;
                if (distSq > 0.01 && distSq < dosah * dosah) {
                    var dist = Math.sqrt(distSq);
                    var sila = (1 - dist / dosah) * 1.8;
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
                ctx.strokeStyle = 'rgba(' + s.b + ',' + Math.min(0.95, s.a * 1.15) + ')';
                ctx.lineWidth = Math.max(1, s.r * 0.24);
                ctx.lineCap = 'round';
                nakresliHvezdicku(s.r);
            } else if (s.typ === 'zare') {
                var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s.r * 2.5);
                grad.addColorStop(0, 'rgba(' + s.b + ',' + Math.min(0.9, s.a * 1.15) + ')');
                grad.addColorStop(0.55, 'rgba(' + s.b + ',' + (s.a * 0.4) + ')');
                grad.addColorStop(1, 'rgba(' + s.b + ',0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, s.r * 2.5, 0, Math.PI * 2);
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
