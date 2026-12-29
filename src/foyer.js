/* ==========================================================
   Foyer - Startseite, Profilauswahl, Quiz und mehr fuer Jellyfin
   Einstellungen: Dashboard > Plugins > Foyer
   Die Werte unten gelten nur, wenn das Plugin keine liefert.
   ========================================================== */
(function () {
    'use strict';

    // Nie doppelt starten, falls noch eine aeltere Einbindung existiert
    if (window.FoyerLaeuft) return;
    window.FoyerLaeuft = true;

    // ---------- Einstellungen ----------
    const EINSTELLUNGEN = {
        anzahl: 6,              // wie viele Titel sich abwechseln
        weiterschauen: 2,       // so viele angefangene Titel kommen zuerst, 0 = aus

        // Welten: Kacheln mit eigener Seite. "suche" findet Titel, in denen der Text vorkommt.
        welten: [
            // { name: 'Star Wars', suche: ['Star Wars', 'Mandalorian'], farbe: '#ffe81f' }
        ],
        album: true,            // Sammelalbum mit Stickern (nur mit Plugin)
        sammlungen: true,       // Jellyfin-Sammlungen automatisch als Welt zeigen

        sekunden: 9,            // Sekunden pro Titel
        trailer: true,          // Trailer im Banner, nur Dateien vom eigenen Server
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

        // 'auto' = nach Datum. Fest: 'normal', 'winter', 'fruehling', 'sommer', 'halloween'
        jahreszeit: 'auto',
        schnee: true,           // Schnee im Winter-Design
        kopfLinks: false,       // Bibliotheks-Links oben in der Kopfleiste zeigen

        name: '',               // leer = Name des Jellyfin-Servers
        sprache: 'auto'         // 'auto' = Sprache von Jellyfin, sonst 'de', 'en', 'fr' oder 'es'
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
        [107, 'normal'],     // 7. Januar
        [320, 'fruehling'],  // 20. Maerz
        [601, 'sommer'],     // 1. Juni
        [901, 'normal'],     // 1. September
        [1017, 'halloween'], // 17. Oktober
        [1102, 'normal'],    // 2. November
        [1201, 'winter']     // 1. Dezember
    ];

    function setzeJahreszeit() {
        let design = EINSTELLUNGEN.jahreszeit;
        if (design === 'kupfer') design = 'normal'; // Bezeichnung bis Version 1.3
        if (design === 'auto') {
            const jetzt = new Date();
            const tag = (jetzt.getMonth() + 1) * 100 + jetzt.getDate();
            KALENDER.forEach(function (k) { if (tag >= k[0]) design = k[1]; });
        }
        document.documentElement.setAttribute('data-fy-zeit', design);
    }

    // ---------- Texte: Deutsch, Englisch, Franzoesisch, Spanisch ----------
    const SPRACHEN = ['de', 'en', 'fr', 'es'];
    const TEXTE = {
        tonAn: ['Ton an', 'Sound on', 'Activer le son', 'Activar sonido'],
        tonAus: ['Ton aus', 'Sound off', 'Couper le son', 'Silenciar'],
        album: ['Sammelalbum', 'Sticker album', 'Album de vignettes', 'Álbum de cromos'],
        neueSticker: ['{0} neu', '{0} new', '{0} en plus', '{0} nuevos'],
        bunt: ['Bunte Mischung', 'Mixed bag', 'Un peu de tout', 'Surtido'],
        uebersicht: ['Alle Seiten', 'All pages', 'Toutes les pages', 'Todas las páginas'],
        albumStand: ['{0} von {1} Stickern', '{0} of {1} stickers', '{0} vignettes sur {1}', '{0} de {1} cromos'],
        vollSeiten: ['{0} von {1} Seiten voll', '{0} of {1} pages complete', '{0} pages complètes sur {1}', '{0} de {1} páginas completas'],
        oeffnePaeckchen: ['Päckchen öffnen ({0} neue Sticker)', 'Open pack ({0} new stickers)', 'Ouvrir une pochette ({0} nouvelles vignettes)', 'Abrir sobre ({0} cromos nuevos)'],
        seiteVoll: ['Seite voll!', 'Page complete!', 'Page complète !', '¡Página completa!'],
        fehlt: ['{0} fehlt noch', '{0} is still missing', '{0} manque encore', 'Falta {0}'],
        seite: ['Seite {0} von {1}', 'Page {0} of {1}', 'Page {0} sur {1}', 'Página {0} de {1}'],
        aufreissen: ['Tippe auf das Päckchen, um es aufzureißen', 'Tap the pack to tear it open', 'Touche la pochette pour l’ouvrir', 'Toca el sobre para abrirlo'],
        stickerZahl: ['{0} Sticker', '{0} stickers', '{0} vignettes', '{0} cromos'],
        einkleben: ['Einkleben', 'Stick them in', 'Coller', 'Pegar'],
        nochmalVersuchen: ['Noch einmal versuchen', 'Try again', 'Réessayer', 'Intentar de nuevo'],
        silber: ['Silber', 'Silver', 'Argent', 'Plata'],
        gold: ['Gold', 'Gold', 'Or', 'Oro'],
        holo: ['Holo', 'Holo', 'Holo', 'Holo'],
        legende: ['Legendär', 'Legendary', 'Légendaire', 'Legendario'],
        normal: ['Normal', 'Common', 'Commune', 'Normal'],
        alleUmdrehen: ['Alle umdrehen', 'Flip all', 'Tout retourner', 'Girar todos'],
        umdrehen: ['Tippe auf eine Karte, um sie umzudrehen', 'Tap a card to flip it', 'Touche une carte pour la retourner', 'Toca una carta para girarla'],
        verdeckt: ['Verdeckter Sticker {0}', 'Hidden sticker {0}', 'Vignette cachée {0}', 'Cromo oculto {0}'],
        zumFilm: ['Zum Film', 'Go to movie', 'Voir le film', 'Ir a la película'],
        seltenFrage: ['Wie bekomme ich seltene Sticker?', 'How do I get rare stickers?', 'Comment obtenir des vignettes rares ?', '¿Cómo consigo cromos raros?'],
        seltenSilber: ['Silber: Titel mit einer Bewertung ab 8,0', 'Silver: titles rated 8.0 or higher', 'Argent : titres notés 8,0 ou plus', 'Plata: títulos con nota de 8,0 o más'],
        seltenGold: ['Gold: deine Favoriten und Filme, die du mindestens dreimal gesehen hast. Klappt auch nachträglich.', 'Gold: your favorites and movies you watched at least three times. Works later, too.', 'Or : tes favoris et les films vus au moins trois fois. Fonctionne aussi après coup.', 'Oro: tus favoritos y las películas que has visto al menos tres veces. También funciona más tarde.'],
        seltenHolo: ['Holo: Glück, etwa jeder 12. Sticker', 'Holo: luck, about 1 in 12 stickers', 'Holo : la chance, environ 1 vignette sur 12', 'Holo: suerte, más o menos 1 de cada 12 cromos'],
        seltenLegende: ['Legendär: großes Glück, etwa jeder 50. Sticker', 'Legendary: great luck, about 1 in 50 stickers', 'Légendaire : beaucoup de chance, environ 1 vignette sur 50', 'Legendario: mucha suerte, más o menos 1 de cada 50 cromos'],
        ueberrasch: ['Überrasch mich', 'Surprise me', 'Surprends-moi', 'Sorpréndeme'],
        suche: ['Suche Film …', 'Finding a movie …', 'Recherche d’un film…', 'Buscando una película…'],
        keinFilm: ['Kein Film gefunden', 'No movie found', 'Aucun film trouvé', 'No se encontró ninguna película'],
        quiz: ['Film-Quiz', 'Movie quiz', 'Quiz cinéma', 'Quiz de cine'],
        ladeFilme: ['Lade Filme …', 'Loading movies …', 'Chargement des films…', 'Cargando películas…'],
        beenden: ['Beenden', 'Quit', 'Quitter', 'Salir'],
        unscharf: ['Unscharfes Filmbild', 'Blurred movie picture', 'Image de film floue', 'Imagen borrosa de una película'],
        frage: ['Frage {0} von {1}', 'Question {0} of {1}', 'Question {0} sur {1}', 'Pregunta {0} de {1}'],
        punkte: ['{0} Punkte', '{0} points', '{0} points', '{0} puntos'],
        welcher: ['Welcher Film ist das?', 'Which movie is this?', 'Quel est ce film ?', '¿Qué película es?'],
        richtig: ['Richtig! +{0} Punkte', 'Correct! +{0} points', 'Bravo ! +{0} points', '¡Correcto! +{0} puntos'],
        falsch: ['Leider falsch. Das war „{0}“.', 'Not quite. It was “{0}”.', 'Raté. C’était « {0} ».', 'No es correcto. Era «{0}».'],
        zeitUm: ['Zeit abgelaufen. Das war „{0}“.', 'Time is up. It was “{0}”.', 'Temps écoulé. C’était « {0} ».', 'Se acabó el tiempo. Era «{0}».'],
        weiter: ['Weiter', 'Next', 'Suivant', 'Siguiente'],
        ergebnis: ['Zum Ergebnis', 'See result', 'Voir le résultat', 'Ver resultado'],
        bestenliste: ['Bestenliste', 'Leaderboard', 'Classement', 'Clasificación'],
        geschafft: ['Geschafft!', 'Done!', 'Terminé !', '¡Listo!'],
        bilanz: ['{0} von {1} richtig.', '{0} of {1} correct.', '{0} bonnes réponses sur {1}.', '{0} de {1} correctas.'],
        neuerRekord: ['Neuer Rekord!', 'New record!', 'Nouveau record !', '¡Nuevo récord!'],
        rekord: ['Dein Rekord: {0} Punkte', 'Your record: {0} points', 'Ton record : {0} points', 'Tu récord: {0} puntos'],
        nochmalSpielen: ['Nochmal spielen', 'Play again', 'Rejouer', 'Jugar otra vez'],
        zurueck: ['Zurück zu {0}', 'Back to {0}', 'Retour à {0}', 'Volver a {0}'],
        zuWenig: ['Für das Quiz braucht es mindestens 4 Filme mit Hintergrundbild.', 'The quiz needs at least 4 movies with a backdrop image.', 'Le quiz nécessite au moins 4 films avec une image de fond.', 'El quiz necesita al menos 4 películas con imagen de fondo.'],
        quizFehler: ['Das Quiz konnte nicht geladen werden.', 'The quiz could not be loaded.', 'Impossible de charger le quiz.', 'No se pudo cargar el quiz.'],
        links: ['Zurück', 'Back', 'Précédent', 'Atrás'],
        rechts: ['Weiter', 'Forward', 'Suivant', 'Adelante'],
        weil: ['Weil du „{0}“ gesehen hast', 'Because you watched “{0}”', 'Parce que tu as regardé « {0} »', 'Porque viste «{0}»'],
        ungesehen: ['Noch nicht gesehen', 'Not watched yet', 'Pas encore vus', 'Aún sin ver'],
        serien: ['Serien für dich', 'Shows for you', 'Séries pour toi', 'Series para ti'],
        heimvideos: ['Familienvideos wiederentdecken', 'Rediscover home videos', 'Redécouvrir les vidéos de famille', 'Redescubre los vídeos familiares'],
        top: ['Top bewertet', 'Top rated', 'Les mieux notés', 'Mejor valoradas'],
        musik: ['Musik für dich', 'Music for you', 'Musique pour toi', 'Música para ti'],
        kurz: ['Kurzer Abend? Filme bis 100 Minuten', 'Short on time? Movies under 100 minutes', 'Soirée courte ? Films de moins de 100 minutes', '¿Poco tiempo? Películas de menos de 100 minutos'],
        jahrzehnt: ['Filme aus den {0}ern', 'Movies from the {0}s', 'Films des années {0}', 'Películas de los años {0}'],
        nochmal: ['Nochmal ansehen', 'Watch again', 'À revoir', 'Ver de nuevo'],
        welten: ['Welten', 'Worlds', 'Univers', 'Mundos'],
        schliessen: ['Schließen', 'Close', 'Fermer', 'Cerrar'],
        ladeTitel: ['Lade Titel …', 'Loading titles …', 'Chargement des titres…', 'Cargando títulos…'],
        stand: ['{0} von {1} gesehen', '{0} of {1} watched', '{0} vus sur {1}', '{0} de {1} vistos'],
        leer: ['Hier ist noch nichts.', 'Nothing here yet.', 'Rien ici pour le moment.', 'Aquí todavía no hay nada.'],
        vonVorn: ['Von vorn: {0}', 'From the start: {0}', 'Depuis le début : {0}', 'Desde el principio: {0}'],
        weiterMit: ['Weiter mit: {0}', 'Continue with: {0}', 'Continuer avec : {0}', 'Continuar con: {0}'],
        starten: ['Starten: {0}', 'Start: {0}', 'Commencer : {0}', 'Empezar: {0}'],
        gesehen: ['{0}, gesehen', '{0}, watched', '{0}, vu', '{0}, visto'],
        titelFehler: ['Die Titel konnten nicht geladen werden.', 'The titles could not be loaded.', 'Impossible de charger les titres.', 'No se pudieron cargar los títulos.'],
        banner: ['Vorgeschlagene Filme und Serien', 'Suggested movies and shows', 'Films et séries suggérés', 'Películas y series sugeridas'],
        mehrInfos: ['Mehr Infos', 'More info', 'Plus d’infos', 'Más información'],
        noch: ['noch {0} Min.', '{0} min left', '{0} min restantes', 'quedan {0} min'],
        minuten: ['{0} Min.', '{0} min', '{0} min', '{0} min'],
        zurSerie: ['Zur Serie', 'Go to show', 'Voir la série', 'Ir a la serie'],
        weiterschauen: ['Weiterschauen', 'Resume', 'Reprendre', 'Seguir viendo'],
        naechste: ['Nächste Folge', 'Next episode', 'Épisode suivant', 'Siguiente episodio'],
        abspielen: ['Abspielen', 'Play', 'Lecture', 'Reproducir'],
        folge: ['S{0}:F{1}', 'S{0}:E{1}', 'S{0}:E{1}', 'T{0}:E{1}'],
        zitat: ['„{0}“', '“{0}”', '« {0} »', '«{0}»'],
        wer: ['Profil wählen', 'Who’s watching?', 'Qui regarde ?', '¿Quién está viendo?'],
        neu: ['NEU', 'NEW', 'NOUVEAU', 'NUEVO'],
        neueFolge: ['NEUE FOLGE', 'NEW EPISODE', 'NOUVEL ÉPISODE', 'NUEVO EPISODIO'],
        willkommen: ['Willkommen bei ', 'Welcome to ', 'Bienvenue chez ', 'Te damos la bienvenida a ']
    };

    function sprache() {
        const wunsch = EINSTELLUNGEN.sprache === 'auto'
            ? (document.documentElement.lang || navigator.language || '').toLowerCase().slice(0, 2)
            : EINSTELLUNGEN.sprache;
        return SPRACHEN.includes(wunsch) ? wunsch : 'en';
    }

    // txt('frage', 1, 10) -> "Frage 1 von 10"
    function txt(name) {
        const werte = Array.prototype.slice.call(arguments, 1);
        return TEXTE[name][SPRACHEN.indexOf(sprache())].replace(/\{(\d)\}/g, function (_, i) { return werte[i]; });
    }

    function kinoName() {
        const api = window.ApiClient;
        return EINSTELLUNGEN.name || (api && api.serverName && api.serverName()) || 'Jellyfin';
    }

    // Name und Schalter, auf die das CSS reagiert
    function setzeMerkmale() {
        const seite = document.documentElement;
        const werte = {
            'data-fy-links': EINSTELLUNGEN.kopfLinks ? 'an' : 'aus',
            'data-fy-kind': profil.kind ? 'an' : 'aus',
            'data-fy-schnee': EINSTELLUNGEN.schnee ? 'an' : 'aus'
        };
        Object.keys(werte).forEach(function (k) {
            if (seite.getAttribute(k) !== werte[k]) seite.setAttribute(k, werte[k]);
        });
        // Texte, die das CSS anzeigt
        const cssTexte = {
            '--fy-marke': kinoName(), '--fy-wer': txt('wer'), '--fy-neu': txt('neu'),
            '--fy-neue-folge': txt('neueFolge'), '--fy-willkommen': txt('willkommen')
        };
        Object.keys(cssTexte).forEach(function (k) {
            const wert = '"' + cssTexte[k].replace(/["\\\n]/g, '') + '"';
            if (seite.style.getPropertyValue(k) !== wert) seite.style.setProperty(k, wert);
        });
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
        if (profil.kind) return stufe((form === 'quer' ? Math.min(384, Math.max(224, b * 0.3)) : Math.min(256, Math.max(160, b * 0.2)))
            * Math.min(window.devicePixelRatio || 1, 2));
        const css = form === 'quer' ? Math.min(304, Math.max(192, b * 0.22)) : Math.min(184, Math.max(120, b * 0.13));
        return stufe(css * Math.min(window.devicePixelRatio || 1, 2));
    }

    function sichtbar(e) {
        return e.isConnected && e.getClientRects().length > 0;
    }

    // ---------- Kinderprofil ----------
    // Foyer zeigt dort nur Titel mit passender Freigabe. Eine Sperre ist das nicht:
    // dafuer gibt es Jellyfins Jugendschutz, den der Server selbst durchsetzt.
    const PROFIL = 'foyer-profil-';
    let profil = { kind: false, alter: 0, kinderImHaus: false };

    function holeProfil(benutzer) {
        if (!VOM_PLUGIN) return Promise.resolve(false);
        const api = window.ApiClient;
        return api.getJSON(api.getUrl('Foyer/Profil')).then(function (neu) {
            if (api.getCurrentUserId() !== benutzer) return false;
            const anders = neu.kind !== profil.kind || (neu.kind && neu.alter !== profil.alter);
            profil = neu;
            try {
                localStorage.setItem(PROFIL + benutzer, JSON.stringify(neu));
            } catch (e) { /* Speicher gesperrt */ }
            return anders;
        }).catch(function (fehler) {
            console.warn('[Foyer] Profil konnte nicht geladen werden', fehler);
            return false;
        });
    }

    function gemerktesProfil(benutzer) {
        let alt = null;
        try {
            alt = JSON.parse(localStorage.getItem(PROFIL + benutzer));
        } catch (e) { /* nichts gemerkt */ }
        profil = alt || { kind: false, alter: 0, kinderImHaus: false };
        return Boolean(alt) || !VOM_PLUGIN;
    }

    function frageServer(werte) {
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

    // Titel bis zu einer Altersgrenze. Jellyfins Filter laesst Titel ohne Freigabe durch,
    // deshalb fragen wir nach, welche das sind, und lassen sie weg. Nur sie bestehen ein Mindestalter von 999.
    function frageBisAlter(werte, alter) {
        const eine = werte.limit === 1;
        return frageServer(Object.assign({}, werte, { maxOfficialRating: String(alter) }, eine ? { limit: 15 } : {})).then(function (items) {
            const zuPruefen = items.filter(function (i) { return i.Type !== 'Video' && i.Type !== 'MusicAlbum'; });
            // Wenige Titel einzeln nachfragen, bei vielen gleich alle ohne Freigabe holen
            const fragen = !zuPruefen.length ? [] : zuPruefen.length <= 60
                ? [{ ids: zuPruefen.map(function (i) { return i.Id; }).join(',') }]
                : [{ includeItemTypes: werte.includeItemTypes }];
            return Promise.all(fragen.map(function (f) {
                return frageServer(Object.assign(f, { minOfficialRating: '999', enableImages: false, enableUserData: false }));
            })).then(function (antworten) {
                const ohne = new Set(antworten.flat().map(function (i) { return i.Id; }));
                const rest = items.filter(function (i) { return !ohne.has(i.Id); });
                return eine ? rest.slice(0, 1) : rest;
            });
        });
    }

    function frage(werte) {
        return profil.kind ? frageBisAlter(werte, profil.alter) : frageServer(werte);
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
            trailer: !folge && t.LocalTrailerCount > 0,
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
                sortOrder: 'Descending', limit: anzahl * 3, fields: 'Overview,Genres,LocalTrailerCount'
            })),
            sicher(api.getJSON(api.getUrl('Shows/NextUp', {
                userId: api.getCurrentUserId(), limit: anzahl * 2, fields: 'Overview,Genres,LocalTrailerCount', enableResumable: false
            })).then(function (antwort) {
                const folgen = antwort.Items || [];
                if (!profil.kind || !folgen.length) return folgen;
                return frage({ ids: folgen.map(function (f) { return f.Id; }).join(',') }).then(function (erlaubt) {
                    const ids = new Set(erlaubt.map(function (f) { return f.Id; }));
                    return folgen.filter(function (f) { return ids.has(f.Id); });
                });
            }))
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
            fields: 'Overview,Genres,LocalTrailerCount',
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
        const ebenen = [el('div', 'fy-bild'), el('div', 'fy-bild')];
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
                ebenen[aktiv].classList.add('fy-an');
                ebenen[1 - aktiv].classList.remove('fy-an');
                index = neu;
                zeige(t, neu);
                if (wurzel.fyBereit) wurzel.fyBereit();
                stelle();
            };
            // Kaputtes Bild: Titel merken und beim naechsten Takt weitergehen
            vorab.onerror = function () {
                if (meiner !== auftrag) return;
                index = neu;
                if (wurzel.fyBereit) wurzel.fyBereit();
                stelle();
            };
            vorab.src = url;
        }

        function stelle() {
            clearTimeout(uhr);
            if (titel.length < 2 || RUHIG.matches) return;
            uhr = setTimeout(function () {
                if (!wurzel.isConnected) return;
                const pause = document.hidden || !sichtbar(wurzel) || wurzel.classList.contains('fy-trailer-an')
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
        const rahmen = el('span', 'fy-zufall');
        const knopf = el('button', 'fy-knopf fy-mehr', TEXT);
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
        const buehne = el('div', 'fy-intro');
        buehne.setAttribute('aria-hidden', 'true');
        buehne.append(el('div', 'fy-intro-logo'), el('div', 'fy-intro-text', kinoName()));
        document.body.appendChild(buehne);
        const stoppe = introKlang();
        let fertig = false;
        function ende() {
            if (fertig) return;
            fertig = true;
            buehne.classList.add('fy-intro-ende');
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
        if (document.querySelector('.fy-quiz')) return;
        const REKORD = 'foyer-quiz-' + window.ApiClient.getCurrentUserId();
        const fenster = el('dialog', 'fy-quiz');
        fenster.setAttribute('aria-label', txt('quiz'));
        const kopf = el('div', 'fy-quiz-kopf');
        const stand = el('span', '', txt('ladeFilme'));
        const punkteText = el('span', 'fy-quiz-punkte');
        const zu = el('button', 'fy-knopf fy-mehr', txt('beenden'));
        zu.type = 'button';
        kopf.append(stand, punkteText, zu);
        const rahmen = el('div', 'fy-quiz-rahmen');
        const bild = el('img', 'fy-quiz-bild');
        bild.alt = txt('unscharf');
        const balken = el('div', 'fy-quiz-balken');
        rahmen.append(bild, balken);
        const meldung = el('div', 'fy-quiz-meldung');
        meldung.setAttribute('aria-live', 'polite');
        const antworten = el('div', 'fy-quiz-antworten');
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
            const k = el('button', 'fy-knopf ' + klasse, text);
            k.type = 'button';
            k.addEventListener('click', function () { tat(k); });
            antworten.appendChild(k);
            return k;
        }

        function neuesSpiel() {
            fragen = mische(filme.slice()).slice(0, EINSTELLUNGEN.quizRunden);
            runde = punkte = richtige = 0;
            fenster.classList.remove('fy-quiz-ende');
            frageStellen();
        }

        function frageStellen() {
            if (runde >= fragen.length) return auswertung();
            const film = fragen[runde];
            stand.textContent = txt('frage', runde + 1, fragen.length);
            punkteText.textContent = txt('punkte', punkte);
            meldung.textContent = txt('welcher');
            antworten.textContent = '';
            fenster.classList.remove('fy-quiz-scharf', 'fy-quiz-laeuft');
            bild.removeAttribute('src');
            bild.onload = function () {
                let offen = true;
                const falsche = mische(filme.filter(function (f) { return f !== film; })).slice(0, 3);
                void bild.offsetWidth; // Startzustand der Unschaerfe festhalten
                fenster.style.setProperty('--fy-dauer', DAUER + 'ms');
                fenster.classList.add('fy-quiz-laeuft');
                const beginn = performance.now();

                function aufloesen(gewaehlt) {
                    if (!offen) return;
                    offen = false;
                    clearTimeout(uhr);
                    const anteil = Math.min(1, (performance.now() - beginn) / DAUER);
                    const richtig = gewaehlt && gewaehlt.textContent === film.Name;
                    fenster.classList.remove('fy-quiz-laeuft');
                    fenster.classList.add('fy-quiz-scharf');
                    Array.from(antworten.children).forEach(function (k) {
                        k.disabled = true;
                        if (k.textContent === film.Name) k.classList.add('fy-richtig');
                    });
                    if (richtig) {
                        const plus = Math.round((1000 - 900 * anteil) / 10) * 10;
                        punkte += plus;
                        richtige++;
                        meldung.textContent = txt('richtig', plus);
                    } else {
                        if (gewaehlt) gewaehlt.classList.add('fy-falsch');
                        meldung.textContent = txt(gewaehlt ? 'falsch' : 'zeitUm', film.Name);
                    }
                    punkteText.textContent = txt('punkte', punkte);
                    runde++;
                    knopf(runde < fragen.length ? txt('weiter') : txt('ergebnis'), 'fy-start fy-quiz-weiter', frageStellen).focus();
                }

                mische(falsche.concat(film)).forEach(function (f) {
                    knopf(f.Name, 'fy-mehr', aufloesen);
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
                if (fragen !== spiel || !fenster.classList.contains('fy-quiz-ende')) return;
                const tafel = el('ol', 'fy-bestenliste');
                tafel.setAttribute('aria-label', txt('bestenliste'));
                liste.slice(0, 5).forEach(function (e) {
                    const zeile = el('li');
                    zeile.append(el('span', '', e.Name || e.name), el('span', '', txt('punkte', e.Punkte || e.punkte || 0)));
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
            fenster.classList.add('fy-quiz-ende');
            stand.textContent = txt('geschafft');
            punkteText.textContent = '';
            meldung.textContent = '';
            meldung.append(el('strong', '', txt('punkte', punkte)),
                el('span', '', txt('bilanz', richtige, fragen.length) + ' '
                    + (punkte > rekord ? txt('neuerRekord') : txt('rekord', rekord))));
            zeigeBestenliste();
            antworten.textContent = '';
            knopf(txt('nochmalSpielen'), 'fy-start', neuesSpiel).focus();
            knopf(txt('zurueck', kinoName()), 'fy-mehr', schliesse);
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
                fenster.classList.add('fy-quiz-ende');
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
        document.querySelectorAll('.card[data-id], .fy-karte').forEach(function (k) {
            const neu = abzeichen.neu.get(k.dataset.id) || '';
            const vierK = abzeichen.vierK.has(k.dataset.id);
            if ((k.dataset.fyNeu || '') !== neu) {
                if (neu) k.dataset.fyNeu = neu;
                else delete k.dataset.fyNeu;
            }
            if (('fy4k' in k.dataset) !== vierK) {
                if (vierK) k.dataset.fy4k = '';
                else delete k.dataset.fy4k;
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
        const karte = el('button', 'fy-karte itemAction');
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
            e.target.fyFuelle();
        });
    }, { rootMargin: '700px 0px' }) : null;

    function baueReihe(genre, items, form) {
        const reihe = el('section', 'fy-reihe');
        const kopf = el('div', 'fy-reihenkopf');
        kopf.appendChild(el('h2', 'sectionTitle', genre));

        const huelle = el('div');
        huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer fy-karten' + (form ? ' fy-' + form : '') + '" data-contextmenu="false" data-multiselect="false"></div>';
        const karten = huelle.firstChild;
        karten.classList.add('fy-leer');
        reihe.fyFuelle = function () {
            items.forEach(function (i) {
                karten.appendChild(baueKarte(i, kartenBreite(form)));
            });
            karten.classList.remove('fy-leer');
        };
        if (inSicht) inSicht.observe(reihe);
        else reihe.fyFuelle();

        const pfeile = el('div', 'fy-pfeile');
        [['‹', txt('links'), -1], ['›', txt('rechts'), 1]].forEach(function (p) {
            const knopf = el('button', 'fy-pfeil', p[0]);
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

    // Der Server rechnet und merkt sich das Ergebnis fuer alle Geraete dieses Profils
    function ladeReihen(neu) {
        if (!VOM_PLUGIN) return ladeReihenSelbst();
        const api = window.ApiClient;
        const benutzer = api.getCurrentUserId();
        return api.getJSON(api.getUrl('Foyer/Vorschlaege', { neu: Boolean(neu) })).then(function (antwort) {
            const reihen = antwort.reihen.map(function (r) {
                const z = Number(r.wert);
                const titel = r.art === 'genre' ? r.wert
                    : r.art === 'jahrzehnt' ? txt('jahrzehnt', z >= 1930 && z < 2000 ? z % 100 : z)
                        : txt(r.art, r.wert);
                return { titel: titel, form: r.form, items: r.items };
            });
            if (!reihen.length) return;
            merkeStand(benutzer, 'reihen', reihen);
            setzeTeil('reihen', baueReihen(reihen), benutzer);
        }, function (fehler) {
            console.info('[Foyer] Vorschlaege werden im Browser berechnet', fehler && fehler.status);
            return ladeReihenSelbst();
        });
    }

    function ladeReihenSelbst() {
        const benutzer = window.ApiClient.getCurrentUserId();
        const an = profil.kind
            ? Object.assign({}, EINSTELLUNGEN.vorschlaege, { weilGesehen: false, topBewertet: false, kurz: false, jahrzehnt: false })
            : EINSTELLUNGEN.vorschlaege;
        const nichts = Promise.resolve([]);
        return Promise.all([
            // Eine Abfrage fuer alle Film-, Serien- und Genre-Reihen
            sicher(frage({
                includeItemTypes: EINSTELLUNGEN.typen, imageTypes: 'Primary', fields: 'Genres',
                sortBy: 'Random', limit: profil.kind ? 300 : 1500, enableUserData: true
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
        const alle = el('div', 'fy-reihen');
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
                // Sammlung "Star Wars Filmreihe" nicht zusaetzlich zur Welt "Star Wars" zeigen
                const doppelt = welten.some(function (w) { return s.name.toLowerCase().includes(w.name.toLowerCase()); });
                if (!doppelt) welten.push(s);
            });
            if (!welten.length && !(VOM_PLUGIN && EINSTELLUNGEN.album)) return;
            merkeStand(benutzer, 'welten', welten);
            setzeTeil('welten', baueWelten(welten), benutzer);
            zeigeNeueSticker();
        });
    }

    function baueWelten(welten) {
        const bereich = el('section', 'fy-welten');
        bereich.setAttribute('aria-label', txt('welten'));
        if (VOM_PLUGIN && EINSTELLUNGEN.album) {
            const kachel = el('button', 'fy-welt fy-albumkachel');
            kachel.type = 'button';
            const marke = el('b', 'fy-marke');
            marke.hidden = true;
            kachel.append(el('i', 'fy-minisammlung'), el('span', '', txt('album')), marke);
            kachel.addEventListener('click', oeffneAlbum);
            bereich.appendChild(kachel);
        }
        welten.forEach(function (w) {
            const kachel = el('button', 'fy-welt');
            kachel.type = 'button';
            if (w.farbe) kachel.style.setProperty('--fy-welt', w.farbe);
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
        if (document.querySelector('.fy-weltseite')) return;
        const fenster = el('dialog', 'fy-weltseite');
        fenster.setAttribute('aria-label', w.name);
        if (w.farbe) fenster.style.setProperty('--fy-welt', w.farbe);
        const hintergrund = el('div', 'fy-welt-hintergrund');
        const zu = el('button', 'fy-knopf fy-mehr fy-welt-zu', txt('schliessen'));
        zu.type = 'button';
        const kopf = el('div', 'fy-welt-kopf');
        const stand = el('p', 'fy-welt-stand', txt('ladeTitel'));
        const balken = el('div', 'fy-fortschritt');
        const fuellung = el('div');
        balken.hidden = true;
        balken.appendChild(fuellung);
        kopf.append(el('h2', 'fy-name', w.name), stand, balken);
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
            huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer fy-knoepfe" data-contextmenu="false" data-multiselect="false">'
                + '<button type="button" class="fy-knopf fy-start itemAction"></button></div>';
            const start = huelle.querySelector('button');
            const angefangen = ziel.UserData && ziel.UserData.PlaybackPositionTicks;
            verknuepfe(start, { id: ziel.Id, server: ziel.ServerId, typ: ziel.Type, medium: ziel.MediaType, position: angefangen });
            start.dataset.action = ziel.Type === 'Movie' ? 'resume' : 'link';
            start.textContent = txt(!naechster ? 'vonVorn' : angefangen || fertig ? 'weiterMit' : 'starten', ziel.Name);
            // Erst Jellyfin den Klick verarbeiten lassen, dann den Weg zum Player freimachen
            start.addEventListener('click', function () { setTimeout(schliesse, 0); });
            kopf.appendChild(huelle.firstChild);

            const gitter = el('div');
            gitter.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer fy-karten fy-gitter" data-contextmenu="false" data-multiselect="false"></div>';
            items.forEach(function (i) {
                const karte = baueKarte(i, kartenBreite(''));
                if (gesehen(i)) {
                    karte.classList.add('fy-gesehen');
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

    // ---------- Sammelalbum ----------
    // Jeder gesehene Film und jede komplett gesehene Serie bringt einen Sticker.
    // Was schon klebt, merkt sich der Server je Profil. Volle Seiten glitzern.
    const PLAETZE = 12;
    const JE_PAECKCHEN = 5;

    function ladeEingeklebt() {
        const api = window.ApiClient;
        return api.getJSON(api.getUrl('Foyer/Album')).then(function (a) { return a.eingeklebt; }); // null = noch nie geoeffnet
    }

    function klebeEin(ids) {
        const api = window.ApiClient;
        return api.ajax({
            type: 'POST', url: api.getUrl('Foyer/Album'), data: JSON.stringify(ids),
            contentType: 'application/json', dataType: 'json'
        }).then(function (a) { return new Set(a.eingeklebt); });
    }

    // Zahl der neuen Sticker auf der Kachel der Startseite
    function zeigeNeueSticker() {
        if (!VOM_PLUGIN || !EINSTELLUNGEN.album) return;
        const benutzer = window.ApiClient.getCurrentUserId();
        Promise.all([ladeEingeklebt(), frage({
            includeItemTypes: 'Movie,Series', imageTypes: 'Primary', isPlayed: true, limit: 5000, enableImages: false, enableUserData: false
        })]).then(function (daten) {
            const kachel = merker.teile.welten && merker.teile.welten.querySelector('.fy-albumkachel');
            if (!kachel || merker.benutzer !== benutzer) return;
            const kleben = new Set(daten[0] || []);
            const offen = daten[1].filter(function (i) { return !kleben.has(i.Id); }).length;
            // Beim allerersten Mal wartet genau ein Paeckchen
            const neu = daten[0] ? offen : Math.min(offen, JE_PAECKCHEN);
            const marke = kachel.querySelector('.fy-marke');
            marke.hidden = !neu;
            marke.textContent = txt('neueSticker', neu > 99 ? '99+' : neu);
        }).catch(function (fehler) {
            console.warn('[Foyer] Sammelalbum', fehler);
        });
    }

    // Welten und Sammlungen zuerst, der Rest nach Genre. Jeder Titel hat genau einen Platz.
    function baueSeiten(titel, sammlungen) {
        const offen = new Map(titel.map(function (t) { return [t.Id, t]; }));
        const gruppen = [];
        function gruppe(name, items, farbe) {
            const frei = items.filter(function (t) { return offen.has(t.Id); });
            if (frei.length < 2) return;
            frei.forEach(function (t) { offen.delete(t.Id); });
            gruppen.push({ name: name, farbe: farbe, items: frei });
        }
        EINSTELLUNGEN.welten.forEach(function (w) {
            const suchen = [].concat(w.suche).map(function (s) { return s.toLowerCase(); });
            gruppe(w.name, titel.filter(function (t) {
                return suchen.some(function (s) { return t.Name.toLowerCase().includes(s); });
            }), w.farbe);
        });
        sammlungen.forEach(function (s) {
            const ids = new Set(s.ids);
            gruppe(s.name, titel.filter(function (t) { return ids.has(t.Id); }));
        });
        const nachGenre = new Map();
        offen.forEach(function (t) {
            const g = (t.Genres && t.Genres[0]) || '';
            if (!nachGenre.has(g)) nachGenre.set(g, []);
            nachGenre.get(g).push(t);
        });
        const rest = [];
        Array.from(nachGenre).sort(function (a, b) { return b[1].length - a[1].length; }).forEach(function (g) {
            if (g[0] && g[1].length >= 4) gruppen.push({ name: g[0], items: g[1] });
            else rest.push.apply(rest, g[1]);
        });
        if (rest.length) gruppen.push({ name: txt('bunt'), items: rest });

        const seiten = [];
        let nummer = 0;
        gruppen.forEach(function (g) {
            const teile = Math.ceil(g.items.length / PLAETZE);
            for (let i = 0; i < teile; i++) {
                seiten.push({
                    name: g.name + (teile > 1 ? ' ' + (i + 1) : ''), farbe: g.farbe,
                    plaetze: g.items.slice(i * PLAETZE, (i + 1) * PLAETZE).map(function (t) {
                        nummer++;
                        return { nr: nummer, titel: t };
                    })
                });
            }
        });
        return seiten;
    }

    // Hintergrundbilder erst laden, wenn die Karte in Sicht kommt
    function wennSichtbar(e, tat) {
        e.fyFuelle = tat;
        if (inSicht) inSicht.observe(e);
        else tat();
    }

    // Glueck steht fest, sobald man Profil und Titel kennt: Neu laden bringt nichts,
    // und jedes Familienmitglied hat andere seltene Sticker.
    const SELTEN = ['normal', 'silber', 'gold', 'holo', 'legende'];

    function gluecksZahl(text) {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
        h ^= h >>> 15;
        h = Math.imul(h, 2246822507);
        h ^= h >>> 13;
        return (h >>> 0) % 10000;
    }

    function seltenheit(t) {
        const zahl = gluecksZahl(merker.benutzer + t.Id);
        const daten = t.UserData || {};
        if (zahl < 200) return 'legende';
        if (zahl < 1030) return 'holo';
        if (daten.IsFavorite || daten.PlayCount >= 3) return 'gold';
        if (t.CommunityRating >= 8) return 'silber';
        return 'normal';
    }

    // Motiv der Seite nach Genre. Jellyfin liefert die Namen je nach Sprache.
    const MOTIVE = [
        ['weltall', /sci|science|zukunft|ficci|space|weltraum|star/i], ['horror', /horror|terror|grusel|mystery|thriller/i],
        ['fantasy', /fantas|magi|zauber|märchen|potter/i], ['action', /action|acci|krieg|war|guerr|ninja/i],
        ['romantik', /roman|liebe|love|amour|drama|drame/i], ['krimi', /krimi|crime|crimen|polici/i],
        ['musik', /musi|music|concert/i], ['natur', /doku|docu|natur/i],
        ['spass', /anim|kom[öo]d|comed|com[ée]d|famil|kids|kinder|enfant|infantil/i], ['berge', /abenteuer|advent|avent|western|history|histor/i]
    ];

    function motivVon(seite) {
        const direkt = MOTIVE.find(function (m) { return m[1].test(seite.name); });
        if (direkt) return direkt[0];
        const genres = seite.plaetze.map(function (p) { return (p.titel.Genres || [])[0] || ''; }).join(' ');
        const ueber = MOTIVE.find(function (m) { return m[1].test(genres); });
        return ueber ? ueber[0] : 'film';
    }

    // Filmbild im Hintergrund: bevorzugt von einem Titel, den man schon hat
    function seitenBild(seite, kleben, breite) {
        const mit = seite.plaetze.map(function (p) { return p.titel; }).filter(function (t) { return t.BackdropImageTags && t.BackdropImageTags.length; });
        const t = mit.find(function (x) { return kleben.has(x.Id); }) || mit[0];
        return t ? 'url("' + bildUrl(t.Id, 'Backdrop/0', t.BackdropImageTags[0], breite) + '")' : 'none';
    }

    function baueSticker(platz, voll) {
        const t = platz.titel;
        const art = seltenheit(t);
        const s = el('button', 'fy-sticker fy-art-' + art + (voll ? ' fy-glitzer' : ''));
        s.type = 'button';
        s.setAttribute('aria-label', t.Name + (art === 'normal' ? '' : ', ' + txt(art)));
        // Leicht schief, aber immer gleich schief
        s.style.setProperty('--fy-schief', ((platz.nr * 7) % 5 - 2) * 0.7 + 'deg');
        const bild = el('img');
        bild.alt = '';
        bild.loading = 'lazy';
        bild.src = bildUrl(t.Id, 'Primary', t.ImageTags.Primary, stufe(190 * Math.min(window.devicePixelRatio || 1, 2)));
        s.append(bild, el('i', 'fy-folie'), el('span', 'fy-stickername', t.Name), el('span', 'fy-stickernr', String(platz.nr)));
        if (art !== 'normal') s.appendChild(el('span', 'fy-stickerart', txt(art)));
        return s;
    }

    function oeffneAlbum() {
        if (document.querySelector('.fy-album')) return;
        const benutzer = window.ApiClient.getCurrentUserId();
        const fenster = el('dialog', 'fy-album');
        fenster.setAttribute('aria-label', txt('album'));
        const kopf = el('div', 'fy-albumkopf');
        const zurueck = el('button', 'fy-knopf fy-mehr', txt('uebersicht'));
        zurueck.type = 'button';
        zurueck.hidden = true;
        const zu = el('button', 'fy-knopf fy-mehr', txt('schliessen'));
        zu.type = 'button';
        kopf.append(zurueck, zu);
        const inhalt = el('div', 'fy-albuminhalt');
        inhalt.setAttribute('aria-live', 'polite');
        inhalt.appendChild(el('p', 'fy-albumtext', txt('ladeTitel')));
        const kulisse = el('div', 'fy-kulisse');
        kulisse.append(el('div', 'fy-kulissenbild'), el('div', 'fy-motiv'), el('div', 'fy-staub'));
        fenster.append(kulisse, kopf, inhalt);
        let lupe = null;

        function setzeKulisse(bild, motiv, farbe) {
            kulisse.firstChild.style.backgroundImage = bild;
            kulisse.children[1].className = 'fy-motiv fy-motiv-' + motiv;
            if (farbe) fenster.style.setProperty('--fy-seite', farbe);
            else fenster.style.removeProperty('--fy-seite');
        }

        // Sticker gross, kippt mit Maus oder Finger
        function zeigeGross(platz, voll, ausloeser) {
            if (lupe) return;
            const t = platz.titel;
            const art = seltenheit(t);
            lupe = el('div', 'fy-lupe');
            const s = baueSticker(platz, voll);
            s.classList.add('fy-gross');
            s.tabIndex = -1;
            s.querySelector('img').src = bildUrl(t.Id, 'Primary', t.ImageTags.Primary, 640);
            const text = el('div', 'fy-lupentext');
            text.append(el('h3', '', t.Name), el('p', '', [t.ProductionYear, txt(art)].filter(Boolean).join(' · ')));
            const huelle = el('div');
            huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer fy-knoepfe" data-contextmenu="false" data-multiselect="false"></div>';
            const film = el('button', 'fy-knopf fy-start itemAction', txt(t.Type === 'Series' ? 'zurSerie' : 'zumFilm'));
            film.type = 'button';
            film.dataset.action = 'link';
            verknuepfe(film, { id: t.Id, server: t.ServerId, typ: t.Type, medium: t.MediaType });
            const weg = knopf(txt('schliessen'), 'fy-mehr', schliesseLupe);
            huelle.firstChild.append(film, weg);
            text.appendChild(huelle.firstChild);
            lupe.append(s, text);
            lupe.fyAusloeser = ausloeser;
            lupe.addEventListener('click', function (e) { if (e.target === lupe) schliesseLupe(); });
            lupe.addEventListener('pointermove', function (e) {
                if (RUHIG.matches) return;
                const r = s.getBoundingClientRect();
                const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width));
                const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / r.height));
                s.style.setProperty('--fy-x', x.toFixed(3));
                s.style.setProperty('--fy-y', y.toFixed(3));
            });
            fenster.appendChild(lupe);
            weg.focus();
        }

        function schliesseLupe() {
            if (!lupe) return;
            const zurueckZu = lupe.fyAusloeser;
            lupe.remove();
            lupe = null;
            if (zurueckZu && zurueckZu.isConnected) zurueckZu.focus();
        }
        // Escape schliesst erst den grossen Sticker, dann das Album
        fenster.addEventListener('cancel', function (e) {
            if (!lupe) return;
            e.preventDefault();
            schliesseLupe();
        });

        let seiten = [];
        let kleben = new Set();
        let neu = [];
        let lebt = true;

        function schliesse() {
            if (!lebt) return;
            lebt = false;
            window.removeEventListener('hashchange', schliesse);
            document.removeEventListener('viewshow', schliesse);
            if (fenster.open) fenster.close();
            fenster.remove();
            if (merker.benutzer === benutzer) zeigeNeueSticker();
        }
        zu.addEventListener('click', schliesse);
        zurueck.addEventListener('click', uebersicht);
        fenster.addEventListener('close', schliesse);
        window.addEventListener('hashchange', schliesse);
        document.addEventListener('viewshow', schliesse);
        document.body.appendChild(fenster);
        fenster.showModal();

        function anzahl(seite) {
            return seite.plaetze.filter(function (p) { return kleben.has(p.titel.Id); }).length;
        }

        function leere(mitZurueck) {
            schliesseLupe();
            inhalt.textContent = '';
            zurueck.hidden = !mitZurueck;
            fenster.scrollTop = 0;
        }

        function knopf(text, klasse, tat) {
            const k = el('button', 'fy-knopf ' + klasse, text);
            k.type = 'button';
            k.addEventListener('click', tat);
            return k;
        }

        function balken(wert, von) {
            const b = el('div', 'fy-fortschritt');
            const f = el('div');
            f.style.width = (von ? wert / von * 100 : 0) + '%';
            b.appendChild(f);
            return b;
        }

        function uebersicht() {
            leere(false);
            const alle = seiten.reduce(function (s, x) { return s + x.plaetze.length; }, 0);
            const meine = seiten.reduce(function (s, x) { return s + anzahl(x); }, 0);
            const voll = seiten.filter(function (s) { return anzahl(s) === s.plaetze.length; }).length;
            const beste = seiten.slice().sort(function (a, b) { return anzahl(b) / b.plaetze.length - anzahl(a) / a.plaetze.length; })[0];
            setzeKulisse(seitenBild(beste, kleben, fuellBreite(window.innerWidth, window.innerHeight)), 'film');
            const titel = el('div', 'fy-albumtitel');
            titel.append(el('h2', 'fy-name', txt('album')),
                el('p', 'fy-albumtext', txt('albumStand', meine, alle) + ' · ' + txt('vollSeiten', voll, seiten.length)), balken(meine, alle));
            const zaehler = el('ul', 'fy-schaetze');
            SELTEN.slice(1).reverse().forEach(function (art) {
                const n = seiten.reduce(function (summe, s) {
                    return summe + s.plaetze.filter(function (p) { return kleben.has(p.titel.Id) && seltenheit(p.titel) === art; }).length;
                }, 0);
                const li = el('li', 'fy-schatz-' + art);
                li.append(el('b', '', String(n)), el('span', '', txt(art)));
                zaehler.appendChild(li);
            });
            titel.appendChild(zaehler);
            if (neu.length) titel.appendChild(knopf(txt('oeffnePaeckchen', neu.length), 'fy-start', paeckchen));
            const hilfe = el('details', 'fy-hilfe');
            hilfe.appendChild(el('summary', '', txt('seltenFrage')));
            ['seltenLegende', 'seltenHolo', 'seltenGold', 'seltenSilber'].forEach(function (k) { hilfe.appendChild(el('p', '', txt(k))); });
            titel.appendChild(hilfe);
            inhalt.appendChild(titel);
            const gitter = el('div', 'fy-seitenliste');
            seiten.forEach(function (s, nr) {
                const da = anzahl(s);
                const k = el('button', 'fy-seitenkarte' + (da === s.plaetze.length ? ' fy-voll' : ''));
                k.type = 'button';
                if (s.farbe) k.style.setProperty('--fy-seite', s.farbe);
                const grund = el('i', 'fy-kartengrund');
                k.appendChild(grund);
                wennSichtbar(k, function () { grund.style.backgroundImage = seitenBild(s, kleben, 500); });
                const faecher = el('div', 'fy-faecher');
                s.plaetze.filter(function (p) { return kleben.has(p.titel.Id); }).slice(-3).forEach(function (p) {
                    const b = el('img');
                    b.alt = '';
                    b.loading = 'lazy';
                    b.src = bildUrl(p.titel.Id, 'Primary', p.titel.ImageTags.Primary, 240);
                    faecher.appendChild(b);
                });
                k.append(faecher, el('strong', '', s.name), el('span', '', da + ' / ' + s.plaetze.length), balken(da, s.plaetze.length));
                k.addEventListener('click', function () { zeigeSeite(nr); });
                gitter.appendChild(k);
            });
            inhalt.appendChild(gitter);
        }

        function zeigeSeite(nr, frisch) {
            leere(true);
            const s = seiten[nr];
            const da = anzahl(s);
            const voll = da === s.plaetze.length;
            const motiv = motivVon(s);
            const bild = seitenBild(s, kleben, fuellBreite(window.innerWidth, window.innerHeight));
            setzeKulisse(bild, motiv, s.farbe);
            const blatt = el('section', 'fy-blatt' + (voll ? ' fy-voll' : ''));
            const druck = el('div', 'fy-druck');
            druck.style.backgroundImage = bild;
            blatt.append(druck, el('div', 'fy-motiv fy-motiv-' + motiv));
            const oben = el('div', 'fy-blattkopf');
            oben.append(el('h2', '', s.name), el('span', '', voll ? '★ ' + txt('seiteVoll') : da + ' / ' + s.plaetze.length));
            const huelle = el('div');
            huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer fy-plaetze" data-contextmenu="false" data-multiselect="false"></div>';
            const gitter = huelle.firstChild;
            s.plaetze.forEach(function (p) {
                const platz = el('div', 'fy-platz');
                const t = p.titel;
                if (kleben.has(t.Id)) {
                    const st = baueSticker(p, voll);
                    st.addEventListener('click', function () { zeigeGross(p, voll, st); });
                    if (frisch && frisch.has(t.Id)) st.classList.add('fy-frisch');
                    platz.appendChild(st);
                } else {
                    // Leerer Platz fuehrt zum Film: anschauen und sammeln
                    const leer = el('button', 'fy-leerplatz itemAction');
                    leer.type = 'button';
                    leer.dataset.action = 'link';
                    leer.setAttribute('aria-label', txt('fehlt', t.Name));
                    verknuepfe(leer, { id: t.Id, server: t.ServerId, typ: t.Type, medium: t.MediaType });
                    leer.append(el('strong', '', String(p.nr)), el('span', '', t.Name));
                    platz.appendChild(leer);
                }
                gitter.appendChild(platz);
            });
            blatt.append(oben, gitter);
            const unten = el('div', 'fy-blaettern');
            const links = knopf('‹ ' + txt('links'), 'fy-mehr', function () { zeigeSeite(nr - 1); });
            const rechts = knopf(txt('rechts') + ' ›', 'fy-mehr', function () { zeigeSeite(nr + 1); });
            links.disabled = nr === 0;
            rechts.disabled = nr === seiten.length - 1;
            unten.append(links, el('span', '', txt('seite', nr + 1, seiten.length)), rechts);
            inhalt.append(blatt, unten);
            if (neu.length) inhalt.appendChild(knopf(txt('oeffnePaeckchen', neu.length), 'fy-start fy-mittig', paeckchen));
            if (frisch && voll && !RUHIG.matches) konfetti(blatt);
        }

        function konfetti(ziel) {
            const farben = ['var(--akzent)', 'var(--akzent-hell)', '#fff', 'var(--fortschritt)'];
            for (let i = 0; i < 36; i++) {
                const k = el('i', 'fy-konfetti');
                k.style.left = Math.random() * 100 + '%';
                k.style.background = farben[i % farben.length];
                k.style.animationDelay = Math.random() * 0.6 + 's';
                k.style.setProperty('--fy-drall', Math.random() * 900 - 450 + 'deg');
                k.addEventListener('animationend', function () { k.remove(); });
                ziel.appendChild(k);
            }
        }

        function paeckchen() {
            leere(true);
            // Das Beste kommt zum Schluss
            const inhaltPack = neu.slice(0, JE_PAECKCHEN).sort(function (a, b) {
                return SELTEN.indexOf(seltenheit(a.titel)) - SELTEN.indexOf(seltenheit(b.titel));
            });
            setzeKulisse('none', 'film');
            const buehne = el('div', 'fy-packbuehne');
            const strahlen = el('div', 'fy-strahlen');
            const pack = el('button', 'fy-pack');
            pack.type = 'button';
            pack.setAttribute('aria-label', txt('aufreissen'));
            pack.append(el('span', 'fy-packlogo'), el('strong', '', kinoName()), el('span', '', txt('stickerZahl', inhaltPack.length)));
            const hinweis = el('p', 'fy-albumtext', txt('aufreissen'));
            buehne.append(strahlen, pack, hinweis);
            inhalt.appendChild(buehne);
            pack.focus();
            pack.addEventListener('click', function () {
                if (pack.classList.contains('fy-auf')) return;
                pack.classList.add('fy-auf');
                setTimeout(function () {
                    if (!lebt) return;
                    buehne.textContent = '';
                    buehne.appendChild(strahlen);
                    const faecher = el('div', 'fy-ausgepackt');
                    let offen = 0;
                    const karten = inhaltPack.map(function (p, i) {
                        const art = seltenheit(p.titel);
                        const karte = el('button', 'fy-karte3d fy-ahnung-' + art);
                        karte.type = 'button';
                        karte.setAttribute('aria-label', txt('verdeckt', i + 1));
                        karte.style.animationDelay = i * 0.12 + 's';
                        const innen = el('span', 'fy-innen');
                        const hinten = el('span', 'fy-ruecken');
                        hinten.appendChild(el('span', 'fy-packlogo'));
                        // Im Knopf darf kein Knopf stecken: hier nur das Aussehen des Stickers
                        const vorn = el('span', 'fy-vorn');
                        const st = baueSticker(p, false);
                        const flach = el('span', st.className);
                        flach.append.apply(flach, Array.from(st.childNodes));
                        vorn.appendChild(flach);
                        innen.append(hinten, vorn);
                        karte.appendChild(innen);
                        karte.addEventListener('click', function () {
                            if (karte.classList.contains('fy-offen')) return;
                            karte.classList.add('fy-offen');
                            karte.setAttribute('aria-label', st.getAttribute('aria-label'));
                            offen++;
                            if (SELTEN.indexOf(art) >= 3 && !RUHIG.matches) {
                                strahlen.className = 'fy-strahlen fy-jubel-' + art;
                                if (art === 'legende') setTimeout(function () { if (lebt) konfetti(buehne); }, 350);
                            }
                            if (offen === karten.length) {
                                alleAuf.hidden = true;
                                tipp.hidden = true;
                                weiter.hidden = false;
                                weiter.focus();
                            }
                        });
                        faecher.appendChild(karte);
                        return karte;
                    });
                    const tipp = el('p', 'fy-albumtext', txt('umdrehen'));
                    const alleAuf = knopf(txt('alleUmdrehen'), 'fy-mehr', function () {
                        karten.forEach(function (k, i) { setTimeout(function () { if (lebt) k.click(); }, RUHIG.matches ? 0 : i * 260); });
                    });
                    const weiter = knopf(txt('einkleben'), 'fy-start', function () {
                        weiter.disabled = true;
                        klebeEin(inhaltPack.map(function (p) { return p.titel.Id; })).then(function (jetzt) {
                            if (!lebt) return;
                            kleben = jetzt;
                            neu = neu.slice(inhaltPack.length);
                            const frisch = new Set(inhaltPack.map(function (p) { return p.titel.Id; }));
                            // Eine gerade voll gewordene Seite zuerst zeigen, sonst die mit den meisten neuen Stickern
                            let beste = 0;
                            let punkte = -1;
                            seiten.forEach(function (s, nr) {
                                const treffer = s.plaetze.filter(function (p) { return frisch.has(p.titel.Id); }).length;
                                const wert = treffer + (treffer && anzahl(s) === s.plaetze.length ? 100 : 0);
                                if (wert > punkte) { punkte = wert; beste = nr; }
                            });
                            zeigeSeite(beste, frisch);
                        }).catch(function (fehler) {
                            console.warn('[Foyer] Einkleben', fehler);
                            weiter.disabled = false;
                            weiter.textContent = txt('nochmalVersuchen');
                        });
                    });
                    weiter.hidden = true;
                    buehne.append(faecher, tipp, alleAuf, weiter);
                    karten[0].focus();
                }, RUHIG.matches ? 0 : 650);
            });
        }

        const sammlungen = !EINSTELLUNGEN.sammlungen ? Promise.resolve([]) : sicher(frage({
            includeItemTypes: 'BoxSet', sortBy: 'SortName', limit: 20, enableImages: false
        }).then(function (sets) {
            return Promise.all(sets.map(function (s) {
                return sicher(frage({ parentId: s.Id, recursive: false, enableImages: false, enableUserData: false })).then(function (items) {
                    return { name: s.Name, ids: items.map(function (i) { return i.Id; }) };
                });
            }));
        }));
        Promise.all([ladeEingeklebt(), frage({
            includeItemTypes: 'Movie,Series', imageTypes: 'Primary', fields: 'Genres',
            sortBy: 'PremiereDate,ProductionYear,SortName', sortOrder: 'Ascending', limit: 5000, enableUserData: true
        }), sammlungen]).then(function (daten) {
            if (!lebt) return;
            const titel = mitBild(daten[1]);
            seiten = baueSeiten(titel, daten[2]);
            if (!seiten.length) {
                leere(false);
                inhalt.appendChild(el('p', 'fy-albumtext', txt('leer')));
                return;
            }
            const plaetze = seiten.reduce(function (l, s) { return l.concat(s.plaetze); }, []);
            kleben = new Set(daten[0] || []);
            neu = mische(plaetze.filter(function (p) { return gesehen(p.titel) && !kleben.has(p.titel.Id); }));
            // Beim ersten Mal klebt das bisher Gesehene schon, nur ein Paeckchen bleibt zum Aufreissen
            if (!daten[0] && neu.length > JE_PAECKCHEN) {
                const alt = neu.slice(JE_PAECKCHEN);
                return klebeEin(alt.map(function (p) { return p.titel.Id; })).then(function (jetzt) {
                    kleben = jetzt;
                    neu = neu.slice(0, JE_PAECKCHEN);
                    if (lebt) paeckchen();
                });
            }
            if (neu.length) paeckchen();
            else uebersicht();
        }).catch(function (fehler) {
            console.warn('[Foyer] Sammelalbum', fehler);
            if (!lebt) return;
            leere(false);
            inhalt.appendChild(el('p', 'fy-albumtext', txt('titelFehler')));
        });
    }

    // ---------- Trailer im Banner ----------
    let trailerTon = false;

    function baueTrailer(banner, danach) {
        const knopf = el('button', 'fy-ton');
        knopf.type = 'button';
        knopf.hidden = true;
        let video = null;
        let uhr = null;
        let auftrag = 0;

        function beschrifte() {
            knopf.textContent = txt(trailerTon ? 'tonAus' : 'tonAn');
        }

        function stoppe() {
            auftrag++;
            clearTimeout(uhr);
            banner.classList.remove('fy-trailer-an');
            knopf.hidden = true;
            if (!video) return;
            const alt = video;
            video = null;
            alt.pause();
            alt.removeAttribute('src');
            alt.load(); // beendet auch den Download
            alt.remove();
        }

        function erlaubt() {
            const netz = navigator.connection;
            return EINSTELLUNGEN.trailer && !profil.kind && !RUHIG.matches && window.innerWidth > 600 && !(netz && netz.saveData);
        }

        function starte(t) {
            stoppe();
            if (!t.trailer || !erlaubt()) return;
            const meiner = auftrag;
            uhr = setTimeout(function () {
                if (document.hidden || !sichtbar(banner) || document.querySelector('dialog[open]')) return;
                const api = window.ApiClient;
                api.getJSON(api.getUrl('Items/' + t.id + '/LocalTrailers', { userId: api.getCurrentUserId() })).then(function (liste) {
                    // Nur was der Browser direkt abspielt: Umrechnen wuerde den Server belasten
                    const datei = (liste || []).find(function (d) {
                        const art = d.Container || (d.MediaSources && d.MediaSources[0] && d.MediaSources[0].Container) || 'mp4';
                        return /mp4|m4v|mov|webm/i.test(art);
                    });
                    if (!datei || meiner !== auftrag || !sichtbar(banner)) return;
                    video = el('video', 'fy-trailer');
                    video.muted = !trailerTon;
                    video.playsInline = true;
                    video.preload = 'auto';
                    video.disableRemotePlayback = true;
                    video.setAttribute('aria-hidden', 'true');
                    const dieses = video;
                    video.addEventListener('playing', function () {
                        if (video !== dieses) return;
                        banner.classList.add('fy-trailer-an');
                        beschrifte();
                        knopf.hidden = false;
                    });
                    video.addEventListener('timeupdate', function () {
                        if (video !== dieses) return;
                        // Nach 90 Sekunden, beim Wegscrollen oder hinter einem Fenster ist Schluss
                        const weg = document.hidden || !sichtbar(banner) || document.querySelector('dialog[open]')
                            || banner.getBoundingClientRect().bottom < 80;
                        if (weg) { stoppe(); danach(false); }
                        else if (dieses.currentTime > 90) { stoppe(); danach(true); }
                    });
                    video.addEventListener('ended', function () { if (video === dieses) { stoppe(); danach(true); } });
                    video.addEventListener('error', function () { if (video === dieses) { stoppe(); danach(false); } });
                    video.src = api.getUrl('Videos/' + datei.Id + '/stream', { static: true, mediaSourceId: datei.Id });
                    banner.insertBefore(video, banner.querySelector('.fy-inhalt'));
                    const start = video.play();
                    if (start) {
                        start.catch(function () {
                            // Ton ohne Tippen gesperrt: stumm versuchen
                            if (video !== dieses) return;
                            if (dieses.muted) { stoppe(); danach(false); return; }
                            dieses.muted = true;
                            trailerTon = false;
                            dieses.play().catch(function () { if (video === dieses) { stoppe(); danach(false); } });
                        });
                    }
                }).catch(function (fehler) {
                    console.warn('[Foyer] Trailer', fehler);
                });
            }, 2500);
        }

        knopf.addEventListener('click', function (e) {
            e.stopPropagation();
            trailerTon = !trailerTon;
            if (video) video.muted = !trailerTon;
            beschrifte();
            knopf.blur();
        });
        return { starte: starte, stoppe: stoppe, knopf: knopf };
    }

    // ---------- Banner auf der Startseite ----------
    function baueBanner(titel) {
        const banner = el('section', 'fy-banner');
        banner.setAttribute('aria-label', txt('banner'));

        const inhalt = el('div', 'fy-inhalt');
        const name = el('h2', 'fy-name');
        const infos = el('div', 'fy-infos');
        const fortschritt = el('div', 'fy-fortschritt');
        const fuellung = el('div');
        fortschritt.appendChild(fuellung);
        const text = el('p', 'fy-text');

        // Jellyfins eigener Container: dadurch startet der Player ganz normal
        const huelle = el('div');
        huelle.innerHTML = '<div is="emby-itemscontainer" class="itemsContainer fy-knoepfe" data-contextmenu="false" data-multiselect="false">'
            + '<button type="button" class="fy-knopf fy-start itemAction" data-action="resume"></button>'
            + '<button type="button" class="fy-knopf fy-mehr itemAction" data-action="link"></button></div>';
        huelle.querySelector('.fy-mehr').textContent = txt('mehrInfos');
        if (EINSTELLUNGEN.quiz) {
            const quizKnopf = el('button', 'fy-knopf fy-mehr', txt('quiz'));
            quizKnopf.type = 'button';
            quizKnopf.addEventListener('click', function (e) {
                e.stopPropagation();
                starteQuiz();
            });
            huelle.firstChild.appendChild(quizKnopf);
        }
        if (EINSTELLUNGEN.ueberraschung) huelle.firstChild.appendChild(baueUeberraschung());
        const knoepfe = huelle.firstChild;
        const start = knoepfe.querySelector('.fy-start');
        const mehr = knoepfe.querySelector('.fy-mehr');

        const punkte = el('div', 'fy-punkte');
        const trailer = baueTrailer(banner, function (weiter) {
            if (weiter && titel.length > 1) buehne.weiter(1);
            else buehne.stelle();
        });
        let gezeigt = null;
        const buehne = baueBuehne(titel, banner, function (t, nr) {
            gezeigt = t;
            trailer.starte(t);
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
            banner.classList.add('fy-bereit');
        });

        if (titel.length > 1) {
            titel.forEach(function (t, i) {
                const p = el('button', 'fy-punkt');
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
        banner.append(inhalt, punkte, trailer.knopf);
        banner.fyWeiter = function () {
            buehne.stelle();
            if (gezeigt) trailer.starte(gezeigt);
        };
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
                if (stand[name] && (stand[name].length || name === 'welten')) merker.teile[name] = BAUEN[name](stand[name]);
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
        const vorher = tab.querySelector(':scope > .fy-' + name);
        if (vorher === teil) return;
        if (vorher) vorher.replaceWith(teil);
        else if (name === 'banner') tab.prepend(teil);
        else if (name === 'reihen') tab.appendChild(teil);
        else {
            const banner = tab.querySelector(':scope > .fy-banner');
            if (banner) banner.after(teil);
            else tab.prepend(teil);
        }
    }

    function setzeTeil(name, teil, benutzer) {
        if (merker.benutzer !== benutzer) return; // inzwischen anderes Profil
        merker.teile[name] = teil;
        const tab = startseite();
        if (!tab || !tab.dataset.fy) return;
        // Wer schon stoebert, dem tauschen wir nichts unter dem Finger weg. Neu ist es dann beim naechsten Besuch.
        const vorher = tab.querySelector(':scope > .fy-' + name);
        if (vorher && (window.scrollY > 150 || vorher.contains(document.activeElement))) return;
        haengeEin(tab, name);
    }

    // Nach dem Schauen, Abhaken oder Favorisieren stimmen Vorschlaege und Fortschritt nicht mehr
    document.addEventListener('play', function (e) {
        if (e.target instanceof HTMLVideoElement && !e.target.classList.contains('fy-trailer')) merker.alt = true;
    }, true);
    document.addEventListener('click', function (e) {
        const knopf = e.target.closest && e.target.closest('[is="emby-playstatebutton"], [is="emby-ratingbutton"], .btnPlaystate, .btnUserRating');
        if (knopf) merker.alt = true;
    }, true);

    function pruefeStartseite() {
        const tab = startseite();
        const api = window.ApiClient;
        if (!tab || tab.dataset.fy || !api || !api.getCurrentUserId()) return;
        tab.dataset.fy = 'laedt';
        zeigeIntro();

        const benutzer = api.getCurrentUserId();
        if (merker.benutzer !== benutzer) {
            merker.benutzer = benutzer;
            merker.teile = {};
            merker.alt = true;
            // Den letzten Stand nur zeigen, wenn klar ist, fuer welche Art Profil er gilt
            if (gemerktesProfil(benutzer)) ladeStand(benutzer);
            setzeMerkmale();
        }
        ['banner', 'welten', 'reihen'].forEach(function (name) { haengeEin(tab, name); });
        if (!merker.alt && Date.now() - merker.zeit < HALTBAR) {
            if (merker.teile.banner) merker.teile.banner.fyWeiter();
            return;
        }
        const neu = merker.alt && merker.zeit > 0;
        merker.alt = false;
        merker.zeit = Date.now();
        holeProfil(benutzer).then(function (anders) {
            if (merker.benutzer !== benutzer) return;
            if (anders) {
                // Eben erst (kein) Kinderprofil geworden: alles Alte weg
                merker.teile = {};
                try { localStorage.removeItem(STAND + benutzer); } catch (e) { /* gesperrt */ }
                tab.querySelectorAll(':scope > .fy-banner, :scope > .fy-welten, :scope > .fy-reihen').forEach(function (e) { e.remove(); });
            }
            setzeMerkmale();
            ladeAlles(benutzer, neu);
        });
    }

    // Bilder fuer die Profilauswahl, nur in diesem Browser. Die sieht jeder, der das Geraet nimmt:
    // nichts Angefangenes, und mit Kindern im Haus nur Titel, die fuer sie freigegeben sind.
    function merkeFuerLogin(vorschlaege) {
        if (!EINSTELLUNGEN.loginHintergrund) {
            try { localStorage.removeItem(SPEICHER); } catch (e) { /* gesperrt */ }
            return;
        }
        const quelle = profil.kinderImHaus && !profil.kind
            ? frageBisAlter({
                includeItemTypes: EINSTELLUNGEN.typen, imageTypes: 'Backdrop', sortBy: 'Random',
                limit: EINSTELLUNGEN.anzahl * 2, enableUserData: false
            }, profil.alter).then(function (items) {
                return items.map(alsTitel).filter(function (t) { return t.bild; }).slice(0, EINSTELLUNGEN.anzahl);
            })
            : Promise.resolve(vorschlaege);
        sicher(quelle).then(function (titel) {
            try {
                localStorage.setItem(SPEICHER, JSON.stringify(titel.map(function (t) {
                    return { id: t.id, name: t.name, bild: t.bild, logo: t.logo };
                })));
            } catch (e) { /* Speicher gesperrt: dann eben ohne */ }
        });
    }

    function ladeAlles(benutzer, neu) {
        ladeWelten().catch(function (fehler) {
            console.warn('[Foyer] Welten konnten nicht geladen werden', fehler);
        });
        ladeReihen(neu).catch(function (fehler) {
            console.warn('[Foyer] Vorschlaege konnten nicht geladen werden', fehler);
        });
        ladeTitel().then(function (titel) {
            if (!titel.alle.length) return;
            merkeStand(benutzer, 'banner', titel.alle);
            const banner = baueBanner(titel.alle);
            // Erst tauschen, wenn das neue Bild geladen ist, sonst blitzt es
            banner.fyBereit = function () {
                banner.fyBereit = null;
                setzeTeil('banner', banner, benutzer);
            };
            merkeFuerLogin(titel.vorschlaege);
        }).catch(function (fehler) {
            merker.alt = true; // beim naechsten Besuch erneut versuchen
            console.warn('[Foyer] Banner konnte nicht geladen werden', fehler);
        });
    }

    // ---------- Profilauswahl ----------
    function pruefeLogin() {
        const seite = document.querySelector('#loginPage:not(.hide)');
        if (seite) introMerker('');
        if (!seite || seite.dataset.fy || !window.ApiClient || !EINSTELLUNGEN.loginHintergrund) return;
        seite.dataset.fy = 'fertig';
        let titel = [];
        try {
            titel = JSON.parse(localStorage.getItem(SPEICHER)) || [];
        } catch (e) { /* nichts gespeichert */ }
        if (!titel.length) return;

        const buehne = el('div', 'fy-login-buehne');
        const name = el('div', 'fy-name');
        const steuerung = baueBuehne(titel, buehne, function (t) {
            setzeName(name, t);
            seite.classList.add('fy-login-film');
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
            if (window.ApiClient && window.ApiClient.getCurrentUserId() && document.querySelector('.card[data-id], .fy-karte')) {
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
        document.querySelectorAll('.homeSectionsContainer:not([data-fy-geprueft])').forEach(function (bereich) {
            if (!bereich.children.length) return;
            bereich.dataset.fyGeprueft = '';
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
