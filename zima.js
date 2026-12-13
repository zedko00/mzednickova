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
    var barvy = ['210,145,86', '180,116,60', '243,229,216', '166,93,55']; // accent, accentDark, sand, warm
    var vlocky = [];
    var cas = 0;
    var pointer = { x: -9999, y: -9999, active: false };

    function nakresliHvezdicku(r) {
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
            var uhel = (Math.PI / 3) * k;
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(uhel) * r, Math.sin(uhel) * r);

            // Krátké boční větvičky pro jemný detail krystalu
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

    function nova(nahodneY) {
        // Hloubka: 0.4 (daleko, jemné) až 1.0 (blíže, výraznější)
        var hloubka = 0.4 + Math.random() * 0.6;
        var typRoll = Math.random();
        var typ = typRoll < 0.24 ? 'hvezdicka' : (typRoll < 0.44 ? 'zare' : 'tecka');
        var zakladniR = typ === 'hvezdicka'
            ? (3.2 + Math.random() * 2.2)
            : (1.2 + Math.random() * 2.4);

        return {
            x: Math.random() * w,
            y: nahodneY ? Math.random() * h : -14,
            vx: 0,
            vy: 0,
            hloubka: hloubka,
            typ: typ,
            r: zakladniR * (0.65 + hloubka * 0.55),
            v: (0.35 + Math.random() * 0.75) * (0.55 + hloubka * 0.75),
            f: Math.random() * Math.PI * 2,
            fv: 0.008 + Math.random() * 0.014,
            rotace: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.012,
            a: (0.28 + Math.random() * 0.38) * (0.55 + hloubka * 0.5),
            b: barvy[Math.floor(Math.random() * barvy.length)]
        };
    }

    function rozmer() {
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var cilovyPocet = Math.round(Math.min(105, Math.max(36, w / 14)));
        while (vlocky.length < cilovyPocet) vlocky.push(nova(true));
        vlocky.length = cilovyPocet;
    }

    function krok() {
        cas += 0.004;
        ctx.clearRect(0, 0, w, h);

        // Pomalu se měnící jemný poryv větru
        var vitr = Math.sin(cas) * 0.35 + Math.sin(cas * 2.3) * 0.12;

        for (var i = 0; i < vlocky.length; i++) {
            var s = vlocky[i];
            s.f += s.fv;
            s.rotace += s.rotV;

            var cilVx = vitr * (0.5 + s.hloubka * 0.8) + Math.sin(s.f) * (0.35 + s.hloubka * 0.35);
            var cilVy = s.v;

            // Jemné odtlačení kolem kurzoru / dotyku
            if (pointer.active) {
                var dx = s.x - pointer.x;
                var dy = s.y - pointer.y;
                var distSq = dx * dx + dy * dy;
                var dosah = 95;
                if (distSq > 0.01 && distSq < dosah * dosah) {
                    var dist = Math.sqrt(distSq);
                    var sila = (1 - dist / dosah) * 1.45;
                    cilVx += (dx / dist) * sila;
                    cilVy += (dy / dist) * sila * 0.45;
                }
            }

            s.vx += (cilVx - s.vx) * 0.06;
            s.vy += (cilVy - s.vy) * 0.06;
            s.x += s.vx;
            s.y += s.vy;

            // Plynulé obtočení přes levý/pravý okraj
            if (s.x < -20) s.x = w + 20;
            if (s.x > w + 20) s.x = -20;

            if (s.y > h + 20) {
                vlocky[i] = nova(false);
                vlocky[i].x = ((Math.random() * (w + 160)) - 80);
                continue;
            }

            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rotace);

            if (s.typ === 'hvezdicka') {
                ctx.strokeStyle = 'rgba(' + s.b + ',' + Math.min(0.9, s.a * 1.15) + ')';
                ctx.lineWidth = Math.max(0.8, s.r * 0.22);
                ctx.lineCap = 'round';
                nakresliHvezdicku(s.r);
            } else if (s.typ === 'zare') {
                var grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s.r * 2.2);
                grad.addColorStop(0, 'rgba(' + s.b + ',' + Math.min(0.85, s.a * 1.1) + ')');
                grad.addColorStop(0.55, 'rgba(' + s.b + ',' + (s.a * 0.35) + ')');
                grad.addColorStop(1, 'rgba(' + s.b + ',0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, s.r * 2.2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, s.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(' + s.b + ',' + s.a + ')';
                ctx.fill();
            }

            ctx.restore();
        }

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
