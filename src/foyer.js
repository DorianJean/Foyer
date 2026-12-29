/* ==========================================================
   Foyer - Startseite, Profilauswahl, Quiz und mehr fuer Jellyfin
   Einstellungen: Dashboard > Plugins > Foyer
   Die Werte unten gelten nur, wenn das Plugin keine liefert.
   ========================================================== */
(function () {
    'use strict';

    // Nie doppelt starten, falls noch eine aeltere Einbindung existiert
    if (window.FoyerLaeuft || window.KupferKinoLaeuft) return;
    window.FoyerLaeuft = window.KupferKinoLaeuft = true;

    // ---------- Einstellungen ----------
    const EINSTELLUNGEN = {
        anzahl: 6,              // wie viele Titel sich abwechseln
        weiterschauen: 2,       // so viele angefangene Titel kommen zuerst, 0 = aus

        // Welten: Kacheln mit eigener Seite. "suche" findet Titel, in denen der Text vorkommt.
        welten: [
            // { name: 'Star Wars', suche: ['Star Wars', 'Mandalorian'], farbe: '#ffe81f' }
        ],
        sammlungen: true,       // Jellyfin-Sammlungen automatisch als Welt zeigen

        sekunden: 9,            // Sekunden pro Titel
        typen: 'Movie,Series',  // nur Filme: 'Movie'
        sortierung: 'Random',   // 'Random' = zufaellig, 'DateCreated' = neu hinzugefuegt
        loginHintergrund: true, // Filme hinter der Profilauswahl zeigen

        intro: true,            // Logo-Animation beim Oeffnen und nach dem Anmelden
        introTon: true,         // true = eingebauter Klang, false = stumm, 'datei.mp3' = eigene Datei
        quiz: true,             // Knopf "Film-Quiz" im Banner
        quizRunden: 10,         // Fragen pro Spiel
        quizSekunden: 15,       // Zeit, bis das Bild ganz scharf ist

        ueberraschung: true,    // Knopf "Ueberrasch mich" im Banner
        kuerzlichHinzugefuegt: false, // Jellyfins Reihen "Kuerzlich hinzugefuegt" anzeigen?

        // Vorschlagsreihen: auf false setzen, was du nicht willst
        vorschlaege: {
            weilGesehen: true,      // Aehnliches zu den zuletzt gesehenen Titeln
            ungesehen: true,        // Filme, die das Profil noch nicht kennt
            serien: true,
            topBewertet: true,      // ab 7,5 von 10
            familienvideos: true,
            kurz: true,             // Filme bis 100 Minuten
            musik: true,            // zufaellige Alben
            jahrzehnt: true,        // z. B. "Filme aus den 2000ern"
            nochmal: true           // schon gesehene Filme
        },
        neuTage: 7,             // Abzeichen "NEU" fuer so viele Tage, 0 = aus
        abzeichen4k: true,      // Abzeichen "4K"
        genreReihen: 5,         // Anzahl Genre-Reihen, 0 = aus
        genres: [],             // leer = eure haeufigsten Genres, sonst z. B. ['Fantasy', 'Komödie']
        proReihe: 20,           // Titel pro Genre-Reihe

        // 'auto' = nach Datum. Fest: 'kupfer', 'winter', 'fruehling', 'sommer', 'halloween'
        jahreszeit: 'auto',
        schnee: true,           // Schnee im Winter-Design
        kopfLinks: false,       // Bibliotheks-Links oben in der Kopfleiste zeigen

        name: '',               // leer = Name des Jellyfin-Servers
        sprache: 'auto'         // 'auto' = Sprache von Jellyfin, sonst 'de' oder 'en'
    };

    // Das Plugin liefert die Werte aus seiner Einstellungsseite
    const VOM_PLUGIN = window.FoyerEinstellungen;
    if (VOM_PLUGIN) {
        const vorschlaege = Object.assign({}, EINSTELLUNGEN.vorschlaege, VOM_PLUGIN.vorschlaege);
        Object.assign(EINSTELLUNGEN, VOM_PLUGIN, { vorschlaege: vorschlaege });
    }

    const SPEICHER = 'foyer-login-filme';
    const RUHIG = window.matchMedia('(prefers-reduced-motion: reduce)');

    // Beginn jedes Designs als Monat * 100 + Tag, aufsteigend sortiert
    const KALENDER = [
        [101, 'winter'],     // 1. Januar
        [107, 'kupfer'],     // 7. Januar
        [320, 'fruehling'],  // 20. Maerz
        [601, 'sommer'],     // 1. Juni
        [901, 'kupfer'],     // 1. September
        [1017, 'halloween'], // 17. Oktober
        [1102, 'kupfer'],    // 2. November
        [1201, 'winter']     // 1. Dezember
    ];

    function setzeJahreszeit() {
        let design = EINSTELLUNGEN.jahreszeit;
        if (design === 'auto') {
            const jetzt = new Date();
            const tag = (jetzt.getMonth() + 1) * 100 + jetzt.getDate();
            KALENDER.forEach(function (k) { if (tag >= k[0]) design = k[1]; });
        }
        document.documentElement.setAttribute('data-kk-zeit', design);
    }

    // ---------- Texte: Deutsch, Englisch ----------
    const TEXTE = {
        ueberrasch: ['Überrasch mich', 'Surprise me'],
        suche: ['Suche Film …', 'Finding a movie …'],
        keinFilm: ['Kein Film gefunden', 'No movie found'],
        quiz: ['Film-Quiz', 'Movie quiz'],
        ladeFilme: ['Lade Filme …', 'Loading movies …'],
        beenden: ['Beenden', 'Quit'],
        unscharf: ['Unscharfes Filmbild', 'Blurred movie picture'],
        frage: ['Frage {0} von {1}', 'Question {0} of {1}'],
        punkte: ['{0} Punkte', '{0} points'],
        welcher: ['Welcher Film ist das?', 'Which movie is this?'],
        richtig: ['Richtig! +{0} Punkte', 'Correct! +{0} points'],
        falsch: ['Leider falsch. Das war „{0}“.', 'Not quite. It was “{0}”.'],
        zeitUm: ['Zeit abgelaufen. Das war „{0}“.', 'Time is up. It was “{0}”.'],
        weiter: ['Weiter', 'Next'],
        ergebnis: ['Zum Ergebnis', 'See result'],
        bestenliste: ['Bestenliste', 'Leaderboard'],
        geschafft: ['Geschafft!', 'Done!'],
        bilanz: ['{0} von {1} richtig.', '{0} of {1} correct.'],
        neuerRekord: ['Neuer Rekord!', 'New record!'],
        rekord: ['Dein Rekord: {0} Punkte', 'Your record: {0} points'],
        nochmalSpielen: ['Nochmal spielen', 'Play again'],
        zurueck: ['Zurück zu {0}', 'Back to {0}'],
        zuWenig: ['Für das Quiz braucht es mindestens 4 Filme mit Hintergrundbild.', 'The quiz needs at least 4 movies with a backdrop image.'],
        quizFehler: ['Das Quiz konnte nicht geladen werden.', 'The quiz could not be loaded.'],
        links: ['Zurück', 'Back'],
        rechts: ['Weiter', 'Forward'],
        weil: ['Weil du „{0}“ gesehen hast', 'Because you watched “{0}”'],
        ungesehen: ['Noch nicht gesehen', 'Not watched yet'],
        serien: ['Serien für dich', 'Shows for you'],
        heimvideos: ['Familienvideos wiederentdecken', 'Rediscover home videos'],
        top: ['Top bewertet', 'Top rated'],
        musik: ['Musik für dich', 'Music for you'],
        kurz: ['Kurzer Abend? Filme bis 100 Minuten', 'Short on time? Movies under 100 minutes'],
        jahrzehnt: ['Filme aus den {0}ern', 'Movies from the {0}s'],
        nochmal: ['Nochmal ansehen', 'Watch again'],
        welten: ['Welten', 'Worlds'],
        schliessen: ['Schließen', 'Close'],
        ladeTitel: ['Lade Titel …', 'Loading titles …'],
        stand: ['{0} von {1} gesehen', '{0} of {1} watched'],
        leer: ['Hier ist noch nichts.', 'Nothing here yet.'],
        vonVorn: ['Von vorn: {0}', 'From the start: {0}'],
        weiterMit: ['Weiter mit: {0}', 'Continue with: {0}'],
        starten: ['Starten: {0}', 'Start: {0}'],
        gesehen: ['{0}, gesehen', '{0}, watched'],
        titelFehler: ['Die Titel konnten nicht geladen werden.', 'The titles could not be loaded.'],
        banner: ['Vorgeschlagene Filme und Serien', 'Suggested movies and shows'],
        mehrInfos: ['Mehr Infos', 'More info'],
        noch: ['noch {0} Min.', '{0} min left'],
        minuten: ['{0} Min.', '{0} min'],
        zurSerie: ['Zur Serie', 'Go to show'],
        weiterschauen: ['Weiterschauen', 'Resume'],
        naechste: ['Nächste Folge', 'Next episode'],
        abspielen: ['Abspielen', 'Play'],
        folge: ['S{0}:F{1}', 'S{0}:E{1}'],
        zitat: ['„{0}“', '“{0}”']
    };

    function sprache() {
        if (EINSTELLUNGEN.sprache === 'de' || EINSTELLUNGEN.sprache === 'en') return EINSTELLUNGEN.sprache;
        return (document.documentElement.lang || navigator.language || '').toLowerCase().startsWith('de') ? 'de' : 'en';
    }

    // txt('frage', 1, 10) -> "Frage 1 von 10"
    function txt(name) {
        const werte = Array.prototype.slice.call(arguments, 1);
        return TEXTE[name][sprache() === 'de' ? 0 : 1].replace(/\{(\d)\}/g, function (_, i) { return werte[i]; });
    }

    function kinoName() {
        const api = window.ApiClient;
        return EINSTELLUNGEN.name || (api && api.serverName && api.serverName()) || 'Jellyfin';
    }

    // Name und Schalter, auf die das CSS reagiert
    function setzeMerkmale() {
        const seite = document.documentElement;
        const werte = {
            'data-kk-sprache': sprache(),
            'data-kk-links': EINSTELLUNGEN.kopfLinks ? 'an' : 'aus',
            'data-kk-schnee': EINSTELLUNGEN.schnee ? 'an' : 'aus'
        };
        Object.keys(werte).forEach(function (k) {
            if (seite.getAttribute(k) !== werte[k]) seite.setAttribute(k, werte[k]);
        });
        const name = '"' + kinoName().replace(/["\\\n]/g, '') + '"';
        if (seite.style.getPropertyValue('--kk-marke') !== name) seite.style.setProperty('--kk-marke', name);
    }

    // ---------- Helfer ----------
    function el(tag, klasse, text) {
        const e = document.createElement(tag);
        if (klasse) e.className = klasse;
        if (text) e.textContent = text;
        return e;
    }

    function bildUrl(id, art, tag, breite) {
        return window.ApiClient.getUrl('Items/' + id + '/Images/' + art, {
            tag: tag, maxWidth: breite, quality: 85
        });
    }

    // Feste Stufen, damit das NAS jedes Bild nur in wenigen Groessen berechnen muss
    const STUFEN = [240, 320, 400, 500, 640, 960, 1280, 1600, 1920];
    function stufe(pixel) {
        return STUFEN.find(function (s) { return s >= pixel; }) || 1920;
    }

    // Breite fuer ein 16:9-Bild, das eine Flaeche ganz fuellt. Mehr als 1,5-fache Schaerfe sieht man dort nicht.
    function fuellBreite(breite, hoehe) {
        const schaerfe = window.innerWidth <= 600 ? 1.25 : 1.5;
        return stufe(Math.max(breite, hoehe * 16 / 9) * Math.min(window.devicePixelRatio || 1, schaerfe));
    }

    function kartenBreite(form) {
        const b = window.innerWidth;
        const css = form === 'quer' ? Math.min(304, Math.max(192, b * 0.22)) : Math.min(184, Math.max(120, b * 0.13));
        return stufe(css * Math.min(window.devicePixelRatio || 1, 2));
    }

    function sichtbar(e) {
        return e.isConnected && e.getClientRects().length > 0;
    }

    function frage(werte) {
        const api = window.ApiClient;
        return api.getJSON(api.getUrl('Items', Object.assign({
            userId: api.getCurrentUserId(),
            recursive: true,
            // Spart dem Server Arbeit: keine Gesamtzahl, nur die benoetigten Bilder
            enableTotalRecordCount: false,
            imageTypeLimit: 1,
            enableImageTypes: 'Primary,Backdrop,Logo'
        }, werte))).then(function (antwort) { return antwort.Items || []; });
    }

    // Diese Angaben liest Jellyfin beim Klick aus, um abzuspielen oder die Detailseite zu oeffnen
    function verknuepfe(knopf, t) {
        knopf.dataset.id = t.id;
        knopf.dataset.serverid = t.server;
        knopf.dataset.type = t.typ;
        knopf.dataset.mediatype = t.medium || '';
        knopf.dataset.isfolder = String(t.typ === 'Series');
        knopf.dataset.positionticks = String(t.position || 0);
    }

    function alsTitel(t) {
        const folge = t.Type === 'Episode';
        const daten = t.UserData || {};
        const eigenesBild = t.BackdropImageTags && t.BackdropImageTags[0];
        const eigenesLogo = t.ImageTags && t.ImageTags.Logo;
        const nummer = folge && t.ParentIndexNumber != null && t.IndexNumber != null
            ? txt('folge', t.ParentIndexNumber, t.IndexNumber) + ' ' : '';
        return {
            id: t.Id,
            // Folgen haben meist kein eigenes Hintergrundbild, dann gilt das der Serie
            bild: eigenesBild || (t.ParentBackdropImageTags && t.ParentBackdropImageTags[0]),
            bildId: eigenesBild ? t.Id : t.ParentBackdropItemId,
            logo: eigenesLogo || t.ParentLogoImageTag,
            logoId: eigenesLogo ? t.Id : t.ParentLogoItemId,
            name: folge ? t.SeriesName || t.Name : t.Name,
            folge: folge ? nummer + txt('zitat', t.Name) : '',
            serie: t.SeriesId,
            typ: t.Type,
            medium: t.MediaType,
            server: t.ServerId,
            text: t.Overview,
            jahr: t.ProductionYear,
            freigabe: t.OfficialRating,
            minuten: t.RunTimeTicks ? Math.round(t.RunTimeTicks / 600000000) : 0,
            genres: (t.Genres || []).slice(0, 2),
            position: daten.PlaybackPositionTicks || 0,
            prozent: t.RunTimeTicks ? Math.min(100, (daten.PlaybackPositionTicks || 0) / t.RunTimeTicks * 100) : 0
        };
    }

    // Angefangenes und die naechste Folge laufender Serien
    function ladeAngefangene() {
        const anzahl = EINSTELLUNGEN.weiterschauen;
        if (!anzahl) return Promise.resolve([]);
        const api = window.ApiClient;
        return Promise.all([
            sicher(frage({
                includeItemTypes: 'Movie,Episode', filters: 'IsResumable', sortBy: 'DatePlayed',
                sortOrder: 'Descending', limit: anzahl * 3, fields: 'Overview,Genres'
            })),
            sicher(api.getJSON(api.getUrl('Shows/NextUp', {
                userId: api.getCurrentUserId(), limit: anzahl * 2, fields: 'Overview,Genres', enableResumable: false
            })).then(function (antwort) { return antwort.Items || []; }))
        ]).then(function (listen) {
            const serien = new Set();
            return listen[0].concat(listen[1]).map(alsTitel).filter(function (t) {
                if (!t.bild) return false;
                if (t.serie) {
                    if (serien.has(t.serie)) return false;
                    serien.add(t.serie);
                }
                return true;
            }).slice(0, anzahl);
        });
    }

    function ladeTitel() {
        return Promise.all([ladeAngefangene(), frage({
            includeItemTypes: EINSTELLUNGEN.typen,
            imageTypes: 'Backdrop',
            sortBy: EINSTELLUNGEN.sortierung,
            sortOrder: 'Descending',
            limit: EINSTELLUNGEN.anzahl + EINSTELLUNGEN.weiterschauen,
            fields: 'Overview,Genres',
            enableUserData: true
        })]).then(function (listen) {
            const zuerst = listen[0];
            const belegt = new Set();
            zuerst.forEach(function (t) { belegt.add(t.id).add(t.serie); });
            const vorschlaege = listen[1].map(alsTitel).filter(function (t) {
                return t.bild && !belegt.has(t.id);
            }).slice(0, Math.max(1, EINSTELLUNGEN.anzahl - zuerst.length));
            return { alle: zuerst.concat(vorschlaege), vorschlaege: vorschlaege };
        });
    }

    // ---------- Buehne: zwei Bildebenen, die weich ueberblenden ----------
    function baueBuehne(titel, wurzel, zeige, vollbild) {
        const ebenen = [el('div', 'kk-bild'), el('div', 'kk-bild')];
        ebenen.forEach(function (e) { wurzel.appendChild(e); });
        let aktiv = 0;
        let index = -1;
        let auftrag = 0;
        let uhr = null;

        function gehe(ziel) {
            const neu = (ziel + titel.length) % titel.length;
            const t = titel[neu];
            const meiner = ++auftrag;
            const url = bildUrl(t.bildId || t.id, 'Backdrop/0', t.bild, vollbild
                ? fuellBreite(window.innerWidth, window.innerHeight)
                : fuellBreite(window.innerWidth, Math.min(704, Math.max(512, window.innerHeight * 0.62))));
            const vorab = new Image();
            vorab.onload = function () {
                if (meiner !== auftrag) return;
                aktiv = 1 - aktiv;
                ebenen[aktiv].style.backgroundImage = 'url("' + url + '")';
                ebenen[aktiv].classList.add('kk-an');
                ebenen[1 - aktiv].classList.remove('kk-an');
                index = neu;
                zeige(t, neu);
                if (wurzel.kkBereit) wurzel.kkBereit();
                stelle();
            };
            // Kaputtes Bild: Titel merken und beim naechsten Takt weitergehen
            vorab.onerror = function () {
                if (meiner !== auftrag) return;
                index = neu;
                if (wurzel.kkBereit) wurzel.kkBereit();
                stelle();
            };
            vorab.src = url;
        }

        function stelle() {
            clearTimeout(uhr);
            if (titel.length < 2 || RUHIG.matches) return;
            uhr = setTimeout(function () {
                if (!wurzel.isConnected) return;
                const pause = document.hidden || !sichtbar(wurzel)
                    || wurzel.matches(':hover') || wurzel.contains(document.activeElement);
                if (pause) stelle();
                else gehe(index + 1);
            }, EINSTELLUNGEN.sekunden * 1000);
        }

        return {
            gehe: gehe,
            stelle: stelle,
            weiter: function (schritt) { gehe(index + schritt); }
        };
    }

    // Logo des Films, sonst sein Name als Text
    function setzeName(ziel, t) {
        ziel.textContent = '';
        if (!t.logo) {
            ziel.textContent = t.name;
            return;
        }
        const bild = el('img');
        bild.alt = t.name;
        bild.onerror = function () { ziel.textContent = t.name; };
        bild.src = bildUrl(t.logoId || t.id, 'Logo', t.logo, stufe(Math.min(416, window.innerWidth * 0.7) * Math.min(window.devicePixelRatio || 1, 2)));
        ziel.appendChild(bild);
    }

    // ---------- "Ueberrasch mich": zufaelliger ungesehener Film ----------
    function baueUeberraschung() {
        const TEXT = txt('ueberrasch');
        const rahmen = el('span', 'kk-zufall');
        const knopf = el('button', 'kk-knopf kk-mehr', TEXT);
        const starter = el('button', 'itemAction');
        knopf.type = starter.type = 'button';
        starter.hidden = true;
        starter.dataset.action = 'resume';

        function zufall(filter) {
            return frage(Object.assign({
                includeItemTypes: 'Movie', sortBy: 'Random', limit: 1, enableUserData: true
            }, filter));
        }

        knopf.addEventListener('click', function (e) {
            e.stopPropagation();
            if (knopf.disabled) return;
            knopf.disabled = true;
            knopf.textContent = txt('suche');
            zufall({ isPlayed: false }).then(function (filme) {
                return filme.length ? filme : zufall({});
            }).then(function (filme) {
                if (!filme.length) throw new Error('keine Filme gefunden');
                const f = filme[0];
                verknuepfe(starter, {
                    id: f.Id, server: f.ServerId, typ: f.Type, medium: f.MediaType,
                    position: f.UserData && f.UserData.PlaybackPositionTicks
                });
                starter.click();
                knopf.textContent = TEXT;
            }).catch(function (fehler) {
                console.warn('[Foyer] Zufallsfilm', fehler);
                knopf.textContent = txt('keinFilm');
                setTimeout(function () { knopf.textContent = TEXT; }, 3000);
            }).then(function () { knopf.disabled = false; });
        });

        rahmen.append(knopf, starter);
        return rahmen;
    }

    // ---------- Kino-Intro ----------
    const INTRO = 'foyer-intro-gezeigt';

    function introMerker(wert) {
        try {
            if (wert === undefined) return sessionStorage.getItem(INTRO);
            if (wert) sessionStorage.setItem(INTRO, wert);
            else sessionStorage.removeItem(INTRO);
        } catch (e) { /* Speicher gesperrt */ }
        return wert || null;
    }

    // Tiefer Schlag, dann ein warmer Akkord. Browser erlauben Ton erst nach einem Tippen.
    function introKlang() {
        const ton = EINSTELLUNGEN.introTon;
        if (!ton) return function () {};
        if (typeof ton === 'string') {
            const datei = new Audio(ton);
            datei.volume = 0.6;
            datei.play().catch(function () { /* Ton gesperrt */ });
            return function () { datei.pause(); };
        }
        const Klang = window.AudioContext || window.webkitAudioContext;
        if (!Klang) return function () {};
        const k = new Klang();
        if (k.state !== 'running') {
            k.close();
            return function () {};
        }
        const aus = k.createGain();
        aus.gain.value = 0.5;
        aus.connect(k.destination);
        [[55, 0, 0.9, 0.7, 'sine'], [220, 0.45, 1.7, 0.13, 'triangle'], [277.18, 0.55, 1.6, 0.11, 'triangle'],
            [329.63, 0.65, 1.5, 0.11, 'triangle'], [440, 0.75, 1.4, 0.08, 'sine']].forEach(function (n) {
            const o = k.createOscillator();
            const g = k.createGain();
            const t = k.currentTime + n[1];
            o.type = n[4];
            o.frequency.value = n[0];
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(n[3], t + 0.04);
            g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
            o.connect(g).connect(aus);
            o.start(t);
            o.stop(t + n[2]);
        });
        let zu = false;
        return function () {
            if (zu) return;
            zu = true;
            k.close();
        };
    }

    function zeigeIntro() {
        if (!EINSTELLUNGEN.intro || introMerker()) return;
        introMerker('ja');
        const buehne = el('div', 'kk-intro');
        buehne.setAttribute('aria-hidden', 'true');
        buehne.append(el('div', 'kk-intro-logo'), el('div', 'kk-intro-text', kinoName()));
        document.body.appendChild(buehne);
        const stoppe = introKlang();
        let fertig = false;
        function ende() {
            if (fertig) return;
            fertig = true;
            buehne.classList.add('kk-intro-ende');
            setTimeout(function () {
                buehne.remove();
                stoppe();
            }, 450);
        }
        buehne.addEventListener('click', ende);
        setTimeout(ende, RUHIG.matches ? 900 : 2300);
    }

    // ---------- Film-Quiz ----------
    function starteQuiz() {
        if (document.querySelector('.kk-quiz')) return;
        const REKORD = 'foyer-quiz-' + window.ApiClient.getCurrentUserId();
        const fenster = el('dialog', 'kk-quiz');
        fenster.setAttribute('aria-label', txt('quiz'));
        const kopf = el('div', 'kk-quiz-kopf');
        const stand = el('span', '', txt('ladeFilme'));
        const punkteText = el('span', 'kk-quiz-punkte');
        const zu = el('button', 'kk-knopf kk-mehr', txt('beenden'));
        zu.type = 'button';
        kopf.append(stand, punkteText, zu);
        const rahmen = el('div', 'kk-quiz-rahmen');
        const bild = el('img', 'kk-quiz-bild');
        bild.alt = txt('unscharf');
        const balken = el('div', 'kk-quiz-balken');
        rahmen.append(bild, balken);
        const meldung = el('div', 'kk-quiz-meldung');
        meldung.setAttribute('aria-live', 'polite');
        const antworten = el('div', 'kk-quiz-antworten');
        fenster.append(kopf, rahmen, meldung, antworten);
        document.body.appendChild(fenster);
        fenster.showModal();

        const DAUER = EINSTELLUNGEN.quizSekunden * 1000;
        let filme = [];
        let fragen = [];
        let runde = 0;
        let punkte = 0;
        let richtige = 0;
        let uhr = null;

        function schliesse() {
            clearTimeout(uhr);
            bild.onload = bild.onerror = null;
            window.removeEventListener('hashchange', schliesse);
            if (fenster.open) fenster.close();
            fenster.remove();
        }
        zu.addEventListener('click', schliesse);
        fenster.addEventListener('close', schliesse);
        window.addEventListener('hashchange', schliesse);

        function knopf(text, klasse, tat) {
            const k = el('button', 'kk-knopf ' + klasse, text);
            k.type = 'button';
            k.addEventListener('click', function () { tat(k); });
            antworten.appendChild(k);
            return k;
        }

        function neuesSpiel() {
            fragen = mische(filme.slice()).slice(0, EINSTELLUNGEN.quizRunden);
            runde = punkte = richtige = 0;
            fenster.classList.remove('kk-quiz-ende');
            frageStellen();
        }

        function frageStellen() {
            if (runde >= fragen.length) return auswertung();
            const film = fragen[runde];
            stand.textContent = txt('frage', runde + 1, fragen.length);
            punkteText.textContent = txt('punkte', punkte);
            meldung.textContent = txt('welcher');
            antworten.textContent = '';
            fenster.classList.remove('kk-quiz-scharf', 'kk-quiz-laeuft');
            bild.removeAttribute('src');
            bild.onload = function () {
                let offen = true;
                const falsche = mische(filme.filter(function (f) { return f !== film; })).slice(0, 3);
                void bild.offsetWidth; // Startzustand der Unschaerfe festhalten
                fenster.style.setProperty('--kk-dauer', DAUER + 'ms');
                fenster.classList.add('kk-quiz-laeuft');
                const beginn = performance.now();

                function aufloesen(gewaehlt) {
                    if (!offen) return;
                    offen = false;
                    clearTimeout(uhr);
                    const anteil = Math.min(1, (performance.now() - beginn) / DAUER);
                    const richtig = gewaehlt && gewaehlt.textContent === film.Name;
                    fenster.classList.remove('kk-quiz-laeuft');
                    fenster.classList.add('kk-quiz-scharf');
                    Array.from(antworten.children).forEach(function (k) {
                        k.disabled = true;
                        if (k.textContent === film.Name) k.classList.add('kk-richtig');
                    });
                    if (richtig) {
                        const plus = Math.round((1000 - 900 * anteil) / 10) * 10;
                        punkte += plus;
                        richtige++;
                        meldung.textContent = txt('richtig', plus);
                    } else {
                        if (gewaehlt) gewaehlt.classList.add('kk-falsch');
                        meldung.textContent = txt(gewaehlt ? 'falsch' : 'zeitUm', film.Name);
                    }
                    punkteText.textContent = txt('punkte', punkte);
                    runde++;
                    knopf(runde < fragen.length ? txt('weiter') : txt('ergebnis'), 'kk-start kk-quiz-weiter', frageStellen).focus();
                }

                mische(falsche.concat(film)).forEach(function (f) {
                    knopf(f.Name, 'kk-mehr', aufloesen);
                });
                uhr = setTimeout(function () { aufloesen(null); }, DAUER);
            };
            bild.onerror = function () {
                fragen.splice(runde, 1);
                frageStellen();
            };
            bild.src = bildUrl(film.Id, 'Backdrop/0', film.BackdropImageTags[0], fuellBreite(Math.min(1024, window.innerWidth), window.innerHeight * 0.65));
        }

        // Gemeinsam fuer alle Geraete, nur mit dem Plugin
        function zeigeBestenliste() {
            if (!VOM_PLUGIN) return;
            const api = window.ApiClient;
            const spiel = fragen;
            api.ajax({ type: 'POST', url: api.getUrl('Foyer/Bestenliste', { punkte: punkte }), dataType: 'json' }).then(function (liste) {
                if (fragen !== spiel || !fenster.classList.contains('kk-quiz-ende')) return;
                const tafel = el('ol', 'kk-bestenliste');
                tafel.setAttribute('aria-label', txt('bestenliste'));
                liste.slice(0, 5).forEach(function (e) {
                    const zeile = el('li');
                    zeile.append(el('span', '', e.Name), el('span', '', txt('punkte', e.Punkte)));
                    tafel.appendChild(zeile);
                });
                meldung.appendChild(tafel);
            }).catch(function (fehler) {
                console.warn('[Foyer] Bestenliste', fehler);
            });
        }

        function auswertung() {
            let rekord = 0;
            try {
                rekord = Number(localStorage.getItem(REKORD)) || 0;
                if (punkte > rekord) localStorage.setItem(REKORD, String(punkte));
            } catch (e) { /* ohne Rekord */ }
            fenster.classList.add('kk-quiz-ende');
            stand.textContent = txt('geschafft');
            punkteText.textContent = '';
            meldung.textContent = '';
            meldung.append(el('strong', '', txt('punkte', punkte)),
                el('span', '', txt('bilanz', richtige, fragen.length) + ' '
                    + (punkte > rekord ? txt('neuerRekord') : txt('rekord', rekord))));
            zeigeBestenliste();
            antworten.textContent = '';
            knopf(txt('nochmalSpielen'), 'kk-start', neuesSpiel).focus();
            knopf(txt('zurueck', kinoName()), 'kk-mehr', schliesse);
        }

        frage({
            includeItemTypes: 'Movie', imageTypes: 'Backdrop', sortBy: 'Random', limit: 300, enableUserData: false
        }).then(function (items) {
            const namen = new Set();
            filme = items.filter(function (i) {
                if (!i.BackdropImageTags || !i.BackdropImageTags.length || namen.has(i.Name)) return false;
                namen.add(i.Name);
                return true;
            });
            if (!fenster.isConnected) return;
            if (filme.length < 4) {
                stand.textContent = txt('quiz');
                fenster.classList.add('kk-quiz-ende');
                meldung.textContent = txt('zuWenig');
                return;
            }
            neuesSpiel();
        }).catch(function (fehler) {
            console.warn('[Foyer] Quiz', fehler);
            stand.textContent = txt('quizFehler');
        });
    }

    // ---------- Abzeichen "NEU" und "4K" ----------
    const abzeichen = { benutzer: '', zeit: 0, neu: new Map(), vierK: new Set() };

    function ladeAbzeichen() {
        const benutzer = window.ApiClient.getCurrentUserId();
        if (abzeichen.benutzer === benutzer && Date.now() - abzeichen.zeit < 600000) return;
        abzeichen.benutzer = benutzer;
        abzeichen.zeit = Date.now();
        const grenze = Date.now() - EINSTELLUNGEN.neuTage * 86400000;
        Promise.all([
            EINSTELLUNGEN.neuTage > 0 ? sicher(frage({
                includeItemTypes: 'Movie,Series,Episode', isPlayed: false, sortBy: 'DateCreated',
                sortOrder: 'Descending', limit: 300, fields: 'DateCreated', enableImages: false
            })) : Promise.resolve([]),
            EINSTELLUNGEN.abzeichen4k ? sicher(frage({
                includeItemTypes: 'Movie', is4K: true, limit: 2000, enableImages: false, enableUserData: false
            })) : Promise.resolve([])
        ]).then(function (daten) {
            if (abzeichen.benutzer !== benutzer) return;
            abzeichen.neu = new Map();
            const frisch = daten[0].filter(function (i) { return new Date(i.DateCreated).getTime() >= grenze; });
            // Erst die Serien ueber ihre neuen Folgen, dann ganz neue Titel
            frisch.forEach(function (i) { if (i.SeriesId) abzeichen.neu.set(i.SeriesId, 'folge'); });
            frisch.forEach(function (i) { abzeichen.neu.set(i.Id, 'neu'); });
            abzeichen.vierK = new Set(daten[1].map(function (i) { return i.Id; }));
            markiere(true);
        });
    }

    function markiere(alle) {
        if (!abzeichen.neu.size && !abzeichen.vierK.size && !alle) return;
        document.querySelectorAll('.card[data-id], .kk-karte').forEach(function (k) {
            const neu = abzeichen.neu.get(k.dataset.id) || '';
            const vierK = abzeichen.vierK.has(k.dataset.id);
            if ((k.dataset.kkNeu || '') !== neu) {
                if (neu) k.dataset.kkNeu = neu;
                else delete k.dataset.kkNeu;
            }
            if (('kk4k' in k.dataset) !== vierK) {
                if (vierK) k.dataset.kk4k = '';
                else delete k.dataset.kk4k;
            }
        });
    }

    // ---------- Vorschlags- und Genre-Reihen ----------
    function mische(liste) {
        for (let i = liste.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            const merker = liste[i];
            liste[i] = liste[k];
            liste[k] = merker;
        }
        return liste;
    }

    function baueKarte(i, breite) {
        const karte = el('button', 'kk-karte itemAction');
        karte.type = 'button';
        karte.dataset.action = 'link';
        verknuepfe(karte, { id: i.Id, server: i.ServerId, typ: i.Type, medium: i.MediaType });
        const bild = el('img');
        bild.loading = 'lazy';
        bild.alt = '';
        if (i.ImageTags && i.ImageTags.Primary) bild.src = bildUrl(i.Id, 'Primary', i.ImageTags.Primary, breite);
        karte.append(bild, el('span', '', i.Name));
        return karte;
    }

    // Karten einer Reihe entstehen erst kurz bevor sie sichtbar wird
    const inSicht = 'IntersectionObserver' in window ? new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (e) {
            if (!e.isIntersecting) return;
            inSicht.unobserve(e.target);
            e.target.kkFuelle();
        });
    }, { rootMargin: '700px 0px' }) : null;

    function baueReihe(genre, items, form) {
        const reihe = el('section', 'kk-reihe');
        const kopf = el('div', 'kk-reihenkopf');
        kopf.appendChild(el('h2', 'sectionTitle', genre));

        const huelle = el('div');
        huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer kk-karten' + (form ? ' kk-' + form : '') + '" data-contextmenu="false" data-multiselect="false"></div>';
        const karten = huelle.firstChild;
        karten.classList.add('kk-leer');
        reihe.kkFuelle = function () {
            items.forEach(function (i) {
                karten.appendChild(baueKarte(i, kartenBreite(form)));
            });
            karten.classList.remove('kk-leer');
        };
        if (inSicht) inSicht.observe(reihe);
        else reihe.kkFuelle();

        const pfeile = el('div', 'kk-pfeile');
        [['‹', txt('links'), -1], ['›', txt('rechts'), 1]].forEach(function (p) {
            const knopf = el('button', 'kk-pfeil', p[0]);
            knopf.type = 'button';
            knopf.setAttribute('aria-label', genre + ': ' + p[1]);
            knopf.addEventListener('click', function () {
                karten.scrollBy({
                    left: p[2] * karten.clientWidth * 0.85,
                    behavior: RUHIG.matches ? 'auto' : 'smooth'
                });
            });
            pfeile.appendChild(knopf);
        });
        kopf.appendChild(pfeile);
        reihe.append(kopf, karten);
        return reihe;
    }

    function mitBild(items) {
        return items.filter(function (i) { return i.ImageTags && i.ImageTags.Primary; });
    }

    function gesehen(i) {
        return Boolean(i.UserData && i.UserData.Played);
    }

    // Faellt eine Abfrage aus, fehlt nur diese eine Reihe
    function sicher(versprechen) {
        return versprechen.catch(function (fehler) {
            console.warn('[Foyer] Reihe konnte nicht geladen werden', fehler);
            return [];
        });
    }

    // "Weil du ... gesehen hast": Jellyfins eigene Aehnlichkeitssuche
    function ladeAehnliche() {
        const api = window.ApiClient;
        return frage({
            includeItemTypes: EINSTELLUNGEN.typen, isPlayed: true,
            sortBy: 'DatePlayed', sortOrder: 'Descending', limit: 2
        }).then(function (letzte) {
            return Promise.all(letzte.map(function (l) {
                return api.getJSON(api.getUrl('Items/' + l.Id + '/Similar', {
                    userId: api.getCurrentUserId(), limit: 30
                })).then(function (antwort) {
                    return {
                        titel: txt('weil', l.Name),
                        items: mitBild(antwort.Items || []).filter(function (i) { return !gesehen(i); })
                    };
                });
            }));
        });
    }

    function ladeReihen() {
        const benutzer = window.ApiClient.getCurrentUserId();
        const an = EINSTELLUNGEN.vorschlaege;
        const nichts = Promise.resolve([]);
        return Promise.all([
            // Eine Abfrage fuer alle Film-, Serien- und Genre-Reihen
            sicher(frage({
                includeItemTypes: EINSTELLUNGEN.typen, imageTypes: 'Primary', fields: 'Genres',
                sortBy: 'Random', limit: 1500, enableUserData: true
            }).then(mitBild)),
            an.weilGesehen ? sicher(ladeAehnliche()) : nichts,
            an.familienvideos ? sicher(frage({
                includeItemTypes: 'Video', imageTypes: 'Primary', sortBy: 'Random', limit: EINSTELLUNGEN.proReihe
            }).then(mitBild)) : nichts,
            an.musik ? sicher(frage({
                includeItemTypes: 'MusicAlbum', imageTypes: 'Primary', sortBy: 'Random', limit: EINSTELLUNGEN.proReihe
            }).then(mitBild)) : nichts
        ]).then(function (daten) {
            const alle = daten[0];
            const filme = alle.filter(function (i) { return i.Type === 'Movie'; });
            const reihen = [];

            function dazu(titel, items, form, mindestens) {
                if (items.length < (mindestens || 4)) return;
                reihen.push({ titel: titel, form: form || '', items: items.slice(0, EINSTELLUNGEN.proReihe).map(function (i) {
                    return { Id: i.Id, ServerId: i.ServerId, Type: i.Type, MediaType: i.MediaType, Name: i.Name,
                        ImageTags: { Primary: i.ImageTags.Primary } };
                }) });
            }

            // Genres nach Haeufigkeit, oder die Wunschliste
            const nach = new Map();
            alle.forEach(function (i) {
                (i.Genres || []).forEach(function (g) {
                    if (!nach.has(g)) nach.set(g, []);
                    nach.get(g).push(i);
                });
            });
            const wunsch = EINSTELLUNGEN.genres.length > 0;
            const genres = (wunsch ? EINSTELLUNGEN.genres.map(function (w) {
                return Array.from(nach.keys()).find(function (g) {
                    return g.toLowerCase() === w.toLowerCase();
                });
            }).filter(Boolean) : Array.from(nach.keys()).sort(function (a, b) {
                return nach.get(b).length - nach.get(a).length;
            }).filter(function (g) { return nach.get(g).length >= 4; })).slice(0, EINSTELLUNGEN.genreReihen);
            function genreReihe() {
                const g = genres.shift();
                if (g) dazu(g, mische(nach.get(g).slice()), '', wunsch ? 1 : 4);
            }

            daten[1].forEach(function (a) { dazu(a.titel, a.items); });
            if (an.ungesehen) {
                dazu(txt('ungesehen'), mische(filme.filter(function (i) { return !gesehen(i); })));
            }
            if (an.serien) {
                dazu(txt('serien'), mische(alle.filter(function (i) { return i.Type === 'Series'; })), '', 1);
            }
            genreReihe();
            if (an.familienvideos) dazu(txt('heimvideos'), daten[2], 'quer', 1);
            if (an.topBewertet) {
                dazu(txt('top'), filme.filter(function (i) { return i.CommunityRating >= 7.5; })
                    .sort(function (a, b) { return b.CommunityRating - a.CommunityRating; }));
            }
            genreReihe();
            if (an.musik) dazu(txt('musik'), daten[3], 'quadrat', 1);
            if (an.kurz) {
                dazu(txt('kurz'), mische(filme.filter(function (i) {
                    return i.RunTimeTicks && i.RunTimeTicks <= 60000000000;
                })));
            }
            genreReihe();
            if (an.jahrzehnt) {
                const zeiten = new Map();
                filme.forEach(function (i) {
                    if (!i.ProductionYear) return;
                    const z = Math.floor(i.ProductionYear / 10) * 10;
                    if (!zeiten.has(z)) zeiten.set(z, []);
                    zeiten.get(z).push(i);
                });
                const moeglich = Array.from(zeiten.keys()).filter(function (z) { return zeiten.get(z).length >= 4; });
                if (moeglich.length) {
                    const z = mische(moeglich)[0];
                    dazu(txt('jahrzehnt', z >= 1930 && z < 2000 ? z % 100 : z), mische(zeiten.get(z)));
                }
            }
            if (an.nochmal) dazu(txt('nochmal'), mische(filme.filter(gesehen)));
            while (genres.length) genreReihe();

            if (!reihen.length) return;
            merkeStand(benutzer, 'reihen', reihen);
            setzeTeil('reihen', baueReihen(reihen), benutzer);
        });
    }

    function baueReihen(reihen) {
        const alle = el('div', 'kk-reihen');
        reihen.forEach(function (r) { alle.appendChild(baueReihe(r.titel, r.items, r.form)); });
        return alle;
    }

    // ---------- Welten ----------
    const WELT_FELDER = { sortBy: 'PremiereDate,ProductionYear,SortName', sortOrder: 'Ascending', enableUserData: true };

    function weltBild(items) {
        for (const i of items) {
            if (i.BackdropImageTags && i.BackdropImageTags.length) {
                return { id: i.Id, art: 'Backdrop/0', tag: i.BackdropImageTags[0] };
            }
        }
        return null;
    }

    function ladeWelten() {
        const benutzer = window.ApiClient.getCurrentUserId();
        const eigene = EINSTELLUNGEN.welten.map(function (w) {
            return sicher(Promise.all([].concat(w.suche).map(function (s) {
                return frage(Object.assign({ includeItemTypes: 'Movie,Series', searchTerm: s, limit: 60 }, WELT_FELDER))
                    .then(function (items) {
                        // Jellyfins Suche ist unscharf, deshalb den Namen selbst pruefen
                        return items.filter(function (i) { return i.Name.toLowerCase().includes(s.toLowerCase()); });
                    });
            }))).then(function (listen) {
                const nach = new Map();
                listen.flat().forEach(function (i) { nach.set(i.Id, i); });
                const items = Array.from(nach.values()).sort(function (a, b) {
                    return String(a.PremiereDate || a.ProductionYear || '9').localeCompare(String(b.PremiereDate || b.ProductionYear || '9'));
                });
                return { name: w.name, farbe: w.farbe, bild: weltBild(items),
                    items: items.map(function (i) { return { Id: i.Id }; }) };
            });
        });
        const sammlungen = !EINSTELLUNGEN.sammlungen ? Promise.resolve([]) : sicher(frage({
            includeItemTypes: 'BoxSet', sortBy: 'SortName', limit: 20
        })).then(function (sets) {
            return sets.map(function (s) {
                return { name: s.Name, id: s.Id, bild: weltBild([s])
                    || (s.ImageTags && s.ImageTags.Primary ? { id: s.Id, art: 'Primary', tag: s.ImageTags.Primary } : null) };
            });
        });
        return Promise.all([Promise.all(eigene), sammlungen]).then(function (daten) {
            const welten = daten[0].filter(function (w) { return w.items.length; });
            daten[1].forEach(function (s) {
                // "Harry Potter Filmreihe" nicht zusaetzlich zur Welt "Harry Potter" zeigen
                const doppelt = welten.some(function (w) { return s.name.toLowerCase().includes(w.name.toLowerCase()); });
                if (!doppelt) welten.push(s);
            });
            if (!welten.length) return;
            merkeStand(benutzer, 'welten', welten);
            setzeTeil('welten', baueWelten(welten), benutzer);
        });
    }

    function baueWelten(welten) {
        const bereich = el('section', 'kk-welten');
        bereich.setAttribute('aria-label', txt('welten'));
        welten.forEach(function (w) {
            const kachel = el('button', 'kk-welt');
            kachel.type = 'button';
            if (w.farbe) kachel.style.setProperty('--kk-welt', w.farbe);
            if (w.bild) {
                const bild = el('img');
                bild.alt = '';
                bild.loading = 'lazy';
                bild.src = bildUrl(w.bild.id, w.bild.art, w.bild.tag, stufe(Math.min(384, window.innerWidth * 0.45) * Math.min(window.devicePixelRatio || 1, 2)));
                kachel.appendChild(bild);
            }
            kachel.appendChild(el('span', '', w.name));
            kachel.addEventListener('click', function () { oeffneWelt(w); });
            bereich.appendChild(kachel);
        });
        return bereich;
    }

    function oeffneWelt(w) {
        if (document.querySelector('.kk-weltseite')) return;
        const fenster = el('dialog', 'kk-weltseite');
        fenster.setAttribute('aria-label', w.name);
        if (w.farbe) fenster.style.setProperty('--kk-welt', w.farbe);
        const hintergrund = el('div', 'kk-welt-hintergrund');
        const zu = el('button', 'kk-knopf kk-mehr kk-welt-zu', txt('schliessen'));
        zu.type = 'button';
        const kopf = el('div', 'kk-welt-kopf');
        const stand = el('p', 'kk-welt-stand', txt('ladeTitel'));
        const balken = el('div', 'kk-fortschritt');
        const fuellung = el('div');
        balken.hidden = true;
        balken.appendChild(fuellung);
        kopf.append(el('h2', 'kk-name', w.name), stand, balken);
        fenster.append(hintergrund, zu, kopf);

        function schliesse() {
            window.removeEventListener('hashchange', schliesse);
            document.removeEventListener('viewshow', schliesse);
            if (fenster.open) fenster.close();
            fenster.remove();
        }
        zu.addEventListener('click', schliesse);
        fenster.addEventListener('close', schliesse);
        window.addEventListener('hashchange', schliesse);
        document.addEventListener('viewshow', schliesse);
        document.body.appendChild(fenster);
        fenster.showModal();

        // Frisch laden, damit gesehene Titel stimmen
        const laden = w.id
            ? frage(Object.assign({ parentId: w.id, recursive: false }, WELT_FELDER))
            : frage(Object.assign({ ids: w.items.map(function (i) { return i.Id; }).join(',') }, WELT_FELDER));
        laden.then(function (items) {
            if (!fenster.isConnected) return;
            const bild = weltBild(items) || w.bild;
            if (bild) {
                hintergrund.style.backgroundImage = 'url("' + bildUrl(bild.id, bild.art, bild.tag,
                    fuellBreite(window.innerWidth, window.innerHeight * 0.75)) + '")';
            }
            const fertig = items.filter(gesehen).length;
            stand.textContent = items.length ? txt('stand', fertig, items.length) : txt('leer');
            if (!items.length) return;
            balken.hidden = false;
            fuellung.style.width = fertig / items.length * 100 + '%';

            const naechster = items.find(function (i) { return !gesehen(i); });
            const ziel = naechster || items[0];
            const huelle = el('div');
            huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer kk-knoepfe" data-contextmenu="false" data-multiselect="false">'
                + '<button type="button" class="kk-knopf kk-start itemAction"></button></div>';
            const start = huelle.querySelector('button');
            const angefangen = ziel.UserData && ziel.UserData.PlaybackPositionTicks;
            verknuepfe(start, { id: ziel.Id, server: ziel.ServerId, typ: ziel.Type, medium: ziel.MediaType, position: angefangen });
            start.dataset.action = ziel.Type === 'Movie' ? 'resume' : 'link';
            start.textContent = txt(!naechster ? 'vonVorn' : angefangen || fertig ? 'weiterMit' : 'starten', ziel.Name);
            // Erst Jellyfin den Klick verarbeiten lassen, dann den Weg zum Player freimachen
            start.addEventListener('click', function () { setTimeout(schliesse, 0); });
            kopf.appendChild(huelle.firstChild);

            const gitter = el('div');
            gitter.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer kk-karten kk-gitter" data-contextmenu="false" data-multiselect="false"></div>';
            items.forEach(function (i) {
                const karte = baueKarte(i, kartenBreite(''));
                if (gesehen(i)) {
                    karte.classList.add('kk-gesehen');
                    karte.setAttribute('aria-label', txt('gesehen', i.Name));
                }
                gitter.firstChild.appendChild(karte);
            });
            fenster.appendChild(gitter.firstChild);
        }).catch(function (fehler) {
            console.warn('[Foyer] Welt', fehler);
            stand.textContent = txt('titelFehler');
        });
    }

    // ---------- Banner auf der Startseite ----------
    function baueBanner(titel) {
        const banner = el('section', 'kk-banner');
        banner.setAttribute('aria-label', txt('banner'));

        const inhalt = el('div', 'kk-inhalt');
        const name = el('h2', 'kk-name');
        const infos = el('div', 'kk-infos');
        const fortschritt = el('div', 'kk-fortschritt');
        const fuellung = el('div');
        fortschritt.appendChild(fuellung);
        const text = el('p', 'kk-text');

        // Jellyfins eigener Container: dadurch startet der Player ganz normal
        const huelle = el('div');
        huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer kk-knoepfe" data-contextmenu="false" data-multiselect="false">'
            + '<button type="button" class="kk-knopf kk-start itemAction" data-action="resume"></button>'
            + '<button type="button" class="kk-knopf kk-mehr itemAction" data-action="link"></button></div>';
        huelle.querySelector('.kk-mehr').textContent = txt('mehrInfos');
        if (EINSTELLUNGEN.quiz) {
            const quizKnopf = el('button', 'kk-knopf kk-mehr', txt('quiz'));
            quizKnopf.type = 'button';
            quizKnopf.addEventListener('click', function (e) {
                e.stopPropagation();
                starteQuiz();
            });
            huelle.firstChild.appendChild(quizKnopf);
        }
        if (EINSTELLUNGEN.ueberraschung) huelle.firstChild.appendChild(baueUeberraschung());
        const knoepfe = huelle.firstChild;
        const start = knoepfe.querySelector('.kk-start');
        const mehr = knoepfe.querySelector('.kk-mehr');

        const punkte = el('div', 'kk-punkte');
        const buehne = baueBuehne(titel, banner, function (t, nr) {
            setzeName(name, t);
            infos.textContent = '';
            const rest = t.minuten ? Math.max(1, Math.round(t.minuten * (1 - t.prozent / 100))) : 0;
            const angaben = t.folge
                ? [t.folge, rest && txt(t.position ? 'noch' : 'minuten', rest)]
                : [t.jahr, t.freigabe, t.typ === 'Movie' && rest ? txt(t.position ? 'noch' : 'minuten', rest) : '',
                    t.genres.join(', ')];
            fortschritt.hidden = !t.position;
            fuellung.style.width = t.prozent + '%';
            angaben
                .filter(Boolean)
                .forEach(function (i) { infos.appendChild(el('span', '', String(i))); });
            text.textContent = t.text || '';

            [start, mehr].forEach(function (k) {
                verknuepfe(k, t);
            });
            // Serien oeffnen die Serienseite, dort waehlt man die Folge
            const film = t.typ !== 'Series';
            start.dataset.action = film ? 'resume' : 'link';
            start.textContent = txt(!film ? 'zurSerie' : t.position ? 'weiterschauen' : t.folge ? 'naechste' : 'abspielen');
            mehr.hidden = !film;

            Array.from(punkte.children).forEach(function (p, i) {
                p.setAttribute('aria-current', String(i === nr));
            });
            banner.classList.add('kk-bereit');
        });

        if (titel.length > 1) {
            titel.forEach(function (t, i) {
                const p = el('button', 'kk-punkt');
                p.type = 'button';
                p.setAttribute('aria-label', t.name);
                p.addEventListener('click', function () {
                    p.blur();
                    buehne.gehe(i);
                });
                punkte.appendChild(p);
            });
        }

        // Wischen auf Tablet und Handy
        let startX = null;
        let startY = 0;
        banner.addEventListener('touchstart', function (e) {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        }, { passive: true });
        banner.addEventListener('touchend', function (e) {
            if (startX === null) return;
            const dx = e.changedTouches[0].clientX - startX;
            const dy = e.changedTouches[0].clientY - startY;
            startX = null;
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) buehne.weiter(dx < 0 ? 1 : -1);
        }, { passive: true });

        inhalt.append(name, infos, fortschritt, text, knoepfe);
        banner.append(inhalt, punkte);
        banner.kkWeiter = buehne.stelle;
        buehne.gehe(0);
        return banner;
    }

    // Banner, Welten und Reihen bleiben im Arbeitsspeicher. Zurueck auf der Startseite
    // sind sie sofort da und werden nur neu geladen, wenn sich etwas geaendert haben kann.
    const HALTBAR = 10 * 60 * 1000;
    const merker = { benutzer: '', zeit: 0, alt: true, teile: {} };

    // Sofortstart: der letzte Stand jedes Profils liegt in diesem Browser (nur Titel und Bildkennungen)
    const STAND = 'foyer-stand-';

    function merkeStand(benutzer, name, daten) {
        try {
            const stand = JSON.parse(localStorage.getItem(STAND + benutzer)) || {};
            stand.zeit = Date.now();
            stand[name] = daten;
            localStorage.setItem(STAND + benutzer, JSON.stringify(stand));
        } catch (e) { /* Speicher voll oder gesperrt: dann ohne Sofortstart */ }
    }

    function ladeStand(benutzer) {
        const BAUEN = { banner: baueBanner, welten: baueWelten, reihen: baueReihen };
        try {
            const stand = JSON.parse(localStorage.getItem(STAND + benutzer));
            if (!stand || Date.now() - stand.zeit > 7 * 86400000) return;
            Object.keys(BAUEN).forEach(function (name) {
                if (stand[name] && stand[name].length) merker.teile[name] = BAUEN[name](stand[name]);
            });
        } catch (e) {
            console.warn('[Foyer] Gespeicherter Stand unbrauchbar', e);
            merker.teile = {};
        }
    }

    function startseite() {
        return document.querySelector('#indexPage:not(.hide) #homeTab');
    }

    function haengeEin(tab, name) {
        const teil = merker.teile[name];
        if (!teil) return;
        const vorher = tab.querySelector(':scope > .kk-' + name);
        if (vorher === teil) return;
        if (vorher) vorher.replaceWith(teil);
        else if (name === 'banner') tab.prepend(teil);
        else if (name === 'reihen') tab.appendChild(teil);
        else {
            const banner = tab.querySelector(':scope > .kk-banner');
            if (banner) banner.after(teil);
            else tab.prepend(teil);
        }
    }

    function setzeTeil(name, teil, benutzer) {
        if (merker.benutzer !== benutzer) return; // inzwischen anderes Profil
        merker.teile[name] = teil;
        const tab = startseite();
        if (!tab || !tab.dataset.kk) return;
        // Wer schon stoebert, dem tauschen wir nichts unter dem Finger weg. Neu ist es dann beim naechsten Besuch.
        const vorher = tab.querySelector(':scope > .kk-' + name);
        if (vorher && (window.scrollY > 150 || vorher.contains(document.activeElement))) return;
        haengeEin(tab, name);
    }

    // Nach dem Schauen, Abhaken oder Favorisieren stimmen Vorschlaege und Fortschritt nicht mehr
    document.addEventListener('play', function (e) {
        if (e.target instanceof HTMLVideoElement) merker.alt = true;
    }, true);
    document.addEventListener('click', function (e) {
        const knopf = e.target.closest && e.target.closest('[is="emby-playstatebutton"], [is="emby-ratingbutton"], .btnPlaystate, .btnUserRating');
        if (knopf) merker.alt = true;
    }, true);

    function pruefeStartseite() {
        const tab = startseite();
        const api = window.ApiClient;
        if (!tab || tab.dataset.kk || !api || !api.getCurrentUserId()) return;
        tab.dataset.kk = 'laedt';
        zeigeIntro();

        const benutzer = api.getCurrentUserId();
        if (merker.benutzer !== benutzer) {
            merker.benutzer = benutzer;
            merker.teile = {};
            merker.alt = true;
            ladeStand(benutzer);
        }
        ['banner', 'welten', 'reihen'].forEach(function (name) { haengeEin(tab, name); });
        if (!merker.alt && Date.now() - merker.zeit < HALTBAR) {
            if (merker.teile.banner) merker.teile.banner.kkWeiter();
            return;
        }
        merker.alt = false;
        merker.zeit = Date.now();

        ladeWelten().catch(function (fehler) {
            console.warn('[Foyer] Welten konnten nicht geladen werden', fehler);
        });
        ladeReihen().catch(function (fehler) {
            console.warn('[Foyer] Vorschlaege konnten nicht geladen werden', fehler);
        });
        ladeTitel().then(function (titel) {
            if (!titel.alle.length) return;
            merkeStand(benutzer, 'banner', titel.alle);
            const banner = baueBanner(titel.alle);
            // Erst tauschen, wenn das neue Bild geladen ist, sonst blitzt es
            banner.kkBereit = function () {
                banner.kkBereit = null;
                setzeTeil('banner', banner, benutzer);
            };
            // Fuer die Profilauswahl merken (nur Vorschlaege, nichts Angefangenes), nur in diesem Browser. Kein Schluessel, kein Passwort.
            try {
                if (EINSTELLUNGEN.loginHintergrund) {
                    localStorage.setItem(SPEICHER, JSON.stringify(titel.vorschlaege.map(function (t) {
                        return { id: t.id, name: t.name, bild: t.bild, logo: t.logo };
                    })));
                } else {
                    localStorage.removeItem(SPEICHER);
                }
            } catch (e) { /* Speicher gesperrt: dann eben ohne */ }
        }).catch(function (fehler) {
            merker.alt = true; // beim naechsten Besuch erneut versuchen
            console.warn('[Foyer] Banner konnte nicht geladen werden', fehler);
        });
    }

    // ---------- Profilauswahl ----------
    function pruefeLogin() {
        const seite = document.querySelector('#loginPage:not(.hide)');
        if (seite) introMerker('');
        if (!seite || seite.dataset.kk || !window.ApiClient || !EINSTELLUNGEN.loginHintergrund) return;
        seite.dataset.kk = 'fertig';
        let titel = [];
        try {
            titel = JSON.parse(localStorage.getItem(SPEICHER)) || [];
        } catch (e) { /* nichts gespeichert */ }
        if (!titel.length) return;

        const buehne = el('div', 'kk-login-buehne');
        const name = el('div', 'kk-name');
        const steuerung = baueBuehne(titel, buehne, function (t) {
            setzeName(name, t);
            seite.classList.add('kk-login-film');
        }, true);
        seite.prepend(buehne);
        const formular = seite.querySelector('.visualLoginForm');
        if (formular) formular.prepend(name);
        steuerung.gehe(0);
    }

    // ---------- Start: Jellyfin wechselt Seiten ohne Neuladen ----------
    let geplant = false;
    function pruefe() {
        if (geplant) return;
        geplant = true;
        setTimeout(function () {
            geplant = false;
            setzeMerkmale();
            pruefeStartseite();
            pruefeLogin();
            if (window.ApiClient && window.ApiClient.getCurrentUserId() && document.querySelector('.card[data-id], .kk-karte')) {
                ladeAbzeichen();
                markiere(false);
            }
        }, 150);
    }

    setzeMerkmale();
    setzeJahreszeit();
    setInterval(setzeJahreszeit, 3600000);
    // Jellyfin baut "Kuerzlich hinzugefuegt" auf und fragt die Titel erst danach ab.
    // Genau dazwischen entfernen wir die Reihen, dann entfaellt auch die Abfrage.
    function entferneNeuReihen() {
        document.querySelectorAll('.homeSectionsContainer:not([data-kk-geprueft])').forEach(function (bereich) {
            if (!bereich.children.length) return;
            bereich.dataset.kkGeprueft = '';
            Array.from(bereich.children).forEach(function (block) {
                // Nur diese Reihen starten verschachtelt und versteckt (Live-TV und Medien-Knoepfe nicht)
                if (!block.querySelector(':scope > .verticalSection.hide')) return;
                block.querySelectorAll('.itemsContainer').forEach(function (c) { c.fetchData = null; });
                block.textContent = '';
            });
        });
    }

    new MutationObserver(function () {
        if (!EINSTELLUNGEN.kuerzlichHinzugefuegt) entferneNeuReihen();
        pruefe();
    }).observe(document.documentElement, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['class']
    });
    pruefe();
})();
