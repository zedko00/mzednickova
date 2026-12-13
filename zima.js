/* Zimní grafika – jemné světlé sněžení, mrazivý okraj po bocích i v rozích a detailní zimní radlice.
   Zapnutí: v index.html těsně před </body> je řádek <script src="..." defer></script>
   Vypnutí po zimě: smazat tento řádek z index.html (soubor pak lze z repozitáře smazat). */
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

    // Světlé sněhové a jemné ledové tóny (žádná sytá tmavá modrá)
    var barvyVlocek = ['255,255,255', '244,250,255', '224,240,252', '205,229,246'];
    var vlocky = [];
    var odletSnih = [];
    var vyskaZaveje = [];
    var cas = 0;

    // Detailnější zimní sypač / odhrnovač
    var pluh = {
        x: 0,
        smer: 1, // 1 = doprava, -1 = doleva
        rychlost: 1.05,
        hromada: 0
    };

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
        var jeHvezdicka = Math.random() < 0.36;
        var r = jeHvezdicka
            ? (3.8 + Math.random() * 2.8) * (0.65 + hloubka * 0.45)
            : (1.8 + Math.random() * 2.2) * (0.65 + hloubka * 0.45);

        return {
            x: Math.random() * w,
            y: nahodneY ? Math.random() * (h * 0.9) : -16,
            hloubka: hloubka,
            jeHvezdicka: jeHvezdicka,
            r: r,
            v: (0.38 + Math.random() * 0.7) * (0.55 + hloubka * 0.7),
            f: Math.random() * Math.PI * 2,
            fv: 0.009 + Math.random() * 0.014,
            rotace: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.016,
            a: 0.68 + Math.random() * 0.28,
            b: barvyVlocek[Math.floor(Math.random() * barvyVlocek.length)]
        };
    }

    function pridejNaZavej(x, mnozstvi) {
        if (!vyskaZaveje.length) return;
        var sirkaSloupce = w / vyskaZaveje.length;
        var idx = Math.floor(x / sirkaSloupce);
        if (idx < 0 || idx >= vyskaZaveje.length) return;

        var maxVyska = Math.min(20, Math.max(9, h * 0.025));
        for (var d = -2; d <= 2; d++) {
            var k = idx + d;
            if (k >= 0 && k < vyskaZaveje.length) {
                var vaha = d === 0 ? 1 : (Math.abs(d) === 1 ? 0.55 : 0.22);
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

        // Řidší, vzdušnější sněžení
        var cilovyPocet = Math.round(Math.min(62, Math.max(24, w / 22)));
        while (vlocky.length < cilovyPocet) vlocky.push(novaVlocka(true));
        vlocky.length = cilovyPocet;

        var sloupce = Math.max(24, Math.min(130, Math.round(w / 14)));
        var novaZavej = new Array(sloupce);
        var zaklad = Math.min(9, Math.max(4, h * 0.011));
        for (var i = 0; i < sloupce; i++) {
            var pomer = vyskaZaveje.length
                ? vyskaZaveje[Math.min(vyskaZaveje.length - 1, Math.floor(i * vyskaZaveje.length / sloupce))]
                : zaklad;
            novaZavej[i] = Math.max(zaklad * 0.5, pomer + Math.sin(i * 0.35) * 1.1);
        }
        vyskaZaveje = novaZavej;

        if (!pluh.x) {
            pluh.x = w * 0.22;
        } else {
            pluh.x = Math.min(w - 48, Math.max(48, (pluh.x / predchoziW) * w));
        }
    }

    function vykresliZimniZariPoOkrajich() {
        // Zřetelná mrazivá ledově modrá záře na levém i pravém boku, nahoře i dole
        var bokSirka = Math.min(95, w * 0.14);

        var gradLevy = ctx.createLinearGradient(0, 0, bokSirka, 0);
        gradLevy.addColorStop(0, 'rgba(135, 192, 235, 0.38)');
        gradLevy.addColorStop(0.55, 'rgba(186, 222, 246, 0.16)');
        gradLevy.addColorStop(1, 'rgba(186, 222, 246, 0)');
        ctx.fillStyle = gradLevy;
        ctx.fillRect(0, 0, bokSirka, h);

        var gradPravy = ctx.createLinearGradient(w, 0, w - bokSirka, 0);
        gradPravy.addColorStop(0, 'rgba(135, 192, 235, 0.38)');
        gradPravy.addColorStop(0.55, 'rgba(186, 222, 246, 0.16)');
        gradPravy.addColorStop(1, 'rgba(186, 222, 246, 0)');
        ctx.fillStyle = gradPravy;
        ctx.fillRect(w - bokSirka, 0, bokSirka, h);

        var horniVyska = Math.min(80, h * 0.11);
        var gradHorni = ctx.createLinearGradient(0, 0, 0, horniVyska);
        gradHorni.addColorStop(0, 'rgba(145, 198, 238, 0.32)');
        gradHorni.addColorStop(1, 'rgba(145, 198, 238, 0)');
        ctx.fillStyle = gradHorni;
        ctx.fillRect(0, 0, w, horniVyska);

        var dolniVyska = Math.min(110, h * 0.14);
        var gradDolni = ctx.createLinearGradient(0, h, 0, h - dolniVyska);
        gradDolni.addColorStop(0, 'rgba(145, 198, 238, 0.36)');
        gradDolni.addColorStop(1, 'rgba(145, 198, 238, 0)');
        ctx.fillStyle = gradDolni;
        ctx.fillRect(0, h - dolniVyska, w, dolniVyska);
    }

    function aktualizujAuklidZavej() {
        if (!vyskaZaveje.length) return;
        var sirkaSloupce = w / vyskaZaveje.length;

        pluh.x += pluh.smer * pluh.rychlost;
        if (pluh.x > w - 42) {
            pluh.x = w - 42;
            pluh.smer = -1;
            pluh.hromada = Math.max(0, pluh.hromada - 3);
        } else if (pluh.x < 42) {
            pluh.x = 42;
            pluh.smer = 1;
            pluh.hromada = Math.max(0, pluh.hromada - 3);
        }

        var radliceX = pluh.x + pluh.smer * 24;
        var idx = Math.floor(radliceX / sirkaSloupce);
        var minVyska = 3;
        var sebranoTed = 0;

        for (var d = -1; d <= 1; d++) {
            var k = idx + d;
            if (k >= 0 && k < vyskaZaveje.length) {
                var odebrano = Math.max(0, Math.min(0.42, vyskaZaveje[k] - minVyska));
                vyskaZaveje[k] -= odebrano;
                pluh.hromada = Math.min(15, pluh.hromada + odebrano * 0.5);
                sebranoTed += odebrano;
            }
        }

        // Drobný odletující sněhový poprašek od radlice
        if (sebranoTed > 0.05 && odletSnih.length < 28 && Math.random() < 0.55) {
            odletSnih.push({
                x: radliceX,
                y: h - 7,
                vx: pluh.smer * (0.4 + Math.random() * 1.1) + (Math.random() - 0.5) * 0.5,
                vy: -(0.7 + Math.random() * 1.3),
                zivot: 1,
                r: 1.2 + Math.random() * 1.6
            });
        }

        if (pluh.hromada > 0.2) {
            var idxZa = Math.floor((pluh.x - pluh.smer * 28) / sirkaSloupce);
            if (idxZa >= 0 && idxZa < vyskaZaveje.length) {
                var vracet = Math.min(0.07, pluh.hromada * 0.025);
                vyskaZaveje[idxZa] = Math.min(20, vyskaZaveje[idxZa] + vracet);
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

        var grad = ctx.createLinearGradient(0, h - 24, 0, h + 2);
        grad.addColorStop(0, 'rgba(255,255,255,0.96)');
        grad.addColorStop(0.65, 'rgba(226,242,253,0.9)');
        grad.addColorStop(1, 'rgba(175,214,242,0.7)');
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.strokeStyle = 'rgba(135,186,225,0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
    }

    function vykresliOdhrnovac() {
        var zakladY = h - 2;
        var blik = 0.5 + 0.5 * Math.sin(cas * 14); // blikání majáčku

        ctx.save();
        ctx.translate(pluh.x, zakladY);
        ctx.scale(pluh.smer, 1);

        // Kužel světla z předního světlometu
        var svetlo = ctx.createLinearGradient(14, -10, 56, -4);
        svetlo.addColorStop(0, 'rgba(255, 244, 196, 0.45)');
        svetlo.addColorStop(1, 'rgba(255, 244, 196, 0)');
        ctx.fillStyle = svetlo;
        ctx.beginPath();
        ctx.moveTo(14, -11);
        ctx.lineTo(56, -18);
        ctx.lineTo(56, 0);
        ctx.lineTo(14, -7);
        ctx.closePath();
        ctx.fill();

        // Hromádka sněhu tlačená před radlicí
        if (pluh.hromada > 0.4) {
            var hrR = Math.min(12, 3.5 + pluh.hromada * 0.55);
            ctx.fillStyle = 'rgba(255,255,255,0.96)';
            ctx.beginPath();
            ctx.arc(24, -hrR * 0.45, hrR, Math.PI, 0);
            ctx.fill();
            ctx.strokeStyle = 'rgba(145,198,238,0.6)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Podvozek
        ctx.fillStyle = '#3B4252';
        ctx.fillRect(-19, -6, 32, 3);

        // Zadní korba sypače (teplý měděný/oranžový odstín ladící s webem)
        ctx.fillStyle = '#D29156';
        ctx.beginPath();
        ctx.roundRect(-20, -14, 18, 8, 2);
        ctx.fill();
        ctx.strokeStyle = '#9C6230';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Kabina řidiče
        ctx.fillStyle = '#B4743C';
        ctx.beginPath();
        ctx.roundRect(-1, -18, 14, 12, [3, 4, 1, 1]);
        ctx.fill();
        ctx.strokeStyle = '#7C4B21';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Okénko kabiny
        ctx.fillStyle = '#DDF0FC';
        ctx.beginPath();
        ctx.roundRect(3, -16, 8, 6, 1.5);
        ctx.fill();

        // Přední světlomet
        ctx.fillStyle = '#FFF7CC';
        ctx.beginPath();
        ctx.arc(13.2, -9.5, 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Oranžový majáček na střeše + záře
        ctx.fillStyle = 'rgba(255, 170, 40, ' + (0.2 + blik * 0.45) + ')';
        ctx.beginPath();
        ctx.arc(4, -20.5, 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = blik > 0.4 ? '#FF9F1C' : '#C96A00';
        ctx.beginPath();
        ctx.roundRect(2.5, -21.5, 3, 3.2, 1);
        ctx.fill();

        // Rameno radlice
        ctx.strokeStyle = '#3B4252';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, -5);
        ctx.lineTo(18, -7);
        ctx.stroke();

        // Zahnutá zimní radlice vepředu
        ctx.strokeStyle = '#D29156';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(15, -1);
        ctx.quadraticCurveTo(22, -7, 19, -14);
        ctx.stroke();

        ctx.strokeStyle = '#7C4B21';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(15, -1);
        ctx.quadraticCurveTo(22, -7, 19, -14);
        ctx.stroke();

        // Kola s disky
        var kolaX = [-14, -5, 7];
        for (var c = 0; c < kolaX.length; c++) {
            ctx.fillStyle = '#2E3440';
            ctx.beginPath();
            ctx.arc(kolaX[c], -3.5, 3.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#CBD5E1';
            ctx.beginPath();
            ctx.arc(kolaX[c], -3.5, 1.4, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    function krok() {
        cas += 0.005;
        ctx.clearRect(0, 0, w, h);

        vykresliZimniZariPoOkrajich();
        aktualizujAuklidZavej();

        var vitr = Math.sin(cas) * 0.3;

        for (var i = 0; i < vlocky.length; i++) {
            var s = vlocky[i];
            s.f += s.fv;
            s.rotace += s.rotV;
            s.x += vitr * (0.4 + s.hloubka * 0.7) + Math.sin(s.f) * 0.4;
            s.y += s.v;

            if (s.x < -20) s.x = w + 20;
            if (s.x > w + 20) s.x = -20;

            var aktualniZavej = vyskaZaveje.length
                ? vyskaZaveje[Math.max(0, Math.min(vyskaZaveje.length - 1, Math.floor((s.x / w) * vyskaZaveje.length)))]
                : 0;

            if (s.y >= h - aktualniZavej * 0.7) {
                pridejNaZavej(s.x, 0.14 + s.hloubka * 0.15);
                vlocky[i] = novaVlocka(false);
                continue;
            }

            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rotace);

            if (s.jeHvezdicka) {
                // Jemný ledový stín pod bílou hvězdičkou, aby byla vidět na světlém pozadí
                ctx.strokeStyle = 'rgba(135, 186, 225, 0.55)';
                ctx.lineWidth = Math.max(1.7, s.r * 0.34);
                ctx.lineCap = 'round';
                nakresliHvezdicku(s.r);

                ctx.strokeStyle = 'rgba(' + s.b + ',' + s.a + ')';
                ctx.lineWidth = Math.max(1.0, s.r * 0.2);
                nakresliHvezdicku(s.r);
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, s.r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(' + s.b + ',' + s.a + ')';
                ctx.fill();
                ctx.strokeStyle = 'rgba(135, 186, 225, 0.45)';
                ctx.lineWidth = 0.75;
                ctx.stroke();
            }

            ctx.restore();
        }

        // Odletující sněhový poprašek od radlice
        for (var p = odletSnih.length - 1; p >= 0; p--) {
            var part = odletSnih[p];
            part.x += part.vx;
            part.y += part.vy;
            part.vy += 0.06; // gravitace
            part.zivot -= 0.03;
            if (part.zivot <= 0 || part.y >= h) {
                odletSnih.splice(p, 1);
                continue;
            }
            ctx.fillStyle = 'rgba(255,255,255,' + (part.zivot * 0.9) + ')';
            ctx.beginPath();
            ctx.arc(part.x, part.y, part.r, 0, Math.PI * 2);
            ctx.fill();
        }

        vykresliZavej();
        vykresliOdhrnovac();
        requestAnimationFrame(krok);
    }

    window.addEventListener('resize', rozmer);
    rozmer();
    requestAnimationFrame(krok);
})();
