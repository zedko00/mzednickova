/* Zimní grafika – modrobílé vločky, mrazivý okraj, závěj a pomalý sypač.
   Zapnutí: v index.html těsně před </body> je <script src="zima.js" defer></script>
   Vypnutí po zimě: smazat tento řádek z index.html (soubor zima.js pak lze smazat). */
(function () {
    var ZIMA_ZAPNUTA = true;
    if (!ZIMA_ZAPNUTA) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function zaoblenyObd(ctx, x, y, sirka, vyska, r) {
        r = Math.max(0, Math.min(r, sirka / 2, vyska / 2));
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + sirka - r, y);
        ctx.quadraticCurveTo(x + sirka, y, x + sirka, y + r);
        ctx.lineTo(x + sirka, y + vyska - r);
        ctx.quadraticCurveTo(x + sirka, y + vyska, x + sirka - r, y + vyska);
        ctx.lineTo(x + r, y + vyska);
        ctx.quadraticCurveTo(x, y + vyska, x, y + vyska - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    function nakresliHvezdicku(ctx, r) {
        ctx.beginPath();
        for (var k = 0; k < 6; k++) {
            var uhel = (Math.PI / 3) * k;
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(uhel) * r, Math.sin(uhel) * r);

            var vetevLen = r * 0.38;
            var bx = Math.cos(uhel) * (r * 0.6);
            var by = Math.sin(uhel) * (r * 0.6);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(uhel + 0.65) * vetevLen, by + Math.sin(uhel + 0.65) * vetevLen);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(uhel - 0.65) * vetevLen, by + Math.sin(uhel - 0.65) * vetevLen);
        }
        ctx.stroke();
    }

    function spusti() {
        var stary = document.getElementById('zima-snih');
        if (stary && stary.parentNode) {
            stary.parentNode.removeChild(stary);
        }

        var canvas = document.createElement('canvas');
        canvas.id = 'zima-snih';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:40;';
        document.body.appendChild(canvas);

        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var w = Math.max(320, window.innerWidth || 0);
        var h = Math.max(480, window.innerHeight || 0);
        var dpr = Math.min(window.devicePixelRatio || 1, 2);

        var barvy = ['255,255,255', '235,246,255', '185,220,245', '135,190,232'];
        var vlocky = [];
        var zavej = [];
        var cas = 0;

        var pluh = {
            x: w * 0.25,
            smer: 1,
            rychlost: 0.42,
            pauza: 0,
            hromada: 0
        };

        function novaVlocka(nahodneY) {
            var hloubka = 0.35 + Math.random() * 0.65;
            var jeHvezdicka = Math.random() < 0.38;
            var r = (jeHvezdicka ? 4 + Math.random() * 2.5 : 1.8 + Math.random() * 2) * (0.65 + hloubka * 0.45);
            return {
                x: Math.random() * w,
                y: nahodneY ? Math.random() * (h * 0.85) : -14,
                hloubka: hloubka,
                jeHvezdicka: jeHvezdicka,
                r: r,
                v: (0.42 + Math.random() * 0.7) * (0.55 + hloubka * 0.7),
                f: Math.random() * Math.PI * 2,
                fv: 0.01 + Math.random() * 0.014,
                rot: Math.random() * Math.PI * 2,
                rotV: (Math.random() - 0.5) * 0.016,
                a: 0.75 + Math.random() * 0.22,
                b: barvy[Math.floor(Math.random() * barvy.length)]
            };
        }

        function rozmer() {
            var predchoziW = w;
            w = Math.max(320, window.innerWidth || 0);
            h = Math.max(320, window.innerHeight || 0);
            dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            var pocet = Math.round(Math.min(60, Math.max(24, w / 22)));
            while (vlocky.length < pocet) vlocky.push(novaVlocka(true));
            if (vlocky.length > pocet) vlocky.length = pocet;

            var sloupce = Math.max(24, Math.min(120, Math.round(w / 14)));
            var nova = [];
            for (var i = 0; i < sloupce; i++) {
                var stare = 8;
                if (zavej.length > 0) {
                    var srcIdx = Math.min(zavej.length - 1, Math.floor((i * zavej.length) / sloupce));
                    if (typeof zavej[srcIdx] === 'number' && !isNaN(zavej[srcIdx])) {
                        stare = zavej[srcIdx];
                    }
                }
                nova.push(Math.max(4, stare + Math.sin(i * 0.4) * 1.1));
            }
            zavej = nova;

            if (predchoziW > 0) {
                pluh.x = Math.min(w - 40, Math.max(40, (pluh.x / predchoziW) * w));
            } else {
                pluh.x = w * 0.25;
            }
        }

        function pridejSnih(x, kolik) {
            if (!zavej.length || w <= 0) return;
            var sirka = w / zavej.length;
            var idx = Math.floor(x / sirka);
            var maxH = Math.min(22, Math.max(10, h * 0.028));
            for (var d = -2; d <= 2; d++) {
                var k = idx + d;
                if (k >= 0 && k < zavej.length) {
                    var vaha = d === 0 ? 1 : (Math.abs(d) === 1 ? 0.6 : 0.25);
                    zavej[k] = Math.min(maxH, zavej[k] + kolik * vaha);
                }
            }
        }

        function okrajovaZare() {
            var bok = Math.min(85, w * 0.13);
            var gL = ctx.createLinearGradient(0, 0, bok, 0);
            gL.addColorStop(0, 'rgba(130, 188, 232, 0.35)');
            gL.addColorStop(1, 'rgba(130, 188, 232, 0)');
            ctx.fillStyle = gL;
            ctx.fillRect(0, 0, bok, h);

            var gP = ctx.createLinearGradient(w, 0, w - bok, 0);
            gP.addColorStop(0, 'rgba(130, 188, 232, 0.35)');
            gP.addColorStop(1, 'rgba(130, 188, 232, 0)');
            ctx.fillStyle = gP;
            ctx.fillRect(w - bok, 0, bok, h);
        }

        function aktualizujPluh() {
            if (!zavej.length || w <= 0) return;
            var sirka = w / zavej.length;
            var maxH = Math.min(22, Math.max(10, h * 0.028));

            for (var i = 0; i < zavej.length; i++) {
                if (zavej[i] < maxH * 0.75) {
                    zavej[i] += 0.005;
                }
            }

            if (pluh.pauza > 0) {
                pluh.pauza--;
                return;
            }

            pluh.x += pluh.smer * pluh.rychlost;
            if (pluh.x > w - 38) {
                pluh.x = w - 38;
                pluh.smer = -1;
                pluh.pauza = 80;
                pluh.hromada = Math.max(0, pluh.hromada - 3);
            } else if (pluh.x < 38) {
                pluh.x = 38;
                pluh.smer = 1;
                pluh.pauza = 80;
                pluh.hromada = Math.max(0, pluh.hromada - 3);
            }

            var radliceX = pluh.x + pluh.smer * 20;
            var idx = Math.floor(radliceX / sirka);
            for (var d = -1; d <= 1; d++) {
                var k = idx + d;
                if (k >= 0 && k < zavej.length) {
                    var odebrano = Math.max(0, Math.min(0.26, zavej[k] - 3));
                    zavej[k] -= odebrano;
                    pluh.hromada = Math.min(15, pluh.hromada + odebrano * 0.6);
                }
            }
        }

        function kresliZavej() {
            if (zavej.length < 2) return;
            var step = w / (zavej.length - 1);
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(0, h + 2);
            for (var i = 0; i < zavej.length; i++) {
                var py = h - Math.max(3, zavej[i]);
                ctx.lineTo(i * step, py);
            }
            ctx.lineTo(w, h + 2);
            ctx.closePath();

            var grad = ctx.createLinearGradient(0, h - 24, 0, h + 2);
            grad.addColorStop(0, 'rgba(255,255,255,0.96)');
            grad.addColorStop(0.7, 'rgba(220,238,252,0.9)');
            grad.addColorStop(1, 'rgba(165,208,240,0.72)');
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.strokeStyle = 'rgba(120,178,222,0.55)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.restore();
        }

        function kresliPluh() {
            var y = h - 2;
            var blik = 0.5 + 0.5 * Math.sin(cas * 14);
            ctx.save();
            ctx.translate(pluh.x, y);
            ctx.scale(pluh.smer, 1);

            if (pluh.hromada > 0.4) {
                var hrR = Math.min(12, 3.5 + pluh.hromada * 0.55);
                ctx.fillStyle = 'rgba(255,255,255,0.96)';
                ctx.beginPath();
                ctx.arc(21, -hrR * 0.45, hrR, Math.PI, 0);
                ctx.fill();
            }

            ctx.fillStyle = '#3B4252';
            ctx.fillRect(-17, -6, 28, 3);

            ctx.fillStyle = '#D29156';
            zaoblenyObd(ctx, -18, -14, 15, 8, 2);
            ctx.fill();

            ctx.fillStyle = '#B4743C';
            zaoblenyObd(ctx, -2, -18, 13, 12, 3);
            ctx.fill();

            ctx.fillStyle = '#DDF0FC';
            zaoblenyObd(ctx, 2, -16, 7, 6, 1.5);
            ctx.fill();

            ctx.fillStyle = blik > 0.4 ? '#FF9F1C' : '#C96A00';
            zaoblenyObd(ctx, 2, -21, 3, 3, 1);
            ctx.fill();

            ctx.strokeStyle = '#D29156';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(13, -1);
            ctx.quadraticCurveTo(19, -7, 16, -13);
            ctx.stroke();

            ctx.fillStyle = '#2E3440';
            ctx.beginPath();
            ctx.arc(-12, -3.5, 3.3, 0, Math.PI * 2);
            ctx.arc(6, -3.5, 3.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }

        function krok() {
            try {
                cas += 0.005;
                ctx.clearRect(0, 0, w, h);

                okrajovaZare();
                aktualizujPluh();

                var vitr = Math.sin(cas) * 0.28;
                for (var i = 0; i < vlocky.length; i++) {
                    var s = vlocky[i];
                    s.f += s.fv;
                    s.rot += s.rotV;
                    s.x += vitr * (0.4 + s.hloubka * 0.6) + Math.sin(s.f) * 0.35;
                    s.y += s.v;

                    if (s.x < -18) s.x = w + 18;
                    if (s.x > w + 18) s.x = -18;

                    var idx = zavej.length ? Math.max(0, Math.min(zavej.length - 1, Math.floor((s.x / w) * zavej.length))) : 0;
                    var vyskaTady = zavej.length ? (zavej[idx] || 0) : 0;

                    if (s.y >= h - vyskaTady * 0.7) {
                        pridejSnih(s.x, 0.35 + s.hloubka * 0.4);
                        vlocky[i] = novaVlocka(false);
                        continue;
                    }

                    ctx.save();
                    ctx.translate(s.x, s.y);
                    ctx.rotate(s.rot);

                    if (s.jeHvezdicka) {
                        ctx.strokeStyle = 'rgba(120, 178, 222, 0.55)';
                        ctx.lineWidth = Math.max(1.6, s.r * 0.32);
                        ctx.lineCap = 'round';
                        nakresliHvezdicku(ctx, s.r);

                        ctx.strokeStyle = 'rgba(' + s.b + ',' + s.a + ')';
                        ctx.lineWidth = Math.max(1, s.r * 0.2);
                        nakresliHvezdicku(ctx, s.r);
                    } else {
                        ctx.beginPath();
                        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
                        ctx.fillStyle = 'rgba(' + s.b + ',' + s.a + ')';
                        ctx.fill();
                        ctx.strokeStyle = 'rgba(120, 178, 222, 0.45)';
                        ctx.lineWidth = 0.7;
                        ctx.stroke();
                    }

                    ctx.restore();
                }

                kresliZavej();
                kresliPluh();
            } catch (e) {
                return;
            }
            requestAnimationFrame(krok);
        }

        rozmer();
        window.addEventListener('resize', rozmer);
        requestAnimationFrame(krok);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', spusti);
    } else {
        spusti();
    }
})();
