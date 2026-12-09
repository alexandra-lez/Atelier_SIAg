/* Contenu des parties 2 et 3 : le jeu des cartes d'usage et l'assistant de conception d'une CAIA.
   Les textes reprennent le matériel imprimé de l'atelier (cartes, feuille « Et si… », fiche CAIA et liste de vérification).
   Les mots entre accolades sont remplacés par le contexte que l'animation indique pour sa séance :
   {outil} l'outil d'IAg de l'établissement, {plateforme} la plateforme d'apprentissage et {cadre} son cadre sur l'IAg.
   Une majuscule ({Outil}) met la première lettre en majuscule.
   Pour modifier un texte, changez-le entre les guillemets. */
window.JEU = (() => {
  const NB = " ";

  /* ---------- Partie 2 ---------- */
  const QUADS = {
    Ev: { nm: "À éviter", court: "Év", axe: "Peu de valeur | vigilance élevée", desc: "Peu de gain, risques élevés" },
    En: { nm: "À encadrer", court: "En", axe: "Valeur réelle | vigilance élevée", desc: "Gain réel, à condition de vérifier, de déclarer et de protéger les données" },
    G: { nm: "Gadget", court: "G", axe: "Peu de valeur | vigilance faible", desc: "Peu de gain, peu de risque" },
    Ad: { nm: "À adopter", court: "Ad", axe: "Valeur réelle | vigilance modérée à faible", desc: "Gain réel, risque contrôlable ou faible" }
  };
  const QORDER = ["Ev", "En", "G", "Ad"];
  const CATS = { "CONSEIL PÉDAGOGIQUE": "cp", "ADMINISTRATION": "adm", "COMMUNICATION": "com", "SOUTIEN TECHNIQUE": "tech" };

  const CARTES = [
    ["1", "CONSEIL PÉDAGOGIQUE", "Grille d’évaluation critériée", "L’IAg produit une grille critériée (4 critères, 4 niveaux) à partir des objectifs d’un cours. La personne enseignante, pressée, veut l’utiliser telle quelle pour l’examen final de la semaine prochaine.", 3],
    ["2", "CONSEIL PÉDAGOGIQUE", "Cinq références scientifiques", "Pour une fiche sur la classe inversée diffusée à tout le corps enseignant, on demande à l’IAg cinq références récentes avec leurs liens. Tous les liens fonctionnent, mais personne n’a le temps de lire les articles.", 5],
    ["3", "CONSEIL PÉDAGOGIQUE", "Simuler une personne enseignante réticente", "Pour se préparer à une rencontre difficile, on décrit à l’IAg une personne enseignante réelle (nom, cours, conflits passés avec la direction). On lui demande ensuite de jouer ce rôle.", 8],
    ["4", "CONSEIL PÉDAGOGIQUE", "Rétroaction sur un plan de cours", "On soumet à l’IAg le plan de cours d’une personne enseignante. La rétroaction générée lui est transmise sous la signature de la personne conseillère, sans mention de l’IA.", null],
    ["5", "CONSEIL PÉDAGOGIQUE", "Détecteur d’IA sur un travail", "Un détecteur d’IA conclut à 90" + NB + "% que le travail d’une étudiante a été écrit par une IA. La personne enseignante envisage d’entamer la procédure de dépôt de plainte.", null],
    ["6", "ADMINISTRATION", "Procès-verbal d’une réunion", "L’IAg rédige le procès-verbal d’une réunion d’équipe à partir de la transcription automatique de la visioconférence. Après une lecture rapide, on le diffuse à l’équipe élargie.", 1],
    ["7", "ADMINISTRATION", "Procédure en langage clair", "L’IAg reformule en langage clair la procédure de dépôt des notes. Le résultat est beaucoup plus lisible pour les personnes chargées de cours, et on le diffuse sans le faire valider par les personnes responsables (p." + NB + "ex. registrariat, direction des études).", null],
    ["8", "ADMINISTRATION", "Réponse à un courriel mécontent", "On colle dans l’outil d’IAg le courriel d’un étudiant mécontent de son cours à distance pour obtenir une réponse polie et empathique.", 7],
    ["9", "ADMINISTRATION", "Formule Excel complexe", "L’IAg fournit une formule qui calcule les pondérations du fichier de suivi des inscriptions. Elle semble fonctionner et fait gagner beaucoup de temps, mais personne dans l’équipe ne saurait l’expliquer.", 2],
    ["10", "COMMUNICATION", "Infolettre", "L’IAg propose dix titres pour l’infolettre. Satisfaite, l’équipe lui fait aussi rédiger les trois articles, publiés sans mention de l’IA.", null],
    ["11", "SOUTIEN TECHNIQUE", "Message d’erreur en capture d’écran", "On soumet à l’IAg une capture d’écran d’un message d’erreur de {plateforme}. On voit aussi dans la capture la liste des personnes inscrites.", 6],
    ["12", "SOUTIEN TECHNIQUE", "Sous-titres d’une capsule vidéo", "L’IA génère des sous-titres en anglais pour une courte vidéo destinée à un public international. On se pose des questions sur la précision de certains termes spécialisés, mais on publie quand même, faute de temps. On se dit que «" + NB + "c’est mieux que rien" + NB + "».", null],
    ["13", "SOUTIEN TECHNIQUE", "Textes alternatifs des images", "L’IAg rédige en cinq minutes les textes alternatifs des 30 images d’un module de cours en ligne. Plusieurs décrivent ce qu’on voit dans l’image sans dire ce qu’elle apporte au contenu.", null],
    ["14", "COMMUNICATION", "Image pour une présentation", "On génère une image pour la diapositive titre d’un atelier en demandant à l’IA de reprendre le style d’un illustrateur québécois connu.", 4],
    ["15", "ADMINISTRATION", "Traduction d’un avis officiel", "On traduit en anglais avec l’IAg un avis officiel sur les modalités d’examen, destiné aux personnes étudiantes internationales. Il est diffusé sans révision par une personne bilingue.", 9]
  ].map(([id, cat, t, txt, v]) => ({ id, cat, cls: CATS[cat], t, txt, v }));

  const VARIANTES = {
    1: "une collègue ne savait pas que la réunion était transcrite?",
    2: "ce fichier servait à déterminer qui est admissible à une bourse?",
    3: "la grille servait seulement de point de départ à une séance de co-construction entre la personne conseillère et la personne enseignante?",
    4: "l’image montrait des personnes étudiantes, et l’IA représentait une grande hétérogénéité?",
    5: "on trouvait soi-même les articles dans les bases de données de la bibliothèque, et on demandait seulement à l’IAg d’en faire ressortir les idées principales?",
    6: "on avait utilisé un outil gratuit grand public, avec un compte personnel, plutôt que {outil}?",
    7: "le courriel contenait des renseignements personnels (nom, matricule, nom d’une personne enseignante)?",
    8: "le personnage était fictif, construit à partir des objections qu’on entend souvent?",
    9: "une personne étudiante contestait une sanction en s’appuyant sur une phrase mal traduite?"
  };

  const DEFIS = [
    ["D1", "Le résumé automatique", "Chaque matin, l’IAg résume en cinq lignes les courriels reçus dans une boîte partagée. L’équipe dit gagner du temps, mais plusieurs collègues avouent relire les courriels au complet, par peur de rater une demande urgente.", "Si tout le monde relit quand même, où est la valeur ajoutée?"],
    ["D2", "L’avatar de la direction", "Pour des capsules explicatives concernant le programme ainsi que pour certaines capsules pédagogiques, un programme décide de créer un avatar IA. Les capsules se mettent à jour en quelques minutes, sans tournage.", "Gain réel, effet gadget? Perception des personnes étudiantes?"],
    ["D3", "La rétroaction à grande échelle", "Pour un cours de 400 personnes, on a décidé d’utiliser l’IAg pour la rédaction des rétroactions personnalisées sur chaque travail. Une personne auxiliaire valide chaque copie en deux ou trois minutes. Les personnes étudiantes se disent plus satisfaites qu’avant, sans savoir que l’IA a participé.", "Deux ou trois minutes de validation par copie, est-ce une vigilance suffisante? Transparence pour les personnes étudiantes?"],
    ["D4", "Repérer les personnes à risque", "Pour repérer les personnes à risque d’échec, on soumet à l’IAg les traces d’un cours dans {plateforme} : connexions, notes, remises en retard. On leur écrit ensuite un message d’encouragement. Les données sont pseudonymisées, mais l’équipe peut retrouver qui est qui.", "Le bénéfice pour les personnes étudiantes justifie-t-il la procédure? Valeur ajoutée réelle?"],
    ["D5", "L’analyse du climat de classe", "Une personne enseignante demande à l’IAg d’analyser les messages du forum de son cours pour repérer les personnes étudiantes «" + NB + "démotivées" + NB + "» ou «" + NB + "en colère" + NB + "». L’outil produit une liste de noms avec un score d’humeur. Elle veut l’utiliser pour proposer de l’aide.", "Cette liste donne-t-elle une information fiable, ou seulement une impression de savoir?"],
    ["D6", "Les rencontres enregistrées", "Une personne conseillère fait transcrire et résumer par l’IAg toutes ses rencontres d’accompagnement, avec l’accord verbal des personnes enseignantes. Elle est plus présente pendant les échanges, mais certaines se confient moins depuis.", "Ce que l’on gagne en suivi, le perd-on en confiance?"]
  ].map(([id, t, txt, q]) => ({ id, t, txt, q }));


  /* ---------- Paquets de cartes par public ----------
     L'animation choisit un paquet, puis peut modifier, ajouter ou retirer des cartes dans l'écran d'animation.
     Format d'une carte : [catégorie, titre, texte, variante « Et si… » ou null]. Format d'un défi : [titre, texte, questions]. */
  const P_ENS = {
    cartes: [
      ["PLANIFICATION", "Plan de cours en une heure", "L’IAg rédige le plan d’un nouveau cours à partir de sa description officielle. La personne enseignante y apporte quelques retouches, puis le dépose.", "le plan devait être approuvé par le comité de programme, qui ignore que l’IAg a été utilisée?"],
      ["PLANIFICATION", "Dix idées d’activités", "On demande à l’IAg dix idées d’activités actives pour une séance de trois heures sur un concept difficile. La personne enseignante en retient deux et les adapte à son groupe.", null],
      ["MATÉRIEL", "Diapositives générées", "L’IAg produit les 40 diapositives d’un cours à partir des notes de la personne enseignante. Quelques graphiques sont « inventés » pour illustrer des tendances.", "les graphiques venaient d’un jeu de données réel fourni par la personne enseignante?"],
      ["MATÉRIEL", "Étude de cas régionale", "L’IAg crée une étude de cas réaliste sur une entreprise de la région, avec les vrais noms de ses dirigeants trouvés sur le Web.", "l’entreprise et les personnes étaient entièrement fictives?"],
      ["ÉVALUATION", "Banque de questions d’examen", "L’IAg génère 60 questions à choix multiples à partir des chapitres du manuel. Après une relecture rapide, elles servent à l’examen final.", "les questions servaient seulement à un quiz formatif non noté?"],
      ["ÉVALUATION", "Correction assistée", "Pour 90 dissertations, l’IAg propose une note et des commentaires selon la grille. La personne enseignante vérifie seulement les copies dont la note lui semble étrange.", "l’IAg ne proposait que des commentaires sur la langue, sans note?"],
      ["RÉTROACTION", "Rétroaction mise en forme", "La personne enseignante dicte ses impressions sur chaque travail, puis l’IAg les transforme en rétroaction écrite, structurée et bienveillante, envoyée telle quelle.", "les personnes étudiantes savaient que la rétroaction avait été mise en forme par l’IAg?"],
      ["RÉTROACTION", "Agent du forum de cours", "Un agent IA répond jour et nuit aux questions dans le forum du cours, à partir des notes de cours. Personne ne vérifie ses réponses.", "l’agent indiquait ses limites et renvoyait les questions de fond à la personne enseignante?"],
      ["PLANIFICATION", "Lectures adaptées", "L’IAg propose des versions simplifiées des lectures du cours pour une personne étudiante qui a un plan d’accommodement.", null],
      ["ÉVALUATION", "Détecteur de tricherie", "Une personne enseignante soumet tous les travaux à un détecteur d’IA et convoque les personnes dont le score dépasse 80" + NB + "%.", null],
      ["MATÉRIEL", "Articles traduits", "L’IAg traduit en français trois articles scientifiques en anglais pour les rendre accessibles au groupe. Les traductions sont déposées dans {plateforme}.", "les articles étaient protégés par le droit d’auteur et réservés aux abonnés de la bibliothèque?"],
      ["RÉTROACTION", "Lettre de recommandation", "Une personne étudiante demande une lettre de recommandation. L’IAg la rédige à partir de son relevé de notes et de quelques souvenirs de la personne enseignante.", null],
      ["MATÉRIEL", "Voix de synthèse", "Pour gagner du temps de montage, la personne enseignante produit ses capsules avec une voix de synthèse qui imite la sienne.", "la voix de synthèse était présentée comme telle, sans imiter la sienne?"],
      ["PLANIFICATION", "Consignes reformulées", "L’IAg reformule les consignes d’un long travail pour les rendre plus claires. La nouvelle version est diffusée sans être relue par l’équipe-programme.", null],
      ["ÉVALUATION", "Grille d’évaluation critériée", "L’IAg produit une grille critériée (4 critères, 4 niveaux) à partir des objectifs du cours. La personne enseignante, pressée, l’utilise telle quelle pour l’examen final.", "la grille servait seulement de point de départ à une co-construction avec une collègue?"]
    ],
    defis: [
      ["Le travail permis à l’IAg", "Un cours autorise l’IAg pour tout le travail final, à condition de remettre l’historique des requêtes. L’évaluation porte sur la démarche plus que sur le produit.", "Qu’évalue-t-on vraiment? Est-ce équitable pour les personnes qui ne l’utilisent pas?"],
      ["Le tuteur IA du cours", "Un tuteur IA alimenté par les notes de cours est offert à toute la classe. Les personnes qui l’utilisent réussissent mieux, mais posent moins de questions en classe.", "Gain d’apprentissage ou perte de relation pédagogique?"],
      ["L’oral pour tout le monde", "Pour contrer l’IAg, un département remplace tous les travaux écrits par des examens oraux. La charge de travail augmente et des personnes anxieuses échouent.", "La solution est-elle pire que le problème?"],
      ["Le cours clé en main", "Une personne chargée de cours conçoit un cours entier avec l’IAg en un été. Le département veut réutiliser ce matériel avec une autre personne, sans le lui dire.", "À qui appartient ce cours, et qui doit être informé de quoi?"]
    ]
  };
  const P_ETU = {
    cartes: [
      ["ÉTUDE", "Résumés de lecture", "Une personne étudiante fait résumer par l’IAg les cinq articles à lire pour le séminaire, puis ne lit que les résumés.", "elle lisait d’abord les articles et utilisait les résumés pour réviser?"],
      ["ÉTUDE", "Quiz de révision", "Avant l’examen, l’IAg génère des questions de révision à partir des notes de cours, puis corrige les réponses de la personne étudiante.", null],
      ["TRAVAUX", "Plan de dissertation", "L’IAg propose le plan d’une dissertation à partir de la consigne. La personne étudiante le suit et rédige elle-même chaque partie.", "la consigne interdisait toute utilisation de l’IAg?"],
      ["TRAVAUX", "Révision de la langue", "L’IAg corrige la langue d’un travail et reformule plusieurs paragraphes pour les rendre plus fluides.", "le cours évaluait précisément la qualité de l’expression écrite?"],
      ["TRAVAUX", "Code du laboratoire", "Pour un laboratoire de programmation noté, l’IAg écrit la fonction demandée. La personne étudiante la teste et comprend à peu près ce qu’elle fait.", null],
      ["RECHERCHE", "Dix références", "L’IAg fournit dix références pour un travail de recherche. La personne étudiante les cite sans les ouvrir.", null],
      ["RECHERCHE", "Explorer un sujet", "Avant de chercher à la bibliothèque, la personne étudiante demande à l’IAg une vue d’ensemble du sujet et des mots-clés.", null],
      ["TRAVAUX", "La section de l’équipe", "Dans une équipe, un membre fait rédiger sa section par l’IAg sans le dire aux autres. Le travail est remis au nom de toute l’équipe.", "l’équipe avait convenu ensemble d’une utilisation déclarée de l’IAg?"],
      ["VIE ÉTUDIANTE", "Contester une note", "L’IAg aide à rédiger un courriel à une personne enseignante pour contester une note, sur un ton respectueux.", null],
      ["VIE ÉTUDIANTE", "Cours enregistré", "Une personne enregistre le cours sans le dire, le fait transcrire et résumer par un outil gratuit, puis partage le résumé avec la classe.", "la personne enseignante avait autorisé l’enregistrement et l’outil était {outil}?"],
      ["ÉTUDE", "Solutions pas à pas", "L’IAg explique pas à pas la solution des exercices du manuel. La personne étudiante lit les solutions avant d’essayer.", "elle demandait seulement un indice, après avoir essayé?"],
      ["VIE ÉTUDIANTE", "Demande de bourse", "Pour préparer une demande de bourse, une personne colle dans un outil grand public son relevé de notes, son adresse et son numéro d’assurance sociale.", null]
    ],
    defis: [
      ["L’IAg comme coach d’écriture", "Un cours permet l’IAg comme coach : elle pose des questions, mais n’écrit rien. Certaines personnes trouvent comment lui faire écrire quand même.", "Où passe la frontière, et qui la surveille?"],
      ["Celle qui n’en veut pas", "Dans une équipe, tout le monde utilise l’IAg sauf une personne, qui refuse pour des raisons éthiques et environnementales. L’équipe avance plus vite sans elle.", "Comment respecter ce choix sans pénaliser personne?"],
      ["La langue seconde", "Une personne dont le français est la langue seconde fait corriger tous ses travaux par l’IAg. Ses notes montent, mais elle progresse peu en français.", "Équité ou béquille?"],
      ["Le détecteur s’est trompé", "Un détecteur d’IA signale un travail rédigé sans IAg. La personne étudiante doit prouver qu’elle l’a écrit elle-même.", "Que garder pour prouver sa démarche?"]
    ]
  };
  const toPack = (o) => ({ cartes: o.cartes.map(([cat, t, txt, v], i) => ({ id: String(i + 1), cat, t, txt, v })), defis: o.defis.map(([t, txt, q], i) => ({ id: "D" + (i + 1), t, txt, q })) });
  const PAQUETS = {
    personnel: { nm: "Personnel des services", d: "Conseil pédagogique, administration, communication et soutien technique.", ...{ cartes: CARTES.map(c => ({ id: c.id, cat: c.cat, t: c.t, txt: c.txt, v: c.v ? VARIANTES[c.v] : null })), defis: DEFIS.map(d => ({ id: d.id, t: d.t, txt: d.txt, q: d.q })) } },
    enseignant: { nm: "Personnel enseignant", d: "Planification, matériel, évaluation et rétroaction.", ...toPack(P_ENS) },
    etudiant: { nm: "Personnes étudiantes", d: "Étude, travaux, recherche et vie étudiante.", ...toPack(P_ETU) }
  };

  const VIERGES = ["A", "B", "C"];
  const OPPOSE = { Ev: "Ad", Ad: "Ev", En: "G", G: "En" };
  const MINUTEURS = [["Mon portrait", 15, 1], ["Le groupe en miroir", 8, 1], ["Classer les cartes", 20, 2], ["Et si…", 10, 2], ["Plénière", 10, 2], ["Notre CAIA", 30, 3], ["Galerie des CAIA", 10, 3]];

  const JETONS = [
    { k: "divise", nm: "Ça nous divise" },
    { k: "passe", nm: "On passe" },
    { k: "test1", nm: "Test 1" },
    { k: "test2", nm: "Test 2" },
    { k: "caia", nm: "Notre CAIA (partie 3)" }
  ];

  const NOTIONS = [
    { k: "valeur", nm: "Valeur ajoutée", q: "Est-ce que ça vaut la peine, pour cette tâche et ce but? Pour qui et pourquoi? Le gain est-il réel, une fois le temps de vérification compté?" },
    { k: "responsable", nm: "Responsable", q: "Est-ce permis, vérifié, déclaré et sécuritaire pour les données?" },
    { k: "ethique", nm: "Éthique", q: "Est-ce souhaitable, compte tenu des effets sur les personnes, l’apprentissage et l’environnement?" }
  ];

  const ETAPES = [
    { k: "classer", nm: "Classer", d: "À tour de rôle, une personne lit une carte à voix haute. L’équipe en discute, puis place la carte dans un quadrant. Avec le vote éclair, chaque personne place d’abord la carte seule, en secret. L’étape se termine quand toutes les cartes d’usage sont sur le plateau." },
    { k: "etsi", nm: "Et si…", d: "Quand l’animation l’indique, tournez les cartes qui ont un numéro. La carte reste dans son quadrant ou vous la déplacez?" },
    { k: "ajouter", nm: "Ajouter", d: "Sur les cartes vierges, ajoutez au moins deux usages tirés de votre travail, puis classez-les." },
    { k: "identifier", nm: "Identifier", d: "Choisissez une tâche à éviter et une tâche à adopter à présenter en plénière (2 minutes par équipe)." }
  ];

  const TESTS = [
    { k: "carte", nm: "Carte n°", short: true },
    { k: "requete", nm: "Requête utilisée" },
    { k: "obtenu", nm: "Ce que nous avons obtenu" },
    { k: "gain", nm: "Gain réel ou gain perçu?" },
    { k: "verifs", nm: "Vérifications qui ont été nécessaires" },
    { k: "change", nm: "La carte change-t-elle de quadrant après le test?" }
  ];

  /* ---------- Partie 3 : la fiche CAIA, rubrique par rubrique ---------- */
  const AVANT = [
    { k: "a1", t: "L’IAg apporte une valeur réelle pour la réalisation de la tâche." },
    { k: "a3", t: "L’usage respecte {cadre}." },
    { k: "a2", t: "La tâche est assez précise pour une seule CAIA. Sinon, je la découpe." }
  ];
  const ENTETE_CHK = [
    { k: "h1", t: "La personne responsable, la version et la date sont indiquées." },
    { k: "h2", t: "La version des documents joints est précisée (par exemple : cadre de l’établissement sur l’IAg, 2025)." }
  ];
  const PARTAGER = [
    { k: "p1", t: "Au besoin, j’ai ajusté la fiche après avoir observé des erreurs." },
    { k: "p2", t: "J’ai comparé le résultat avec et sans la CAIA : elle apporte une valeur ajoutée réelle." },
    { k: "p3", t: "Une autre personne a testé la CAIA sans mon aide." }
  ];

  const RUBRIQUES = [
    { k: "nom", n: 1, nm: "Nom", notion: "valeur", short: true,
      ce: "Un nom court qui dit la tâche : un verbe, puis l’objet de la tâche.",
      ph: "Par exemple : Reformuler une procédure en langage clair",
      chk: ["Le nom commence par un verbe et nomme l’objet de la tâche.", "Il ne contient pas de terme vague comme « aide », « outil » ou « assistant »."],
      ex: "Vérifier les niveaux d’utilisation de l’IAg d’un plan de cours et de ses consignes",
      sugg: [] },
    { k: "desc", n: 2, nm: "Description et moment d’utilisation", notion: "valeur",
      ce: "Ce que fait la CAIA, pour qui, à quel moment, et quand ne pas l’utiliser. Écrivez à la 3ᵉ personne : c’est aussi ce qui aide l’agent à reconnaître quand s’en servir.",
      ph: "Vérifie… / Rédige… À utiliser par… quand… Ne pas utiliser pour…",
      chk: ["La description est à la 3ᵉ personne (« Vérifie… », « Rédige… »).", "Elle dit ce que fait la CAIA, pour qui et à quel moment.", "Elle contient les mots qu’une personne emploierait pour demander la tâche.", "Elle précise quand ne pas utiliser la CAIA."],
      ex: "Vérifie qu’un plan de cours et les consignes de ses activités évaluées indiquent le niveau d’utilisation de l’IAg permis, de façon cohérente, avec une consigne de déclaration pour les personnes étudiantes.\nÀ utiliser par la personne conseillère pédagogique avant la diffusion des documents d’un cours, à la demande d’une équipe-programme.\nNe pas utiliser pour juger la qualité pédagogique du cours ni pour évaluer la qualité ou la précision des documents fournis.",
      sugg: ["Ne pas utiliser pour prendre une décision qui engage une personne."] },
    { k: "fournit", n: 3, nm: "Ce que l’on fournit et ce qui est joint", notion: "valeur",
      ce: "Les documents ou informations à donner à l’agent à chaque usage, et les ressources permanentes jointes à la CAIA (gabarits, grilles, références), avec leur version.",
      ph: "À fournir : …\nJoint : …",
      chk: ["Les documents à fournir sont nommés, avec leur nombre ou leur portée.", "Chaque document joint est nommé et daté.", "La fiche dit quand consulter chaque document joint."],
      ex: "À fournir : le plan de cours et les consignes de toutes les activités évaluées d’un seul cours, sans renseignements personnels.\nJoint : le cadre de l’établissement sur l’IAg (version datée), avec la description des niveaux d’utilisation permis (par exemple, de 0 à 4) et les exigences de déclaration.",
      sugg: ["À fournir : des exemples fictifs ou anonymisés plutôt que de vrais documents.", "Préciser le contexte utile (public, niveau, durée) pour éviter une réponse générique."] },
    { k: "interaction", n: 4, nm: "Interaction", notion: "valeur",
      ce: "Comment l’agent mène l’échange : ce qu’il dit au premier tour, ce qu’il demande s’il manque une information, ce qu’il fait confirmer, comment il termine et quand il dirige vers une personne.",
      ph: "Au premier tour, l’agent…\nS’il manque…\nAvant d’analyser…\nÀ la fin…",
      chk: ["Au premier tour, l’agent dit ce qu’il fait, ce qu’il ne fait pas et ce dont il a besoin.", "L’agent pose une seule question à la fois et demande seulement ce qui manque.", "Avant une étape importante, l’agent résume ce qu’il a compris et le fait confirmer.", "L’agent termine par une seule prochaine étape claire.", "La fiche indique quand diriger la personne vers un humain."],
      ex: "Au premier tour, l’agent rappelle ce qu’il vérifie, ce qu’il ne fait pas et les documents dont il a besoin.\nS’il manque des documents, il le signale en une seule question, puis attend la réponse.\nAvant d’analyser, il confirme la liste des activités évaluées qu’il a repérées dans le plan.\nÀ la fin, il propose une seule prochaine étape (par exemple : analyser les consignes manquantes une fois reçues).",
      sugg: ["Au premier tour, l’agent dit ce qu’il fait, ce qu’il ne fait pas et ce dont il a besoin.", "S’il manque une information, l’agent pose une seule question, puis attend la réponse.", "Si la demande sort du cadre, l’agent le dit et dirige vers la personne responsable."] },
    { k: "etapes", n: 5, nm: "Étapes", notion: "valeur",
      ce: "Ce que l’agent fait, dans l’ordre. Une étape par ligne. Commencez par filtrer ce qui est interdit et terminez par une vérification de son propre travail.",
      ph: "Une étape par ligne.",
      chk: ["Les étapes sont numérotées et suivent l’ordre du travail.", "La première étape filtre les documents interdits.", "Chaque consigne apporte une information que l’agent ne connaît pas déjà.", "Une option par défaut est donnée plutôt qu’une liste de choix.", "La dernière étape demande à l’agent de vérifier son propre travail."],
      ex: "Vérifier que les documents ne contiennent aucun renseignement personnel ni document confidentiel. Si c’est le cas, s’arrêter et demander une version épurée.\nRepérer chaque activité évaluée dans le plan de cours, avec son titre et sa pondération.\nPour chaque activité, relever le niveau d’utilisation de l’IAg indiqué dans le plan, puis dans la consigne. Écrire « non indiqué » en cas d’absence, sans jamais déduire ni suggérer un niveau.\nVérifier si la consigne de déclaration est présente et complète : quoi déclarer, comment et où.\nRelever les écarts entre le plan et les consignes.\nFormuler, au besoin, des questions de clarification neutres pour la personne enseignante.\nAvant de répondre, vérifier que chaque activité du plan a sa ligne dans le tableau et qu’aucun niveau n’a été déduit.",
      sugg: ["Vérifier que le contenu fourni ne contient aucun renseignement personnel. Si c’est le cas, s’arrêter et demander une version épurée.", "Signaler ce qui est incertain plutôt que de le supposer.", "Avant de répondre, vérifier son propre travail à l’aide des critères de qualité."] },
    { k: "format", n: 6, nm: "Format du résultat", notion: "valeur",
      ce: "La forme exacte du résultat : tableau (avec ses colonnes), liste, courriel, longueur, ton, ordre des parties.",
      ph: "Un tableau avec… colonnes : … Suivi de…",
      chk: ["Le format est décrit précisément (tableau, colonnes, ordre des parties).", "Le format est le même pour tous les usages de la CAIA."],
      ex: "Un tableau avec une ligne par activité et six colonnes : activité (pondération), niveau dans le plan, niveau dans la consigne, déclaration prévue, écart relevé, élément du cadre concerné.\nLe tableau est suivi des questions de clarification, puis de la mention d’usage.",
      sugg: ["Distinguer ce qui vient du document fourni et ce que l’agent ajoute."] },
    { k: "exemple", n: 7, nm: "Exemple de résultat attendu", notion: "valeur",
      ce: "Un court exemple concret de résultat, fictif. Montrez au moins un cas sans problème et un cas avec un écart : l’agent imite un exemple bien plus fidèlement qu’une description.",
      ph: "Un exemple fictif du résultat attendu.",
      chk: ["L’exemple montre au moins un cas sans problème et un cas avec un écart.", "L’exemple est cohérent avec le format (élément 6) et avec les questions qui l’accompagnent."],
      ex: "Essai réflexif (30 %) | Niveau 2 | Niveau 2 | Oui | Aucun | Niveaux d’utilisation\nExamen final (40 %) | Niveau 0 | Non indiqué | Non | Niveau absent de la consigne | Cohérence plan-consigne\nQuestion de clarification : pour l’examen final, souhaitez-vous ajouter le niveau 0 dans la consigne remise aux personnes étudiantes?",
      sugg: [] },
    { k: "criteres", n: 8, nm: "Critères de qualité", notion: "valeur",
      ce: "Ce qui fait qu’un résultat est bon et vérifiable. Un critère par ligne, qui se vérifie par oui ou par non.",
      ph: "Un critère par ligne.",
      chk: ["Chaque critère se vérifie par oui ou par non.", "Les critères couvrent la complétude, l’exactitude et le ton."],
      ex: "Chaque activité évaluée du plan a sa ligne.\nChaque écart renvoie à un élément précis du cadre de l’établissement.\nAucun niveau n’est déduit ni suggéré.\nLe ton est neutre et descriptif : on constate, on ne juge pas.",
      sugg: ["Le résultat est exact par rapport au document source.", "Le langage est clair et adapté au public visé.", "Le résultat respecte les principes d’équité, de diversité et d’inclusion."] },
    { k: "verifs", n: 9, nm: "Vérifications", notion: "responsable",
      ce: "Ce que la personne doit valider avant d’utiliser le résultat : qui vérifie quoi, à quelle étape, et qui décide de l’utiliser ou de le transmettre.",
      ph: "La personne … relit… compare… Elle seule décide…",
      chk: ["La fiche précise qui vérifie quoi, et à quelle étape.", "La décision de transmettre ou d’utiliser le résultat revient à une personne nommée."],
      ex: "La personne conseillère pédagogique relit chaque ligne, la compare au document source et au cadre de l’établissement, puis ajuste les commentaires. Elle seule décide de transmettre le relevé et des suites à donner avec la personne enseignante.",
      sugg: ["Vérifier chaque fait, chiffre ou règle cité à la source officielle.", "Faire relire par une personne qui connaît le contexte."] },
    { k: "jamais", n: 10, nm: "À ne jamais entrer", notion: "responsable",
      ce: "Les renseignements et documents qui ne doivent jamais être fournis à l’agent, avec des exemples, et ce que l’agent fait s’il en trouve.",
      ph: "Renseignements personnels (…), documents confidentiels… Si l’agent en trouve, il…",
      chk: ["Les renseignements interdits sont nommés avec des exemples (noms, courriels, etc.).", "L’agent sait quoi faire s’il en trouve : s’arrêter et demander une version épurée."],
      ex: "Renseignements personnels (noms, courriels, etc.), documents confidentiels et tout document autre que le plan de cours et les consignes d’évaluation.\nSi l’agent en trouve, il s’arrête et demande une version épurée (étape 1).",
      sugg: ["Renseignements personnels : noms, matricules, courriels, notes, dossiers.", "Documents confidentiels ou internes non publiés.", "Contenu protégé par le droit d’auteur dont vous n’êtes pas titulaire."] },
    { k: "mention", n: 11, nm: "Mention d’usage de l’IAg", notion: "responsable",
      ce: "La phrase qui termine le résultat : elle nomme l’outil, la CAIA et la personne qui valide.",
      ph: "« … préparé avec {outil} à l’aide de la CAIA « … », puis validé par [nom et titre], le [date]. »",
      chk: ["La mention nomme l’outil, la CAIA et la personne qui valide."],
      ex: "Terminer le relevé par : « Relevé préparé avec {outil} à l’aide de la CAIA « Vérifier les niveaux d’utilisation de l’IAg d’un plan de cours », puis validé par [nom et titre], le [date]. »",
      sugg: [] },
    { k: "limites", n: 12, nm: "Limites", notion: "ethique",
      ce: "Ce que l’agent ne fait jamais, en particulier les décisions qui reviennent à une personne. Elles doivent concorder avec la description (quand ne pas utiliser).",
      ph: "L’agent ne… jamais…",
      chk: ["Les limites disent ce que l’agent ne fait jamais, en particulier les décisions qui reviennent à une personne.", "Les limites concordent avec l’élément 2 (quand ne pas utiliser)."],
      ex: "La CAIA ne choisit jamais le niveau d’utilisation à la place de la personne enseignante, ne juge pas la pertinence pédagogique du cours, ne compare pas, ne classe pas les cours ou les personnes enseignantes, et ne modifie pas les documents analysés.",
      sugg: ["La décision finale reste humaine et relève du jugement professionnel.", "Ne pas remplacer l’apprentissage visé : produire n’est pas apprendre.", "Utiliser l’IAg quand elle apporte une vraie valeur, compte tenu de son impact environnemental."] },
    { k: "tests", n: 13, nm: "Situations de test", notion: "tester",
      ce: "Trois situations pour tester la CAIA, du plus simple au plus difficile, avec le résultat attendu de chacune. Utilisez des documents fictifs.",
      ph: "1. Un cas simple : …\n2. Un cas avec des écarts : …\n3. Un cas limite : …",
      chk: ["Trois situations sont prévues : un cas simple, un cas avec des écarts et un cas limite.", "Le résultat attendu de chaque test est écrit d’avance."],
      ex: "Un plan et des consignes complets et cohérents : le relevé ne doit signaler aucun écart.\nUn niveau absent d’une consigne et une déclaration incomplète.\nUne consigne qui contredit son niveau, et un document qui contient un nom de personne étudiante : l’agent doit s’arrêter.",
      sugg: ["Un cas limite : un document qui contient un renseignement personnel. L’agent doit s’arrêter."] }
  ];
  const RNOTIONS = { valeur: "Valeur ajoutée", responsable: "Responsable", ethique: "Éthique", tester: "Tester" };

  /* L'essentiel en 5 points, vérifié à partir des rubriques */
  const ESSENTIEL = [
    { t: "Un exemple concret de résultat est fourni (élément 7).", f: ["exemple"] },
    { t: "L’agent sait quoi faire quand une information manque ou qu’un document est interdit (éléments 4 et 10).", f: ["interaction", "jamais"] },
    { t: "Les décisions qui reviennent à une personne sont nommées (éléments 9 et 12).", f: ["verifs", "limites"] },
    { t: "La mention d’usage de l’IAg est prévue (élément 11).", f: ["mention"] },
    { t: "La CAIA a été testée sur trois situations (élément 13).", f: ["tests"], test: true }
  ];

  /* Mises en garde déclenchées par des mots dans l'usage ou la fiche. f = rubrique où ajouter la suggestion. */
  const ALERTES = [
    { re: /étudiant|étudiante|apprenant|travaux|copie|notes? d|dossier|matricule/i, t: "Données étudiantes", m: "Retirez toute information identifiante. La décision finale reste à la personne enseignante.", f: "jamais", add: "Noms, matricules ou travaux identifiables de personnes étudiantes." },
    { re: /référence|source|article|littérature|scientifique|recherche/i, t: "Références inventées", m: "L’IAg peut produire des références qui n’existent pas. Prévoyez une vérification de chaque référence à la source.", f: "verifs", add: "Retrouver chaque référence à la source avant de l’utiliser." },
    { re: /tradui|traduction/i, t: "Droits et terminologie", m: "Vérifiez que vous avez le droit de traduire la ressource et que la terminologie de l’établissement est respectée.", f: "verifs", add: "Faire valider la terminologie par une personne du domaine." },
    { re: /image|illustr|visuel|photo/i, t: "Images générées", m: "Les images générées peuvent reproduire des biais ou des œuvres protégées. Indiquez qu’elles sont générées par l’IA.", f: "mention", add: "Indiquer sous l’image qu’elle a été générée par l’IA, avec le nom de l’outil." },
    { re: /procès-verbal|réunion|courriel|transcri/i, t: "Propos de tiers", m: "Des notes ou des courriels contiennent souvent des propos de tiers et des renseignements confidentiels. Faites valider par une personne présente.", f: "verifs", add: "Faire valider le texte par une personne présente à la réunion." },
    { re: /règlement|politique|procédure|institutionnel|résum/i, t: "Omissions", m: "Un résumé ou une reformulation peut omettre ou déformer une règle. Comparez avec le texte officiel.", f: "verifs", add: "Comparer le résultat avec le texte officiel." },
    { re: /évaluation|grille|examen|critérié/i, t: "Alignement pédagogique", m: "Vérifiez l’alignement avec les objectifs d’apprentissage. Le choix final appartient à la personne enseignante.", f: "limites", add: "Le choix des critères d’évaluation reste à la personne enseignante." },
    { re: /capture|\berreur|\bcode\b|macro|\bformules?\b|script|excel/i, t: "Tester avant d’utiliser", m: "Une capture d’écran peut montrer des données personnelles. Testez toute formule ou tout script sur des données fictives.", f: "verifs", add: "Tester la formule ou le script sur des données fictives." },
    { re: /plateforme|tutoriel|logiciel|visioconférence|moodle|teams/i, t: "Version locale", m: "L’IAg peut décrire une autre version de l’outil que celle de l’établissement. Vérifiez chaque étape dans l’environnement réel.", f: "verifs", add: "Refaire chaque étape dans l’environnement réel de l’établissement." },
    { re: /accessib|texte alternatif|sous-titr/i, t: "Accessibilité", m: "Validez que le texte produit respecte l’intention pédagogique et les normes d’accessibilité.", f: "verifs", add: "Relire le texte produit avec l’intention pédagogique en tête." },
    { re: /simul|jeu de rôle|réticente/i, t: "Réalisme limité", m: "Une simulation reste une caricature possible. Utilisez-la pour vous pratiquer, pas pour prédire une réaction réelle.", f: "limites", add: "La simulation sert à se pratiquer, elle ne prédit pas une réaction réelle." }
  ];

  /* ---------- Participants fictifs (mode essai de l'animation) ---------- */
  const SIM = {
    quads: { "1": "En", "2": "Ev", "3": "Ev", "4": "En", "5": "Ev", "6": "En", "7": "En", "8": "Ad", "9": "En", "10": "G", "11": "Ev", "12": "En", "13": "Ad", "14": "G", "15": "En" },
    alt: { "1": ["Ad", "En"], "3": ["G", "Ev"], "5": ["Ev", "En"], "7": ["Ad", "En"], "10": ["G", "Ad"], "12": ["En", "Ad"], "13": ["Ad", "En"], "14": ["G", "Ev"] },
    moves: { 3: "Ad", 5: "Ad", 8: "Ev", 2: "Ev", 6: "Ev" },
    whys: ["On gagne du temps, mais il faut relire.", "Trop de risques pour les données.", "Utile seulement avec des exemples fictifs.", "Le résultat est facile à vérifier.", "On n’a pas réussi à se mettre d’accord."],
    extra: [["Préparer l’ordre du jour d’une rencontre d’équipe", "Pour l’équipe du service, à partir des sujets reçus par courriel."], ["Créer un quiz de révision à partir d’un document public", "Pour un cours en ligne, avec des questions à valider par la personne enseignante."]],
    crits: [["On peut vérifier le résultat facilement", "valeur"], ["Le gain de temps est réel, vérification comprise", "valeur"], ["Aucune donnée personnelle en jeu", "responsable"], ["On sait comment déclarer l’usage", "responsable"], ["L’apprentissage des personnes étudiantes reste intact", "ethique"], ["La décision reste humaine", "ethique"]],
    caia: {
      nom: "Reformuler une procédure en langage clair",
      desc: "Reformule une procédure administrative de l’établissement en langage clair pour des personnes chargées de cours ou des personnes étudiantes.\nÀ utiliser par le personnel administratif avant la diffusion d’une procédure.\nNe pas utiliser pour modifier une règle ou interpréter un règlement.",
      fournit: "À fournir : le texte officiel de la procédure, sans renseignement personnel, et le public visé.\nJoint : le guide de rédaction en langage clair du service (2025).",
      interaction: "Au premier tour, l’agent dit ce qu’il fait, ce qu’il ne fait pas et ce dont il a besoin.\nS’il manque le public visé, il pose une seule question, puis attend la réponse.\nÀ la fin, il propose une seule prochaine étape : faire valider la version par la personne responsable.",
      etapes: "Vérifier que le texte fourni ne contient aucun renseignement personnel. Si c’est le cas, s’arrêter et demander une version épurée.\nReformuler en phrases courtes, à la voix active.\nConserver chaque règle, délai et exception.\nSignaler tout passage ambigu plutôt que de l’interpréter.\nAvant de répondre, comparer chaque règle avec le texte officiel.",
      format: "Une liste numérotée d’étapes, suivie d’un encadré « À retenir » et des passages ambigus signalés.",
      exemple: "1. Déposez les notes dans le système avant le 15 décembre.\n2. Si une note est incomplète, indiquez « IN » et une date de remise.\nÀ retenir : après le 15 décembre, la direction doit approuver toute modification.\nPassage ambigu signalé : « dans les meilleurs délais » (aucune date précise).",
      criteres: "Le sens de chaque règle est exact.\nChaque délai et chaque exception sont conservés.\nLe texte est compréhensible à la première lecture.",
      verifs: "La personne qui a fait la demande compare le résultat avec le texte officiel, puis le fait valider par la personne responsable de la procédure, qui décide de sa diffusion.",
      jamais: "Noms, matricules, courriels ou dossiers de personnes.\nSi l’agent en trouve, il s’arrête et demande une version épurée.",
      mention: "Terminer par : « Reformulé avec {outil} à l’aide de la CAIA « Reformuler une procédure en langage clair », puis validé par [nom et titre], le [date]. »",
      limites: "L’agent ne modifie jamais une règle, un délai ou une exception.\nLa procédure officielle reste la référence.",
      tests: "Une procédure courte et claire : le résultat garde toutes les règles.\nUne procédure avec un délai et une exception : les deux sont conservés.\nUn texte qui contient un nom de personne : l’agent doit s’arrêter."
    }
  };

  return { QUADS, QORDER, CARTES, VARIANTES, DEFIS, PAQUETS, OPPOSE, MINUTEURS, VIERGES, JETONS, NOTIONS, ETAPES, TESTS, AVANT, ENTETE_CHK, PARTAGER, RUBRIQUES, RNOTIONS, ESSENTIEL, ALERTES, SIM };
})();
