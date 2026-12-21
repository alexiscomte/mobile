// Textes de l'interface de l'application AffectionPlus, 11 langues (ukrainien et malgache ajoutés le 21/12/2026) (les titres des pages du site viennent de catalogue.json).
export const LANGUES = ['fr', 'en', 'de', 'es', 'it', 'pt', 'nl', 'pl', 'tr', 'uk', 'mg'] as const;
export type Langue = (typeof LANGUES)[number];

export const NOMS_LANGUES: Record<Langue, string> = {
  fr: 'Français', en: 'English', de: 'Deutsch', es: 'Español', it: 'Italiano', pt: 'Português', nl: 'Nederlands', pl: 'Polski', tr: 'Türkçe', uk: 'Українська', mg: 'Malagasy',
};

type Textes = {
  accueil: string; astro: string; jeux: string; infos: string; moi: string;
  bonjour: string; bonjourPrenom: string; aujourdhui: string;
  vosOutils: string; jouer: string; commencerIci: string; commencerIciTxt: string; etapes: string; etapeRencontre: string; etapeMariage: string; etapeFamille: string; etapeDivorce: string;
  horoscopeDuJour: string; horoscopeDuJourTxt: string; questionDuJour: string; questionDuJourTxt: string;
  compatTxt: string; jeu2Txt: string; themeTxt: string; bioTxt: string; sondagesTxt: string; quizTxt: string;
  astroTitre: string; astroIntro: string; jeuxTitre: string; jeuxIntro: string;
  infosTitre: string; infosIntro: string; rechercher: string; recherchePlaceholder: string; aucunResultat: string;
  resultats: string; rubriques: string; chargementIndex: string; indexIndispo: string;
  moiTitre: string; moiIntro: string; prenom: string; naissance: string; heure: string; heureInconnue: string;
  lieuNaissance: string; lieuNaissanceTxt: string; lieuBouton: string; langue: string; enregistrer: string; enregistre: string;
  effacer: string; effacerConfirm: string; oui: string; non: string; favoris: string; aucunFavori: string;
  aPropos: string; aProposTxt: string; siteWeb: string; newsletter: string; confidentialite: string;
  chargement: string; horsLigne: string; reessayer: string; ouvrirNavigateur: string; partager: string; partagerPage: string; retour: string;
  version: string;
};

const fr: Textes = {
  accueil: 'Accueil', astro: 'Astro', jeux: 'Jeux', infos: 'Infos', moi: 'Moi',
  bonjour: 'Bonjour', bonjourPrenom: 'Bonjour %s', aujourdhui: "Aujourd’hui",
  vosOutils: 'Vos outils', jouer: 'Jouer à deux', commencerIci: 'Par où commencer ?',
  commencerIciTxt: 'Quelques questions pour vous orienter vers les pages qui vous concernent.', etapes: 'Les étapes de la vie de couple', etapeRencontre: 'Rencontre', etapeMariage: 'Mariage', etapeFamille: 'Famille', etapeDivorce: 'Divorce',
  horoscopeDuJour: 'Votre horoscope du jour', horoscopeDuJourTxt: 'Zodiaque, signe chinois, ascendant : calculé pour vous, chaque jour.',
  questionDuJour: 'La question du jour à deux', questionDuJourTxt: 'Une question à vous poser en couple et un petit défi.',
  compatTxt: 'Deux prénoms, deux dates de naissance, sept lectures.', jeu2Txt: 'Répondez, devinez les réponses de l’autre, comparez.',
  themeTxt: 'Positions des planètes, ascendant, maisons.', bioTxt: 'Vos trois cycles aujourd’hui et sur trente jours.',
  sondagesTxt: 'Ce que pensent les lecteurs, en direct.', quizTxt: 'Quiz de connaissances, tests, calculateurs.',
  astroTitre: 'Astrologie', astroIntro: 'Vos calculs se font sur votre appareil, à partir de vos infos personnelles.',
  jeuxTitre: 'Jeux', jeuxIntro: 'Jouer à deux, se poser une question par jour, voter et comparer.',
  infosTitre: 'Infos', infosIntro: 'Toutes les pages du site : couple, famille, santé, sexualité, droit, pays.',
  rechercher: 'Rechercher', recherchePlaceholder: 'Rechercher une page…', aucunResultat: 'Aucun résultat.',
  resultats: 'Résultats', rubriques: 'Rubriques', chargementIndex: 'Chargement de l’index…', indexIndispo: 'Index indisponible : vérifiez la connexion.',
  moiTitre: 'Mes infos', moiIntro: 'Elles pré-remplissent les outils du site. Sans compte, tout reste sur l’appareil ; avec un compte facultatif, vos infos vous suivent.',
  prenom: 'Prénom', naissance: 'Date de naissance', heure: 'Heure de naissance', heureInconnue: 'Heure inconnue',
  lieuNaissance: 'Lieu de naissance', lieuNaissanceTxt: 'Pour l’ascendant : à renseigner sur la fiche du site (pays et ville).',
  lieuBouton: 'Compléter sur le site', langue: 'Langue', enregistrer: 'Enregistrer', enregistre: 'Enregistré.',
  effacer: 'Effacer mes données', effacerConfirm: 'Effacer vos infos et vos favoris de cet appareil ?', oui: 'Oui', non: 'Non',
  favoris: 'Favoris', aucunFavori: 'Aucun favori : en haut d’un article, touchez le pouce pour l’aimer, il s’ajoute ici.',
  aPropos: 'À propos', aProposTxt: 'AffectionPlus : le site et l’application sont gratuits, sans publicité intrusive. Sans compte, tout reste sur l’appareil ; avec un compte facultatif, vos infos vous suivent.',
  siteWeb: 'Le site affectionplus.com', newsletter: 'Lettre d’information', confidentialite: 'Confidentialité',
  chargement: 'Chargement…', horsLigne: 'Pas de connexion. Cette page a besoin d’internet.', reessayer: 'Réessayer',
  ouvrirNavigateur: 'Ouvrir dans le navigateur', partager: 'Partager', partagerPage: 'Partager cette page', retour: 'Retour', version: 'Version',
};

const en: Textes = {
  accueil: 'Home', astro: 'Astro', jeux: 'Games', infos: 'Info', moi: 'Me',
  bonjour: 'Hello', bonjourPrenom: 'Hello %s', aujourdhui: 'Today',
  vosOutils: 'Your tools', jouer: 'Play together', commencerIci: 'Where to start?',
  commencerIciTxt: 'A few questions to point you to the pages that concern you.', etapes: 'The stages of a relationship', etapeRencontre: 'Dating', etapeMariage: 'Marriage', etapeFamille: 'Family', etapeDivorce: 'Divorce',
  horoscopeDuJour: 'Your horoscope today', horoscopeDuJourTxt: 'Zodiac, Chinese sign, ascendant: computed for you, every day.',
  questionDuJour: 'The question of the day for couples', questionDuJourTxt: 'One question to ask each other and a small challenge.',
  compatTxt: 'Two first names, two dates of birth, seven readings.', jeu2Txt: 'Answer, guess the other’s answers, compare.',
  themeTxt: 'Planet positions, ascendant, houses.', bioTxt: 'Your three cycles today and over thirty days.',
  sondagesTxt: 'What readers think, live.', quizTxt: 'Knowledge quizzes, tests, calculators.',
  astroTitre: 'Astrology', astroIntro: 'Everything is computed on your device from your personal details.',
  jeuxTitre: 'Games', jeuxIntro: 'Play together, ask one question a day, vote and compare.',
  infosTitre: 'Info', infosIntro: 'All the site’s pages: relationships, family, health, sexuality, law, countries.',
  rechercher: 'Search', recherchePlaceholder: 'Search a page…', aucunResultat: 'No results.',
  resultats: 'Results', rubriques: 'Sections', chargementIndex: 'Loading the index…', indexIndispo: 'Index unavailable: check your connection.',
  moiTitre: 'My details', moiIntro: 'They pre-fill the site’s tools. Without an account, everything stays on the device; with an optional account, your details follow you.',
  prenom: 'First name', naissance: 'Date of birth', heure: 'Time of birth', heureInconnue: 'Unknown time',
  lieuNaissance: 'Place of birth', lieuNaissanceTxt: 'For the ascendant: set it on the site’s form (country and town).',
  lieuBouton: 'Complete on the site', langue: 'Language', enregistrer: 'Save', enregistre: 'Saved.',
  effacer: 'Erase my data', effacerConfirm: 'Erase your details and favourites from this device?', oui: 'Yes', non: 'No',
  favoris: 'Favourites', aucunFavori: 'No favourites yet: at the top of an article, tap the thumbs-up to like it and it is added here.',
  aPropos: 'About', aProposTxt: 'AffectionPlus: the site and the app are free, with no intrusive advertising. Without an account, everything stays on the device; with an optional account, your details follow you.',
  siteWeb: 'The affectionplus.com site', newsletter: 'Newsletter', confidentialite: 'Privacy',
  chargement: 'Loading…', horsLigne: 'No connection. This page needs the internet.', reessayer: 'Retry',
  ouvrirNavigateur: 'Open in browser', partager: 'Share', partagerPage: 'Share this page', retour: 'Back', version: 'Version',
};

const de: Textes = {
  accueil: 'Start', astro: 'Astro', jeux: 'Spiele', infos: 'Infos', moi: 'Ich',
  bonjour: 'Guten Tag', bonjourPrenom: 'Guten Tag %s', aujourdhui: 'Heute',
  vosOutils: 'Ihre Werkzeuge', jouer: 'Zu zweit spielen', commencerIci: 'Wo anfangen?',
  commencerIciTxt: 'Ein paar Fragen, die Sie zu den Seiten führen, die Sie betreffen.', etapes: 'Die Etappen des Paarlebens', etapeRencontre: 'Kennenlernen', etapeMariage: 'Ehe', etapeFamille: 'Familie', etapeDivorce: 'Scheidung',
  horoscopeDuJour: 'Ihr Horoskop heute', horoscopeDuJourTxt: 'Tierkreis, chinesisches Zeichen, Aszendent: jeden Tag für Sie berechnet.',
  questionDuJour: 'Die Frage des Tages für Paare', questionDuJourTxt: 'Eine Frage für Sie beide und eine kleine Aufgabe.',
  compatTxt: 'Zwei Vornamen, zwei Geburtsdaten, sieben Lesarten.', jeu2Txt: 'Antworten, die Antworten des anderen erraten, vergleichen.',
  themeTxt: 'Planetenstände, Aszendent, Häuser.', bioTxt: 'Ihre drei Zyklen heute und über dreißig Tage.',
  sondagesTxt: 'Was die Leser denken, live.', quizTxt: 'Wissensquiz, Tests, Rechner.',
  astroTitre: 'Astrologie', astroIntro: 'Alles wird auf Ihrem Gerät aus Ihren persönlichen Angaben berechnet.',
  jeuxTitre: 'Spiele', jeuxIntro: 'Zu zweit spielen, jeden Tag eine Frage, abstimmen und vergleichen.',
  infosTitre: 'Infos', infosIntro: 'Alle Seiten der Website: Beziehung, Familie, Gesundheit, Sexualität, Recht, Länder.',
  rechercher: 'Suchen', recherchePlaceholder: 'Seite suchen…', aucunResultat: 'Keine Ergebnisse.',
  resultats: 'Ergebnisse', rubriques: 'Rubriken', chargementIndex: 'Index wird geladen…', indexIndispo: 'Index nicht verfügbar: Verbindung prüfen.',
  moiTitre: 'Meine Angaben', moiIntro: 'Sie füllen die Werkzeuge der Website vor. Ohne Konto bleibt alles auf dem Gerät; mit einem freiwilligen Konto begleiten Ihre Angaben Sie überallhin.',
  prenom: 'Vorname', naissance: 'Geburtsdatum', heure: 'Geburtszeit', heureInconnue: 'Zeit unbekannt',
  lieuNaissance: 'Geburtsort', lieuNaissanceTxt: 'Für den Aszendenten: auf dem Formular der Website eintragen (Land und Ort).',
  lieuBouton: 'Auf der Website ergänzen', langue: 'Sprache', enregistrer: 'Speichern', enregistre: 'Gespeichert.',
  effacer: 'Meine Daten löschen', effacerConfirm: 'Ihre Angaben und Favoriten von diesem Gerät löschen?', oui: 'Ja', non: 'Nein',
  favoris: 'Favoriten', aucunFavori: 'Keine Favoriten: Tippen Sie oben in einem Artikel auf den Daumen („Gefällt mir“), dann erscheint er hier.',
  aPropos: 'Über', aProposTxt: 'AffectionPlus: Website und App sind kostenlos, ohne aufdringliche Werbung. Ohne Konto bleibt alles auf dem Gerät; mit einem freiwilligen Konto begleiten Ihre Angaben Sie überallhin.',
  siteWeb: 'Die Website affectionplus.com', newsletter: 'Newsletter', confidentialite: 'Datenschutz',
  chargement: 'Wird geladen…', horsLigne: 'Keine Verbindung. Diese Seite braucht Internet.', reessayer: 'Erneut versuchen',
  ouvrirNavigateur: 'Im Browser öffnen', partager: 'Teilen', partagerPage: 'Diese Seite teilen', retour: 'Zurück', version: 'Version',
};

const es: Textes = {
  accueil: 'Inicio', astro: 'Astro', jeux: 'Juegos', infos: 'Info', moi: 'Yo',
  bonjour: 'Hola', bonjourPrenom: 'Hola, %s', aujourdhui: 'Hoy',
  vosOutils: 'Sus herramientas', jouer: 'Jugar en pareja', commencerIci: '¿Por dónde empezar?',
  commencerIciTxt: 'Unas preguntas para orientarle hacia las páginas que le conciernen.', etapes: 'Las etapas de la vida en pareja', etapeRencontre: 'Encuentros', etapeMariage: 'Matrimonio', etapeFamille: 'Familia', etapeDivorce: 'Divorcio',
  horoscopeDuJour: 'Su horóscopo de hoy', horoscopeDuJourTxt: 'Zodiaco, signo chino, ascendente: calculado para usted cada día.',
  questionDuJour: 'La pregunta del día en pareja', questionDuJourTxt: 'Una pregunta para hacerse en pareja y un pequeño reto.',
  compatTxt: 'Dos nombres, dos fechas de nacimiento, siete lecturas.', jeu2Txt: 'Responda, adivine las respuestas del otro, comparen.',
  themeTxt: 'Posiciones de los planetas, ascendente, casas.', bioTxt: 'Sus tres ciclos hoy y durante treinta días.',
  sondagesTxt: 'Lo que piensan los lectores, en directo.', quizTxt: 'Quiz de conocimientos, tests, calculadoras.',
  astroTitre: 'Astrología', astroIntro: 'Todo se calcula en su dispositivo a partir de sus datos personales.',
  jeuxTitre: 'Juegos', jeuxIntro: 'Jugar en pareja, hacerse una pregunta al día, votar y comparar.',
  infosTitre: 'Info', infosIntro: 'Todas las páginas del sitio: pareja, familia, salud, sexualidad, derecho, países.',
  rechercher: 'Buscar', recherchePlaceholder: 'Buscar una página…', aucunResultat: 'Sin resultados.',
  resultats: 'Resultados', rubriques: 'Secciones', chargementIndex: 'Cargando el índice…', indexIndispo: 'Índice no disponible: compruebe la conexión.',
  moiTitre: 'Mis datos', moiIntro: 'Rellenan las herramientas del sitio. Sin cuenta, todo se queda en el dispositivo; con una cuenta opcional, sus datos le acompañan.',
  prenom: 'Nombre', naissance: 'Fecha de nacimiento', heure: 'Hora de nacimiento', heureInconnue: 'Hora desconocida',
  lieuNaissance: 'Lugar de nacimiento', lieuNaissanceTxt: 'Para el ascendente: indíquelo en la ficha del sitio (país y ciudad).',
  lieuBouton: 'Completar en el sitio', langue: 'Idioma', enregistrer: 'Guardar', enregistre: 'Guardado.',
  effacer: 'Borrar mis datos', effacerConfirm: '¿Borrar sus datos y favoritos de este dispositivo?', oui: 'Sí', non: 'No',
  favoris: 'Favoritos', aucunFavori: 'Sin favoritos: en la parte superior de un artículo, toque el pulgar («me gusta») y aparecerá aquí.',
  aPropos: 'Acerca de', aProposTxt: 'AffectionPlus: el sitio y la aplicación son gratuitos, sin publicidad intrusiva. Sin cuenta, todo se queda en el dispositivo; con una cuenta opcional, sus datos le acompañan.',
  siteWeb: 'El sitio affectionplus.com', newsletter: 'Boletín', confidentialite: 'Privacidad',
  chargement: 'Cargando…', horsLigne: 'Sin conexión. Esta página necesita internet.', reessayer: 'Reintentar',
  ouvrirNavigateur: 'Abrir en el navegador', partager: 'Compartir', partagerPage: 'Compartir esta página', retour: 'Atrás', version: 'Versión',
};

const it: Textes = {
  accueil: 'Home', astro: 'Astro', jeux: 'Giochi', infos: 'Info', moi: 'Io',
  bonjour: 'Buongiorno', bonjourPrenom: 'Buongiorno %s', aujourdhui: 'Oggi',
  vosOutils: 'I vostri strumenti', jouer: 'Giocare in due', commencerIci: 'Da dove cominciare?',
  commencerIciTxt: 'Qualche domanda per orientarvi verso le pagine che vi riguardano.', etapes: 'Le tappe della vita di coppia', etapeRencontre: 'Incontri', etapeMariage: 'Matrimonio', etapeFamille: 'Famiglia', etapeDivorce: 'Divorzio',
  horoscopeDuJour: 'Il vostro oroscopo di oggi', horoscopeDuJourTxt: 'Zodiaco, segno cinese, ascendente: calcolati per voi ogni giorno.',
  questionDuJour: 'La domanda del giorno per la coppia', questionDuJourTxt: 'Una domanda da farvi in coppia e una piccola sfida.',
  compatTxt: 'Due nomi, due date di nascita, sette letture.', jeu2Txt: 'Rispondete, indovinate le risposte dell’altro, confrontate.',
  themeTxt: 'Posizioni dei pianeti, ascendente, case.', bioTxt: 'I vostri tre cicli oggi e su trenta giorni.',
  sondagesTxt: 'Che cosa pensano i lettori, in diretta.', quizTxt: 'Quiz di conoscenza, test, calcolatori.',
  astroTitre: 'Astrologia', astroIntro: 'Tutto si calcola sul vostro dispositivo, dai vostri dati personali.',
  jeuxTitre: 'Giochi', jeuxIntro: 'Giocare in due, farsi una domanda al giorno, votare e confrontare.',
  infosTitre: 'Info', infosIntro: 'Tutte le pagine del sito: coppia, famiglia, salute, sessualità, diritto, paesi.',
  rechercher: 'Cerca', recherchePlaceholder: 'Cerca una pagina…', aucunResultat: 'Nessun risultato.',
  resultats: 'Risultati', rubriques: 'Sezioni', chargementIndex: 'Caricamento dell’indice…', indexIndispo: 'Indice non disponibile: verificate la connessione.',
  moiTitre: 'I miei dati', moiIntro: 'Precompilano gli strumenti del sito. Senza account, tutto resta sul dispositivo; con un account facoltativo, i vostri dati vi seguono.',
  prenom: 'Nome', naissance: 'Data di nascita', heure: 'Ora di nascita', heureInconnue: 'Ora sconosciuta',
  lieuNaissance: 'Luogo di nascita', lieuNaissanceTxt: 'Per l’ascendente: da indicare nella scheda del sito (paese e città).',
  lieuBouton: 'Completare sul sito', langue: 'Lingua', enregistrer: 'Salva', enregistre: 'Salvato.',
  effacer: 'Cancella i miei dati', effacerConfirm: 'Cancellare i vostri dati e preferiti da questo dispositivo?', oui: 'Sì', non: 'No',
  favoris: 'Preferiti', aucunFavori: 'Nessun preferito: in cima a un articolo, toccate il pollice («mi piace») e comparirà qui.',
  aPropos: 'Informazioni', aProposTxt: 'AffectionPlus: sito e app sono gratuiti, senza pubblicità invadente. Senza account, tutto resta sul dispositivo; con un account facoltativo, i vostri dati vi seguono.',
  siteWeb: 'Il sito affectionplus.com', newsletter: 'Newsletter', confidentialite: 'Privacy',
  chargement: 'Caricamento…', horsLigne: 'Nessuna connessione. Questa pagina ha bisogno di internet.', reessayer: 'Riprova',
  ouvrirNavigateur: 'Apri nel browser', partager: 'Condividi', partagerPage: 'Condividi questa pagina', retour: 'Indietro', version: 'Versione',
};

const pt: Textes = {
  accueil: 'Início', astro: 'Astro', jeux: 'Jogos', infos: 'Info', moi: 'Eu',
  bonjour: 'Olá', bonjourPrenom: 'Olá, %s', aujourdhui: 'Hoje',
  vosOutils: 'As suas ferramentas', jouer: 'Jogar a dois', commencerIci: 'Por onde começar?',
  commencerIciTxt: 'Algumas perguntas para o orientar para as páginas que lhe dizem respeito.', etapes: 'As etapas da vida a dois', etapeRencontre: 'Encontros', etapeMariage: 'Casamento', etapeFamille: 'Família', etapeDivorce: 'Divórcio',
  horoscopeDuJour: 'O seu horóscopo de hoje', horoscopeDuJourTxt: 'Zodíaco, signo chinês, ascendente: calculados para si todos os dias.',
  questionDuJour: 'A pergunta do dia a dois', questionDuJourTxt: 'Uma pergunta para fazerem um ao outro e um pequeno desafio.',
  compatTxt: 'Dois nomes, duas datas de nascimento, sete leituras.', jeu2Txt: 'Responda, adivinhe as respostas do outro, comparem.',
  themeTxt: 'Posições dos planetas, ascendente, casas.', bioTxt: 'Os seus três ciclos hoje e ao longo de trinta dias.',
  sondagesTxt: 'O que pensam os leitores, em direto.', quizTxt: 'Quiz de conhecimentos, testes, calculadoras.',
  astroTitre: 'Astrologia', astroIntro: 'Tudo se calcula no seu dispositivo, a partir dos seus dados pessoais.',
  jeuxTitre: 'Jogos', jeuxIntro: 'Jogar a dois, fazer uma pergunta por dia, votar e comparar.',
  infosTitre: 'Info', infosIntro: 'Todas as páginas do site: casal, família, saúde, sexualidade, direito, países.',
  rechercher: 'Pesquisar', recherchePlaceholder: 'Pesquisar uma página…', aucunResultat: 'Sem resultados.',
  resultats: 'Resultados', rubriques: 'Secções', chargementIndex: 'A carregar o índice…', indexIndispo: 'Índice indisponível: verifique a ligação.',
  moiTitre: 'Os meus dados', moiIntro: 'Preenchem as ferramentas do site. Sem conta, tudo fica no dispositivo; com uma conta opcional, os seus dados acompanham-no.',
  prenom: 'Nome', naissance: 'Data de nascimento', heure: 'Hora de nascimento', heureInconnue: 'Hora desconhecida',
  lieuNaissance: 'Local de nascimento', lieuNaissanceTxt: 'Para o ascendente: a indicar na ficha do site (país e cidade).',
  lieuBouton: 'Completar no site', langue: 'Língua', enregistrer: 'Guardar', enregistre: 'Guardado.',
  effacer: 'Apagar os meus dados', effacerConfirm: 'Apagar os seus dados e favoritos deste dispositivo?', oui: 'Sim', non: 'Não',
  favoris: 'Favoritos', aucunFavori: 'Sem favoritos: no topo de um artigo, toque no polegar («gosto») e ele aparece aqui.',
  aPropos: 'Sobre', aProposTxt: 'AffectionPlus: o site e a aplicação são gratuitos, sem publicidade intrusiva. Sem conta, tudo fica no dispositivo; com uma conta opcional, os seus dados acompanham-no.',
  siteWeb: 'O site affectionplus.com', newsletter: 'Newsletter', confidentialite: 'Privacidade',
  chargement: 'A carregar…', horsLigne: 'Sem ligação. Esta página precisa de internet.', reessayer: 'Tentar de novo',
  ouvrirNavigateur: 'Abrir no navegador', partager: 'Partilhar', partagerPage: 'Partilhar esta página', retour: 'Voltar', version: 'Versão',
};

const nl: Textes = {
  accueil: 'Start', astro: 'Astro', jeux: 'Spellen', infos: 'Info', moi: 'Ik',
  bonjour: 'Hallo', bonjourPrenom: 'Hallo %s', aujourdhui: 'Vandaag',
  vosOutils: 'Uw hulpmiddelen', jouer: 'Samen spelen', commencerIci: 'Waar beginnen?',
  commencerIciTxt: 'Een paar vragen die u naar de pagina’s leiden die u aangaan.', etapes: 'De stappen van het samenleven', etapeRencontre: 'Daten', etapeMariage: 'Huwelijk', etapeFamille: 'Gezin', etapeDivorce: 'Scheiding',
  horoscopeDuJour: 'Uw horoscoop van vandaag', horoscopeDuJourTxt: 'Sterrenbeeld, Chinees teken, ascendant: elke dag voor u berekend.',
  questionDuJour: 'De vraag van de dag voor koppels', questionDuJourTxt: 'Een vraag om elkaar te stellen en een kleine uitdaging.',
  compatTxt: 'Twee voornamen, twee geboortedata, zeven lezingen.', jeu2Txt: 'Antwoord, raad de antwoorden van de ander, vergelijk.',
  themeTxt: 'Planeetstanden, ascendant, huizen.', bioTxt: 'Uw drie cycli vandaag en over dertig dagen.',
  sondagesTxt: 'Wat lezers denken, live.', quizTxt: 'Kennisquizzen, tests, rekenhulpen.',
  astroTitre: 'Astrologie', astroIntro: 'Alles wordt op uw toestel berekend, uit uw persoonlijke gegevens.',
  jeuxTitre: 'Spellen', jeuxIntro: 'Samen spelen, elke dag een vraag stellen, stemmen en vergelijken.',
  infosTitre: 'Info', infosIntro: 'Alle pagina’s van de site: relatie, gezin, gezondheid, seksualiteit, recht, landen.',
  rechercher: 'Zoeken', recherchePlaceholder: 'Een pagina zoeken…', aucunResultat: 'Geen resultaten.',
  resultats: 'Resultaten', rubriques: 'Rubrieken', chargementIndex: 'Index laden…', indexIndispo: 'Index niet beschikbaar: controleer de verbinding.',
  moiTitre: 'Mijn gegevens', moiIntro: 'Ze vullen de hulpmiddelen van de site vooraf in. Zonder account blijft alles op het toestel; met een optioneel account gaan uw gegevens met u mee.',
  prenom: 'Voornaam', naissance: 'Geboortedatum', heure: 'Geboorteuur', heureInconnue: 'Uur onbekend',
  lieuNaissance: 'Geboorteplaats', lieuNaissanceTxt: 'Voor de ascendant: in te vullen op het formulier van de site (land en plaats).',
  lieuBouton: 'Aanvullen op de site', langue: 'Taal', enregistrer: 'Opslaan', enregistre: 'Opgeslagen.',
  effacer: 'Mijn gegevens wissen', effacerConfirm: 'Uw gegevens en favorieten van dit toestel wissen?', oui: 'Ja', non: 'Nee',
  favoris: 'Favorieten', aucunFavori: 'Geen favorieten: tik bovenaan een artikel op de duim (‘vind ik leuk’), dan verschijnt het hier.',
  aPropos: 'Over', aProposTxt: 'AffectionPlus: de site en de app zijn gratis, zonder opdringerige reclame. Zonder account blijft alles op het toestel; met een optioneel account gaan uw gegevens met u mee.',
  siteWeb: 'De site affectionplus.com', newsletter: 'Nieuwsbrief', confidentialite: 'Privacy',
  chargement: 'Laden…', horsLigne: 'Geen verbinding. Deze pagina heeft internet nodig.', reessayer: 'Opnieuw proberen',
  ouvrirNavigateur: 'Openen in browser', partager: 'Delen', partagerPage: 'Deze pagina delen', retour: 'Terug', version: 'Versie',
};

const pl: Textes = {
  accueil: 'Start', astro: 'Astro', jeux: 'Gry', infos: 'Info', moi: 'Ja',
  bonjour: 'Dzień dobry', bonjourPrenom: 'Dzień dobry, %s', aujourdhui: 'Dzisiaj',
  vosOutils: 'Twoje narzędzia', jouer: 'Gra we dwoje', commencerIci: 'Od czego zacząć?',
  commencerIciTxt: 'Kilka pytań, które skierują cię do stron, które cię dotyczą.', etapes: 'Etapy życia we dwoje', etapeRencontre: 'Randki', etapeMariage: 'Małżeństwo', etapeFamille: 'Rodzina', etapeDivorce: 'Rozwód',
  horoscopeDuJour: 'Twój horoskop na dziś', horoscopeDuJourTxt: 'Zodiak, znak chiński, ascendent: obliczane dla ciebie codziennie.',
  questionDuJour: 'Pytanie dnia dla par', questionDuJourTxt: 'Jedno pytanie do zadania sobie w parze i małe wyzwanie.',
  compatTxt: 'Dwa imiona, dwie daty urodzenia, siedem odczytów.', jeu2Txt: 'Odpowiedz, zgadnij odpowiedzi drugiej osoby, porównajcie.',
  themeTxt: 'Pozycje planet, ascendent, domy.', bioTxt: 'Twoje trzy cykle dzisiaj i w ciągu trzydziestu dni.',
  sondagesTxt: 'Co myślą czytelnicy, na żywo.', quizTxt: 'Quizy wiedzy, testy, kalkulatory.',
  astroTitre: 'Astrologia', astroIntro: 'Wszystko liczy się na twoim urządzeniu, na podstawie twoich danych.',
  jeuxTitre: 'Gry', jeuxIntro: 'Grać we dwoje, zadawać sobie codziennie pytanie, głosować i porównywać.',
  infosTitre: 'Info', infosIntro: 'Wszystkie strony serwisu: związek, rodzina, zdrowie, seksualność, prawo, kraje.',
  rechercher: 'Szukaj', recherchePlaceholder: 'Szukaj strony…', aucunResultat: 'Brak wyników.',
  resultats: 'Wyniki', rubriques: 'Działy', chargementIndex: 'Wczytywanie indeksu…', indexIndispo: 'Indeks niedostępny: sprawdź połączenie.',
  moiTitre: 'Moje dane', moiIntro: 'Wypełniają narzędzia serwisu. Bez konta wszystko zostaje na urządzeniu; z opcjonalnym kontem twoje dane są zawsze z tobą.',
  prenom: 'Imię', naissance: 'Data urodzenia', heure: 'Godzina urodzenia', heureInconnue: 'Godzina nieznana',
  lieuNaissance: 'Miejsce urodzenia', lieuNaissanceTxt: 'Do ascendentu: uzupełnij w formularzu serwisu (kraj i miasto).',
  lieuBouton: 'Uzupełnij w serwisie', langue: 'Język', enregistrer: 'Zapisz', enregistre: 'Zapisano.',
  effacer: 'Usuń moje dane', effacerConfirm: 'Usunąć twoje dane i ulubione z tego urządzenia?', oui: 'Tak', non: 'Nie',
  favoris: 'Ulubione', aucunFavori: 'Brak ulubionych: u góry artykułu dotknij kciuka („lubię to”), a pojawi się tutaj.',
  aPropos: 'O aplikacji', aProposTxt: 'AffectionPlus: serwis i aplikacja są darmowe, bez nachalnych reklam. Bez konta wszystko zostaje na urządzeniu; z opcjonalnym kontem twoje dane są zawsze z tobą.',
  siteWeb: 'Serwis affectionplus.com', newsletter: 'Newsletter', confidentialite: 'Prywatność',
  chargement: 'Wczytywanie…', horsLigne: 'Brak połączenia. Ta strona wymaga internetu.', reessayer: 'Spróbuj ponownie',
  ouvrirNavigateur: 'Otwórz w przeglądarce', partager: 'Udostępnij', partagerPage: 'Udostępnij tę stronę', retour: 'Wstecz', version: 'Wersja',
};

const tr: Textes = {
  accueil: 'Ana sayfa', astro: 'Astro', jeux: 'Oyunlar', infos: 'Bilgi', moi: 'Ben',
  bonjour: 'Merhaba', bonjourPrenom: 'Merhaba %s', aujourdhui: 'Bugün',
  vosOutils: 'Araçlarınız', jouer: 'Birlikte oynayın', commencerIci: 'Nereden başlamalı?',
  commencerIciTxt: 'Sizi ilgilendiren sayfalara yönlendiren birkaç soru.', etapes: 'Çift hayatının aşamaları', etapeRencontre: 'Tanışma', etapeMariage: 'Evlilik', etapeFamille: 'Aile', etapeDivorce: 'Boşanma',
  horoscopeDuJour: 'Bugünkü burç yorumunuz', horoscopeDuJourTxt: 'Burç, Çin burcu, yükselen: her gün sizin için hesaplanır.',
  questionDuJour: 'Çiftler için günün sorusu', questionDuJourTxt: 'Birbirinize soracağınız bir soru ve küçük bir görev.',
  compatTxt: 'İki isim, iki doğum tarihi, yedi okuma.', jeu2Txt: 'Cevaplayın, diğerinin cevaplarını tahmin edin, karşılaştırın.',
  themeTxt: 'Gezegen konumları, yükselen, evler.', bioTxt: 'Bugünkü ve otuz günlük üç döngünüz.',
  sondagesTxt: 'Okurlar ne düşünüyor, canlı.', quizTxt: 'Bilgi testleri, sınamalar, hesaplayıcılar.',
  astroTitre: 'Astroloji', astroIntro: 'Her şey kişisel bilgilerinizden yola çıkarak cihazınızda hesaplanır.',
  jeuxTitre: 'Oyunlar', jeuxIntro: 'Birlikte oynayın, her gün bir soru sorun, oy verin ve karşılaştırın.',
  infosTitre: 'Bilgi', infosIntro: 'Sitenin tüm sayfaları: ilişki, aile, sağlık, cinsellik, hukuk, ülkeler.',
  rechercher: 'Ara', recherchePlaceholder: 'Sayfa ara…', aucunResultat: 'Sonuç yok.',
  resultats: 'Sonuçlar', rubriques: 'Bölümler', chargementIndex: 'Dizin yükleniyor…', indexIndispo: 'Dizin kullanılamıyor: bağlantıyı kontrol edin.',
  moiTitre: 'Bilgilerim', moiIntro: 'Sitenin araçlarını önceden doldurur. Hesap olmadan her şey cihazda kalır; isteğe bağlı bir hesapla bilgileriniz sizinle gelir.',
  prenom: 'Ad', naissance: 'Doğum tarihi', heure: 'Doğum saati', heureInconnue: 'Saat bilinmiyor',
  lieuNaissance: 'Doğum yeri', lieuNaissanceTxt: 'Yükselen burç için: sitedeki formda belirtin (ülke ve şehir).',
  lieuBouton: 'Sitede tamamla', langue: 'Dil', enregistrer: 'Kaydet', enregistre: 'Kaydedildi.',
  effacer: 'Verilerimi sil', effacerConfirm: 'Bilgileriniz ve favorileriniz bu cihazdan silinsin mi?', oui: 'Evet', non: 'Hayır',
  favoris: 'Favoriler', aucunFavori: 'Favori yok: bir makalenin üstündeki başparmağa dokunun (“beğen”), burada görünür.',
  aPropos: 'Hakkında', aProposTxt: 'AffectionPlus: site ve uygulama ücretsizdir, rahatsız edici reklam yoktur. Hesap olmadan her şey cihazda kalır; isteğe bağlı bir hesapla bilgileriniz sizinle gelir.',
  siteWeb: 'affectionplus.com sitesi', newsletter: 'Bülten', confidentialite: 'Gizlilik',
  chargement: 'Yükleniyor…', horsLigne: 'Bağlantı yok. Bu sayfa internet gerektirir.', reessayer: 'Tekrar dene',
  ouvrirNavigateur: 'Tarayıcıda aç', partager: 'Paylaş', partagerPage: 'Bu sayfayı paylaş', retour: 'Geri', version: 'Sürüm',
};

const uk: Textes = {
  accueil: "Головна", astro: 'Astro', jeux: "Ігри", infos: "Інфо", moi: "Я",
  bonjour: "Вітаємо", bonjourPrenom: "Вітаємо, %s", aujourdhui: "Сьогодні",
  vosOutils: "Ваші інструменти", jouer: "Грати удвох", commencerIci: "З чого почати?",
  commencerIciTxt: "Кілька запитань, щоб спрямувати вас на потрібні сторінки.", etapes: "Етапи стосунків", etapeRencontre: "Знайомства", etapeMariage: "Шлюб", etapeFamille: "Сім’я", etapeDivorce: "Розлучення",
  horoscopeDuJour: "Ваш гороскоп на сьогодні", horoscopeDuJourTxt: "Знак зодіаку, східний знак, асцендент: розраховується для вас щодня.",
  questionDuJour: "Запитання дня для пари", questionDuJourTxt: "Одне запитання одне одному та невеликий виклик.",
  compatTxt: "Два імені, дві дати народження, сім тлумачень.", jeu2Txt: "Відповідайте, вгадуйте відповіді партнера, порівнюйте.",
  themeTxt: "Положення планет, асцендент, доми.", bioTxt: "Ваші три цикли сьогодні та на тридцять днів.",
  sondagesTxt: "Що думають читачі, наживо.", quizTxt: "Вікторини, тести, калькулятори.",
  astroTitre: "Астрологія", astroIntro: "Усі розрахунки виконуються на вашому пристрої за вашими особистими даними.",
  jeuxTitre: "Ігри", jeuxIntro: "Грайте удвох, ставте одне запитання на день, голосуйте та порівнюйте.",
  infosTitre: "Інфо", infosIntro: "Усі сторінки сайту: стосунки, сім’я, здоров’я, сексуальність, право, країни.",
  rechercher: "Пошук", recherchePlaceholder: "Шукати сторінку…", aucunResultat: "Нічого не знайдено.",
  resultats: "Результати", rubriques: "Розділи", chargementIndex: "Завантаження індексу…", indexIndispo: "Індекс недоступний: перевірте підключення.",
  moiTitre: "Мої дані", moiIntro: "Вони автоматично заповнюють інструменти сайту. Без облікового запису все залишається на пристрої; із необов’язковим обліковим записом ваші дані доступні всюди.",
  prenom: "Ім’я", naissance: "Дата народження", heure: "Час народження", heureInconnue: "Час невідомий",
  lieuNaissance: "Місце народження", lieuNaissanceTxt: "Для асцендента: вкажіть у формі на сайті (країна та місто).",
  lieuBouton: "Заповнити на сайті", langue: "Мова", enregistrer: "Зберегти", enregistre: "Збережено.",
  effacer: "Видалити мої дані", effacerConfirm: "Видалити ваші дані та вибране з цього пристрою?", oui: "Так", non: "Ні",
  favoris: "Вибране", aucunFavori: "Поки немає вибраного: угорі статті натисніть палець угору, щоб вподобати її, і вона з’явиться тут.",
  aPropos: "Про нас", aProposTxt: "AffectionPlus: сайт і застосунок безплатні, без нав’язливої реклами. Без облікового запису все залишається на пристрої; із необов’язковим обліковим записом ваші дані доступні всюди.",
  siteWeb: "Сайт affectionplus.com", newsletter: "Розсилка", confidentialite: "Конфіденційність",
  chargement: "Завантаження…", horsLigne: "Немає підключення. Для цієї сторінки потрібен інтернет.", reessayer: "Повторити",
  ouvrirNavigateur: "Відкрити в браузері", partager: "Поділитися", partagerPage: "Поділитися цією сторінкою", retour: "Назад", version: "Версія",
};

const mg: Textes = {
  accueil: "Fandraisana", astro: 'Astro', jeux: "Lalao", infos: "Torohay", moi: "Izaho",
  bonjour: "Salama", bonjourPrenom: "Salama %s", aujourdhui: "Anio",
  vosOutils: "Ny fitaovanao", jouer: "Milalao miaraka", commencerIci: "Aiza no hanombohana?",
  commencerIciTxt: "Fanontaniana vitsivitsy hanoroana anao ireo pejy mahakasika anao.", etapes: "Ny dingana amin’ny fiainan’ny mpifankatia", etapeRencontre: "Fihaonana", etapeMariage: "Fanambadiana", etapeFamille: "Fianakaviana", etapeDivorce: "Fisaraham-panambadiana",
  horoscopeDuJour: "Ny horoskopinao anio", horoscopeDuJourTxt: "Zodiaka, famantarana sinoa, ascendant: kajiana ho anao isan’andro.",
  questionDuJour: "Ny fanontaniana anio ho an’ny mpifankatia", questionDuJourTxt: "Fanontaniana iray hifampanontaniana sy fanamby kely.",
  compatTxt: "Fanampin’anarana roa, daty nahaterahana roa, famakiana fito.", jeu2Txt: "Valio, vinanio ny valin-tenin’ny ankilany, ary ampitahao.",
  themeTxt: "Toeran’ny planeta, ascendant, trano astrolojika.", bioTxt: "Ny tsingerinao telo anio sy mandritra ny telopolo andro.",
  sondagesTxt: "Ny hevitry ny mpamaky, mivantana.", quizTxt: "Kilalaon-tsaina, fitsapana, mpikajy.",
  astroTitre: "Astrolojia", astroIntro: "Kajiana eo amin’ny fitaovanao avokoa ny zava-drehetra avy amin’ny mombamomba anao.",
  jeuxTitre: "Lalao", jeuxIntro: "Milalao miaraka, mifampanontany fanontaniana iray isan’andro, mifidy ary mampitaha.",
  infosTitre: "Torohay", infosIntro: "Ny pejy rehetra ao amin’ny tranonkala: mpifankatia, fianakaviana, fahasalamana, firaisana ara-nofo, lalàna, firenena.",
  rechercher: "Hikaroka", recherchePlaceholder: "Hikaroka pejy…", aucunResultat: "Tsy misy valiny.",
  resultats: "Valiny", rubriques: "Sokajy", chargementIndex: "Mampiditra ny tondro…", indexIndispo: "Tsy azo ampiasaina ny tondro: hamarino ny fifandraisanao amin’ny internet.",
  moiTitre: "Ny mombamomba ahy", moiIntro: "Mameno mialoha ny fitaovan’ny tranonkala izy ireo. Raha tsy misy kaonty dia mijanona eo amin’ny fitaovana avokoa ny zava-drehetra; raha misy kaonty (tsy voatery) kosa dia manaraka anao ny mombamomba anao.",
  prenom: "Fanampin’anarana", naissance: "Daty nahaterahana", heure: "Ora nahaterahana", heureInconnue: "Tsy fantatra ny ora",
  lieuNaissance: "Toerana nahaterahana", lieuNaissanceTxt: "Ho an’ny ascendant: ampidiro ao amin’ny takelaky ny tranonkala (firenena sy tanàna).",
  lieuBouton: "Fenoy ao amin’ny tranonkala", langue: "Fiteny", enregistrer: "Tehirizo", enregistre: "Voatahiry.",
  effacer: "Fafao ny angon-drakitro", effacerConfirm: "Hofafana hiala amin’ity fitaovana ity ve ny mombamomba anao sy ny ankafizinao?", oui: "Eny", non: "Tsia",
  favoris: "Ankafizina", aucunFavori: "Tsy mbola misy ankafizina: eo ambonin’ny lahatsoratra iray, tsindrio ny ankihibe miakatra mba hankafizana azy dia hitambatra eto izany.",
  aPropos: "Mombamomba", aProposTxt: "AffectionPlus: maimaim-poana ny tranonkala sy ny fampiharana, ary tsy misy dokambarotra manelingelina. Raha tsy misy kaonty dia mijanona eo amin’ny fitaovana avokoa ny zava-drehetra; raha misy kaonty (tsy voatery) kosa dia manaraka anao ny mombamomba anao.",
  siteWeb: "Ny tranonkala affectionplus.com", newsletter: "Taratasy fampahalalana", confidentialite: "Tsiambaratelo",
  chargement: "Mampiditra…", horsLigne: "Tsy misy fifandraisana. Mila internet ity pejy ity.", reessayer: "Andramo indray",
  ouvrirNavigateur: "Sokafy ao amin’ny mpitety tranonkala", partager: "Zarao", partagerPage: "Zarao ity pejy ity", retour: "Hiverina", version: "Kinova",
};

export const TEXTES: Record<Langue, Textes> = { fr, en, de, es, it, pt, nl, pl, tr, uk, mg };

export function estLangue(x: unknown): x is Langue {
  return typeof x === 'string' && (LANGUES as readonly string[]).includes(x);
}

/** Langue de l'appareil si elle fait partie des onze, sinon l'anglais. */
export function langueAppareil(tags: string[]): Langue {
  for (const t of tags) {
    const code = String(t || '').slice(0, 2).toLowerCase();
    if (estLangue(code)) return code;
  }
  return 'en';
}

export function fmt(s: string, ...v: (string | number)[]): string {
  let i = 0;
  return s.replace(/%s/g, () => String(v[i++] ?? ''));
}
