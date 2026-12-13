/* Zimní grafika – modrobílé vločky, sněhová vrstva a odhrnovač dole.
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

    // Sytější zimní modré + bílé tóny, aby byly dobře čitelné na světlém pozadí
    var barvyVlocek = ['43,108,176', '66,153,225', '120,185,235', '255,255,255'];
    var vlocky = [];
    var vyskaZaveje = [];
    var cas = 0;

    // Odhrnovač při spodním okraji
    var pluh = {
        x: 0,
        smer: 1, // 1 = doprava, -1 = doleva
        rychlost: 1.35,
        hromada: 0
    };

    function nakresliHvezdicku(r) {
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
            var uhel = (Math.PI / 3) * k;
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(uhel) * r, Math.sin(uhel) * r);

            var vetevLen = r * 0.42;
            var bx = Math.cos(uhel) * (r * 0.58);
            var by = Math.sin(uhel) * (r * 0.58);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(uhel + 0.65) * vetevLen, by + Math.sin(uhel + 0.65) * vetevLen);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(uhel - 0.65) * vetevLen, by + Math.sin(uhel - 0.65) * vetevLen);
        }
        ctx.stroke();
    }

    function novaVlocka(nahodneY) {
        var hloubka = 0.4 + Math.random() * 0.6;
        var jeHvezdicka = Math.random() < 0.42;
        var r = jeHvezdicka
            ? (4.5 + Math.random() * 3.5) * (0.7 + hloubka * 0.5)
            : (2.2 + Math.random() * 2.8) * (0.7 + hloubka * 0.5);

        return {
            x: Math.random() * w,
            y: nahodneY ? Math.random() * (h * 0.88) : -18,
            hloubka: hloubka,
            jeHvezdicka: jeHvezdicka,
            r: r,
            v: (0.45 + Math.random() * 0.85) * (0.6 + hloubka * 0.7),
            f: Math.random() * Math.PI * 2,
            fv: 0.01 + Math.random() * 0.015,
            rotace: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.02,
            a: 0.62 + Math.random() * 0.3,
            b: barvyVlocek[Math.floor(Math.random() * barvyVlocek.length)]
        };
    }

    function pridejNaZavej(x, mnozstvi) {
        if (!vyskaZaveje.length) return;
        var sirkaSloupce = w / vyskaZaveje.length;
        var idx = Math.floor(x / sirkaSloupce);
        if (idx < 0 || idx >= vyskaZaveje.length) return;

        var maxVyska = Math.min(24, Math.max(10, h * 0.03));
        for (var d = -2; d <= 2; d++) {
            var k = idx + d;
            if (k >= 0 && k < vyskaZaveje.length) {
                var vaha = d === 0 ? 1 : (Math.abs(d) === 1 ? 0.6 : 0.25);
                vyskaZaveje[k] = Math.min(maxVyska, vyskaZaveje[k] + mnozstvi * vaha);
            }
        }
    }

    function rozmer() {
        var predchoziW = w || window.innerWidth;
        w = window.innerWidth;
        h = window.innerHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        var cilovyPocet = Math.round(Math.min(130, Math.max(45, w / 11)));
        while (vlocky.length < cilovyPocet) vlocky.push(novaVlocka(true));
        vlocky.length = cilovyPocet;

        var sloupce = Math.max(24, Math.min(130, Math.round(w / 14)));
        var novaZavej = new Array(sloupce);
        var zaklad = Math.min(10, Math.max(5, h * 0.012));
        for (var i = 0; i < sloupce; i++) {
            var pomer = vyskaZaveje.length
                ? vyskaZaveje[Math.min(vyskaZaveje.length - 1, Math.floor(i * vyskaZaveje.length / sloupce))]
                : zaklad;
            novaZavej[i] = Math.max(zaklad * 0.5, pomer + Math.sin(i * 0.35) * 1.2);
        }
        vyskaZaveje = novaZavej;

        if (!pluh.x) {
            pluh.x = w * 0.25;
        } else {
            pluh.x = Math.min(w - 40, Math.max(40, (pluh.x / predchoziW) * w));
        }
    }

    function aktualizujAuklidZavej() {
        if (!vyskaZaveje.length) return;
        var sirkaSloupce = w / vyskaZaveje.length;

        // Pohyb odhrnovače sem a tam po spodním okraji
        pluh.x += pluh.smer * pluh.rychlost;
        if (pluh.x > w - 28) {
            pluh.x = w - 28;
            pluh.smer = -1;
            pluh.hromada = Math.max(0, pluh.hromada - 3);
        } else if (pluh.x < 28) {
            pluh.x = 28;
            pluh.smer = 1;
            pluh.hromada = Math.max(0, pluh.hromada - 3);
        }

        // Odhrnovač sebere sníh v místě radlice a posune ho do hromady před sebou
        var radliceX = pluh.x + pluh.smer * 16;
        var idx = Math.floor(radliceX / sirkaSloupce);
        var minVyska = 3;

        for (var d = -1; d <= 1; d++) {
            var k = idx + d;
            if (k >= 0 && k < vyskaZaveje.length) {
                var odebrano = Math.max(0, Math.min(0.45, vyskaZaveje[k] - minVyska));
                vyskaZaveje[k] -= odebrano;
                pluh.hromada = Math.min(18, pluh.hromada + odebrano * 0.55);
            }
        }

        // Postupně část sněhu z hromady uvolňuje za radlici, aby sníh nezmizel úplně
        if (pluh.hromada > 0.2) {
            var idxZa = Math.floor((pluh.x - pluh.smer * 20) / sirkaSloupce);
            if (idxZa >= 0 && idxZa < vyskaZaveje.length) {
                var vracet = Math.min(0.08, pluh.hromada * 0.03);
                vyskaZaveje[idxZa] = Math.min(24, vyskaZaveje[idxZa] + vracet);
                pluh.hromada -= vracet;
            }
        }
    }

    function vykresliZavej() {
        if (!vyskaZaveje.length) return;
        var step = w / (vyskaZaveje.length - 1);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h + 2);
        for (var i = 0; i < vyskaZaveje.length; i++) {
            var px = i * step;
            var py = h - Math.max(3, vyskaZaveje[i]);
            ctx.lineTo(px, py);
        }
        ctx.lineTo(w, h + 2);
        ctx.closePath();

        var grad = ctx.createLinearGradient(0, h - 28, 0, h + 2);
        grad.addColorStop(0, 'rgba(226,240,252,0.95)');
        grad.addColorStop(0.65, 'rgba(166,206,238,0.88)');
        grad.addColorStop(1, 'rgba(66,153,225,0.55)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Jemná modrá horní hrana závěje
        ctx.strokeStyle = 'rgba(43,108,176,0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
    }

    function vykresliOdhrnovac() {
        var zakladY = h - 3;

        ctx.save();
        ctx.translate(pluh.x, zakladY);
        ctx.scale(pluh.smer, 1); // čelem doprava, při cestě zpět se otočí doleva

        // Hromádka sněhu tlačená před radlicí
        if (pluh.hromada > 0.5) {
            var hrR = Math.min(14, 4 + pluh.hromada * 0.6);
            ctx.fillStyle = 'rgba(240,248,255,0.95)';
            ctx.beginPath();
            ctx.arc(17, -hrR * 0.55, hrR, Math.PI, 0);
            ctx.fill();
            ctx.strokeStyle = 'rgba(66,153,225,0.4)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Malý zimní traktor / vozítko
        ctx.fillStyle = '#2B6CB0';
        ctx.beginPath();
        ctx.roundRect(-14, -13, 18, 9, 3);
        ctx.fill();

        // Kabina / majáček
        ctx.fillStyle = '#4A3E38';
        ctx.beginPath();
        ctx.roundRect(-10, -18, 9, 6, 2);
        ctx.fill();

        // Radlice vepředu
        ctx.strokeStyle = '#1E4E8C';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(6, -2);
        ctx.quadraticCurveTo(13, -8, 10, -13);
        ctx.stroke();

        // Kolečka
        ctx.fillStyle = '#2D3748';
        ctx.beginPath();
        ctx.arc(-9, -3, 3.2, 0, Math.PI * 2);
        ctx.arc(1, -3, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    function krok() {
        cas += 0.005;
        ctx.clearRect(0, 0, w, h);

        aktualizujAuklidZavej();

        var vitr = Math.sin(cas) * 0.35;

        for (var i = 0; i < vlocky.length; i++) {
            var s = vlocky[i];
            s.f += s.fv;
            s.rotace += s.rotV;
            s.x += vitr * (0.4 + s.hloubka * 0.7) + Math.sin(s.f) * 0.45;
            s.y += s.v;

            if (s.x < -20) s.x = w + 20;
            if (s.x > w + 20) s.x = -20;

            var aktualniZavej = vyskaZaveje.length
                ? vyskaZaveje[Math.max(0, Math.min(vyskaZaveje.length - 1, Math.floor((s.x / w) * vyskaZaveje.length)))]
                : 0;

            if (s.y >= h - aktualniZavej * 0.7) {
                pridejNaZavej(s.x, 0.16 + s.hloubka * 0.18);
                vlocky[i] = novaVlocka(false);
                continue;
            }

            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rotace);

            if (s.jeHvezdicka) {
                // Jemný bílý obrys pod modrou hvězdičkou pro čitelnost na jakémkoli pozadí
                ctx.strokeStyle = 'rgba(255,255,255,0.85)';
                ctx.lineWidth = Math.max(1.8, s.r * 0.38);
                ctx.lineCap = 'round';
                nakresliHvezdicku(s.r);

                ctx.strokeStyle = 'rgba(' + s.b + ',' + s.a + ')';
                ctx.lineWidth = Math.max(1.1, s.r * 0.22);
                nakresliHvezdicku(s.r);
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, s.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(' + s.b + ',' + s.a + ')';
                ctx.fill();
                ctx.strokeStyle = 'rgba(43,108,176,0.35)';
                ctx.lineWidth = 0.8;
                ctx.stroke();
            }

            ctx.restore();
        }

        vykresliZavej();
        vykresliOdhrnovac();
        requestAnimationFrame(krok);
    }

    window.addEventListener('resize', rozmer);
    rozmer();
    requestAnimationFrame(krok);
})();
