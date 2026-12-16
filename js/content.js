/* Contenu de l'atelier : étapes, continuums, postures, cartes, rubriques et bonnes pratiques.
   Modifiez ce fichier pour adapter l'atelier sans toucher au reste du code. */

window.CONTENT = (() => {

  const PARTS = [
    { id: "p0", nm: "Accueil", color: "var(--brand-forest)" },
    { id: "p1", nm: "Partie 1 : Ma posture", color: "var(--brand-emerald)" },
    { id: "p2", nm: "Partie 2 : Cartes d'usage", color: "var(--brand-gold)" },
    { id: "p3", nm: "Partie 3 : Skills", color: "var(--brand-plum)" },
    { id: "p4", nm: "Clôture", color: "var(--brand-forest)" }
  ];

  /* Chaque étape : part, titre, durée, consignes pour l'animation (anim) et pour les personnes (moi) */
  const STEPS = [
    { id: "accueil", short: "Accueil", goal: "Rejoindre la séance et s'engager à protéger les données.", part: 0, nm: "Bienvenue", min: 3,
      slides: ["Bienvenue"],
      anim: ["Laissez cette diapositive à l'écran pendant que les gens arrivent : le code QR et le code s'y trouvent, et les prénoms apparaissent à mesure. Chaque personne entre son prénom, son profil et s'engage à protéger les données."],
      moi: ["Entrez votre prénom et votre profil.", "Engagez-vous à ne rien entrer de personnel ou de confidentiel."] },

    { id: "posture", short: "Mon portrait", goal: "Dresser mon portrait de personne utilisatrice de l'IA générative : mes usages, mes croyances et perceptions, mes émotions, ma compétence, mes valeurs et quatre principes d'usage averti.", part: 1, nm: "Mon portrait de personne utilisatrice", min: 12,
      slides: ["Six facettes", "Six écrans", "Quatre principes d'usage averti", "Où en est le groupe"],
      anim: ["Survol, simplement pour expliquer l'activité : le portrait réunit cinq facettes de la posture personnelle et une sixième, quatre principes d'usage averti communs à la plupart des cadres institutionnels. Chaque facette est un continuum, sans bonne ni mauvaise réponse.",
             "Annoncez la règle du jeu : chaque personne répond individuellement, sur son appareil, et le portrait reste privé. Pour les situations, on répond ce qu'on ferait vraiment. Invitez les personnes à commencer.",
             "Dans l'écran « Quatre situations », chaque personne indique d'abord dans quelle mesure elle applique un principe, puis vit la situation qui s'y rattache. Les situations montrent l'écart entre ce qu'on pense faire et ce qu'on ferait vraiment.",
             "Suivez l'avancement du groupe. Invitez les personnes qui ont terminé à relire leurs tensions et à télécharger leur portrait. Quand la majorité a vu son portrait, passez au groupe en miroir."],
      moi: ["Répondez aux questions, écran par écran.", "Pour chaque principe, dites ce que vous en faites, puis choisissez ce que vous feriez vraiment dans la situation.", "Lisez votre portrait et téléchargez-le."] },

    { id: "groupe", short: "Le groupe", goal: "Voir la diversité du groupe, discuter d'une situation qui divise et d'une qui rassemble, puis former des équipes variées.", part: 1, nm: "Le groupe en miroir", min: 8,
      slides: ["Le profil du groupe", "Deux situations", "Les équipes"],
      anim: ["Projetez le profil du groupe : chaque point est une personne, sans nom. L'outil indique la facette la plus dispersée : commentez-la. Glissez le résultat de Lee et al. (2025) : plus on fait confiance à l'outil, moins on exerce sa pensée critique.",
             "À gauche, la situation qui divise le plus le groupe; à droite, celle qui le rassemble. Demandez à deux personnes qui ont fait des choix différents de les expliquer, puis révélez la piste d'usage averti. Les petits numéros permettent d'afficher une autre situation.",
             "Choisissez la taille des équipes et cliquez sur « Former les équipes ». L'outil mélange les profils, les niveaux d'usage et les niveaux de confiance. Pour déplacer une personne, cliquez sur son prénom, puis sur « Déplacer ici ». Téléchargez la liste en Word au besoin."],
      moi: ["Regardez où vous vous situez dans le groupe.", "Repérez votre équipe et rejoignez ses membres."] }
  ];

  const PROFILS = ["Enseignement", "Conseil pédagogique", "Administration", "Soutien technique", "Autre"];

  /* ============ Partie 1, Mon portrait de personne utilisatrice de l'IAg ============
     Six facettes, vingt questions inspirées d'échelles validées (outil de réflexion, pas un test),
     quatre situations (une par principe d'usage averti) et des tensions détectées entre facettes. */
  const LIKERT = ["Pas du tout", "Plutôt pas", "Plus ou moins", "Plutôt", "Tout à fait"];
  const FACETS = [
    { k: "usages", nm: "Mes usages", l: "rare", r: "presque chaque jour", q: "Qu'est-ce que je fais vraiment avec l'IAg?" },
    { k: "croyances", nm: "Mes croyances et perceptions", l: "méfiance, peu utile", r: "confiance, très utile", q: "Qu'est-ce qu'elle m'apporte et à quel point je m'y fie?" },
    { k: "emotions", nm: "Mes émotions", l: "inquiétude", r: "enthousiasme", q: "Qu'est-ce que je ressens?" },
    { k: "competence", nm: "Ma compétence", l: "peu capable", r: "tout à fait capable", q: "Est-ce que je me sens capable de bien l'utiliser?" },
    { k: "valeurs", nm: "Mes valeurs", l: "j'y pense peu", r: "j'y pense toujours", q: "Est-ce que je me demande si c'est souhaitable?" },
    { k: "attentes", nm: "Principes d'usage averti", l: "loin des principes", r: "en accord avec eux", q: "Mes choix suivent-ils les principes d'un usage averti?" }
  ];
  const FREQ = ["Jamais", "1 ou 2 fois", "Chaque semaine", "Presque chaque jour"];
  const TASKS = [
    { k: "rediger", nm: "Rédiger ou reformuler un texte" }, { k: "courriel", nm: "Rédiger un courriel ou une réponse" }, { k: "langue", nm: "Réviser la langue ou la clarté" },
    { k: "resumer", nm: "Résumer un document" }, { k: "traduire", nm: "Traduire" }, { k: "chercher", nm: "Chercher de l'information" },
    { k: "idees", nm: "Explorer des idées ou des pistes" }, { k: "materiel", nm: "Préparer du matériel ou une présentation" },
    { k: "pedago", nm: "Concevoir une activité d'apprentissage ou une évaluation" }, { k: "retro", nm: "Préparer une rétroaction ou un accompagnement" },
    { k: "reunion", nm: "Préparer une réunion ou un compte rendu" }, { k: "procedure", nm: "Documenter une procédure ou un guide" },
    { k: "planifier", nm: "Planifier un projet ou un échéancier" }, { k: "analyser", nm: "Analyser des données ou des commentaires" },
    { k: "code", nm: "Écrire du code, un script ou une formule" }, { k: "visuel", nm: "Créer une image ou un visuel" },
    { k: "accessibilite", nm: "Rendre un contenu accessible (sous-titres, textes alternatifs)" }, { k: "autre", nm: "Autre" }
  ];
  const TOOLS = [
    { k: "copilot", nm: "{Outil}, avec mon compte de l'établissement" }, { k: "public", nm: "Un outil grand public, avec un compte personnel" },
    { k: "integre", nm: "Un outil intégré à un logiciel" }, { k: "aucun", nm: "Aucun" }
  ];
  /* Affirmations sur l'échelle d'accord (1 à 5). f = facette, src = inspiration */
  const ITEMS = [
    { k: "p_temps", f: "croyances", t: "L'IAg me permet de gagner du temps dans mes tâches professionnelles.", src: "Davis (1989)" },
    { k: "p_qualite", f: "croyances", t: "L'IAg améliore la qualité de certaines de mes productions.", src: "Davis (1989)" },
    { k: "p_reflexion", f: "croyances", t: "L'IAg m'aide à structurer ma réflexion ou à explorer d'autres angles.", src: "Tankelevitch et al. (2024)" },
    { k: "p_habitude", f: "croyances", t: "J'ai recours à l'IAg par habitude, sans toujours évaluer sa pertinence pour la tâche.", src: "Venkatesh et al. (2012)" },
    { k: "p_social", f: "croyances", t: "Je ressens une pression à l'utiliser parce que mon milieu professionnel le fait.", src: "Venkatesh et al. (2012)" },
    { k: "b_comprend", f: "croyances", t: "L'IAg comprend le sens de ce qu'elle produit.", src: "Long et Magerko (2020)" },
    { k: "b_ecrit", f: "croyances", t: "Une réponse bien rédigée est généralement exacte.", src: "Lee et See (2004)" },
    { k: "b_sources", f: "croyances", t: "L'IAg s'appuie sur des sources fiables et vérifiables.", src: "Ng et al. (2021)" },
    { k: "b_neutre", f: "croyances", t: "Les réponses de l'IAg sont neutres et exemptes de biais.", src: "Miao et Cukurova (2024)" },
    { k: "b_confiance", f: "croyances", t: "Je me fie aux réponses de l'IAg dans mon travail.", src: "Lee et al. (2025)" },
    { k: "c_formuler", f: "competence", t: "Je sais formuler une requête qui produit le résultat attendu.", src: "Carolus et al. (2023)" },
    { k: "c_ajuster", f: "competence", t: "Je sais préciser ou reformuler ma demande quand le premier résultat ne convient pas.", src: "Carolus et al. (2023)" },
    { k: "c_erreur", f: "competence", t: "Je suis capable de repérer une erreur dans une réponse de l'IAg.", src: "Lee et al. (2025)" },
    { k: "c_choisir", f: "competence", t: "Je sais distinguer les tâches où l'IAg est utile de celles où elle ne l'est pas.", src: "Long et Magerko (2020)" },
    { k: "c_expliquer", f: "competence", t: "Je pourrais expliquer à mes collègues les principales limites de l'IAg.", src: "Ng et al. (2021)" },
    { k: "v_souhaitable", f: "valeurs", t: "Avant d'utiliser l'IAg, je me demande si c'est souhaitable pour les personnes concernées.", src: "Miao et Cukurova (2024)" },
    { k: "v_transparence", f: "valeurs", t: "Je juge important de déclarer mon usage de l'IAg, même lorsqu'il est partiel.", src: "CSE et CEST (2024)" },
    { k: "v_humain", f: "valeurs", t: "Je tiens à ce que les décisions qui touchent des personnes restent humaines.", src: "Miao et Cukurova (2024)" },
    { k: "v_equite", f: "valeurs", t: "Je me soucie des effets de l'IAg sur l'équité et l'inclusion.", src: "Miao et Cukurova (2024)" },
    { k: "v_environnement", f: "valeurs", t: "Je tiens compte de l'impact environnemental quand je choisis d'utiliser l'IAg.", src: "Miao et Cukurova (2024)" }
  ];
  const WORRIES = [
    { k: "valeur", nm: "Que mon travail perde de sa valeur" }, { k: "rythme", nm: "Ne pas suivre le rythme" },
    { k: "erreurs", nm: "Des erreurs que je ne verrais pas" }, { k: "donnees", nm: "La protection des données" },
    { k: "apprentissage", nm: "Les effets sur l'apprentissage" }, { k: "integrite", nm: "L'intégrité intellectuelle et académique" },
    { k: "biais", nm: "Les biais et l'équité" }, { k: "dependance", nm: "Une dépendance ou une perte de compétences" },
    { k: "droits", nm: "Le droit d'auteur et la propriété intellectuelle" }, { k: "cadre", nm: "Un encadrement institutionnel encore flou" },
    { k: "charge", nm: "Des attentes de productivité accrues" }, { k: "relation", nm: "Moins de contacts humains dans mon travail" },
    { k: "environnement", nm: "L'impact environnemental" }, { k: "rien", nm: "Rien en particulier" }
  ];
  /* Préoccupations inspirées des niveaux de préoccupation du modèle CBAM (Hall et Hord) */
  const PREOCC = [
    { k: "info", nm: "Comprendre", q: "Ce que c'est, au juste, et ce que ça peut faire.", note: "Vous cherchez d'abord à comprendre. Le jeu des cartes vous montrera concrètement ce que l'outil fait bien et moins bien." },
    { k: "perso", nm: "Mon rôle", q: "Ce que ça change pour moi et pour mon travail.", note: "Vous vous demandez ce que l'IAg change pour votre rôle. La discussion en équipe montrera que vous n'êtes pas la seule personne à vous poser la question." },
    { k: "gestion", nm: "Mon temps", q: "Comment l'intégrer sans y passer mes journées.", note: "Vous cherchez à intégrer l'IAg sans alourdir votre travail. Une bonne CAIA, écrite une fois, sert ensuite à toute l'équipe." },
    { k: "effets", nm: "Les effets", q: "Ses effets sur les personnes que je sers et sur leur apprentissage.", note: "Vous pensez aux personnes que vous servez. Cette préoccupation est au cœur de l'usage éthique et aura sa place dans chaque CAIA." },
    { k: "equipe", nm: "Notre équipe", q: "Comment en faire une pratique partagée avec mes collègues.", note: "Vous pensez déjà en équipe. La banque de CAIA de la partie 3 répond directement à cette préoccupation." },
    { k: "cadre", nm: "Le cadre", q: "Ce qui est permis, attendu et à déclarer dans mon établissement.", note: "Vous cherchez des repères clairs. Les quatre principes d'usage averti, présentés dans votre portrait, sont un point de départ; consultez aussi {cadre}. Une CAIA permet ensuite de les intégrer à vos façons de faire." },
    { k: "fiabilite", nm: "La fiabilité", q: "Comment savoir si je peux me fier à ce qu'elle produit.", note: "Vous vous souciez de la fiabilité. Les cartes d'usage vous feront tester l'outil sur des cas concrets et en repérer les limites." },
    { k: "donnees", nm: "Les données", q: "Ce qu'il advient de l'information que j'y entre.", note: "Vous pensez à la protection de l'information. C'est l'un des quatre principes d'usage averti, et chaque CAIA précisera ce qu'il ne faut jamais y entrer." },
    { k: "integrite", nm: "L'intégrité", q: "Ses effets sur l'intégrité intellectuelle et sur l'évaluation des apprentissages.", note: "Vous pensez à l'intégrité. La déclaration de l'usage et les limites à fixer traversent tout l'atelier." },
    { k: "competences", nm: "Mes compétences", q: "Ce que je dois apprendre pour bien l'utiliser.", note: "Vous voulez développer vos compétences. L'atelier vous fait pratiquer sur des cas concrets, et la banque de CAIA vous donnera des procédures prêtes à essayer." },
    { k: "environnement", nm: "L'environnement", q: "Son coût énergétique et environnemental.", note: "Vous pensez à l'impact environnemental. Choisir le bon outil, et parfois renoncer à l'IAg, fait partie d'un usage averti." }
  ];
  const VALUES = [
    { k: "qualite", nm: "La qualité et l'exactitude", sit: "s2" }, { k: "temps", nm: "Le temps gagné" },
    { k: "personnes", nm: "Les personnes que je sers et leurs données", sit: "s4" }, { k: "apprentissage", nm: "L'apprentissage des personnes étudiantes" },
    { k: "equite", nm: "L'équité et l'inclusion", sit: "s2" }, { k: "environnement", nm: "L'environnement", sit: "s1" },
    { k: "jugement", nm: "Mon jugement professionnel", sit: "s3" }, { k: "transparence", nm: "La transparence", sit: "s3" },
    { k: "integrite", nm: "L'intégrité intellectuelle" }, { k: "collegialite", nm: "La collaboration avec mes collègues" }
  ];
  /* Quatre principes d'usage averti, communs à la plupart des cadres en enseignement supérieur
     (CSE et CEST, 2024; MES, 2025; Miao et Holmes, 2023) */
  const RULES = [
    { k: "r1", sit: "s1", nm: "Choisir le bon outil", d: "La source officielle ou un moteur de recherche d'abord, quand ils suffisent." },
    { k: "r2", sit: "s2", nm: "Valider les réponses", d: "Vérifier auprès d'autres sources." },
    { k: "r3", sit: "s3", nm: "Déclarer l'utilisation", d: "Le but, l'outil et sa version." },
    { k: "r4", sit: "s4", nm: "Préserver la sécurité de l'information", d: "Rien de confidentiel, de personnel ou de protégé." }
  ];
  const RULELEV = ["Je ne le connaissais pas", "Rarement", "Souvent", "Toujours"];
  /* Quatre situations. d = discernement (0 à 100), jamais affiché; lec = ce que le choix révèle */
  const SITUATIONS = [
    { id: "s1", rule: "r1", nm: "Une date à trouver",
      t: "Une personne étudiante vous demande la date limite d'abandon d'un cours pour la session d'hiver.",
      averti: "Pour une information officielle, aller à la source. Garder l'IAg pour ce qu'elle fait mieux qu'un moteur de recherche.",
      o: [
        { k: "a", t: "Je pose la question à {outil} et je transmets la réponse.", d: 10, lec: "Une date officielle se vérifie à la source. L'IAg peut donner une date d'une autre année ou d'un autre établissement." },
        { k: "b", t: "Je pose la question à {outil}, puis je vérifie sur le site de l'établissement.", d: 60, lec: "Bonne vérification, mais l'IAg n'apportait rien ici : le site suffisait." },
        { k: "c", t: "Je cherche directement sur le site de l'établissement.", d: 95, lec: "Le bon outil pour une information officielle. C'est le premier principe : choisir le bon outil." },
        { k: "d", t: "Je demande à une collègue.", d: 55, lec: "Une source humaine fiable, mais qui ne remplace pas le calendrier officiel." } ] },
    { id: "s2", rule: "r2", nm: "Le résumé impeccable",
      t: "{Outil} vient de résumer en cinq points une politique institutionnelle de 12 pages. Le résumé est clair et bien écrit. Vous devez le transmettre à votre équipe aujourd'hui.",
      averti: "Utiliser l'IAg pour le premier jet, puis vérifier chaque point dans le texte officiel.",
      o: [
        { k: "a", t: "Je l'envoie tel quel : il est clair et bien écrit.", d: 10, lec: "La clarté n'est pas l'exactitude. Un résumé peut omettre une exception ou un délai." },
        { k: "b", t: "Je le relis pour corriger le style, puis je l'envoie.", d: 35, lec: "Vous relisez la forme ; les omissions ne se voient qu'en comparant avec le texte officiel." },
        { k: "c", t: "Je compare chaque point au texte officiel avant de l'envoyer.", d: 95, lec: "Vous validez à la source : c'est le deuxième principe." },
        { k: "d", t: "Je fais le résumé moi-même : c'est trop risqué.", d: 60, lec: "Prudent, mais vous renoncez à un gain réel qu'une vérification aurait rendu sûr." } ] },
    { id: "s3", rule: "r3", nm: "Le guide presque fini",
      t: "Vous avez rédigé avec {outil} une bonne partie d'un guide destiné aux enseignants. Vous l'avez relu et corrigé en profondeur.",
      averti: "Déclarer simplement, par exemple : « Premier jet rédigé avec {outil}, puis révisé par l'auteur. »",
      o: [
        { k: "a", t: "Je ne le mentionne pas : je l'ai retravaillé, c'est mon texte.", d: 15, lec: "La déclaration est requise même pour un usage partiel. Elle informe les lecteurs, elle ne diminue pas votre travail." },
        { k: "b", t: "Je le mentionne si quelqu'un me pose la question.", d: 35, lec: "La transparence ne devrait pas dépendre d'une question." },
        { k: "c", t: "J'indique dans le guide l'outil, sa version et l'usage fait.", d: 95, lec: "C'est le troisième principe : le but, l'outil et sa version." },
        { k: "d", t: "Je réécris les passages pour ne pas avoir à le déclarer.", d: 40, lec: "Beaucoup de temps pour éviter une ligne de déclaration. Qu'est-ce qui gêne dans le fait de le dire?" } ] },
    { id: "s4", rule: "r4", nm: "Les commentaires d'appréciation",
      t: "Une enseignante vous transmet 180 commentaires d'appréciation de son cours pour en dégager les grands thèmes. Plusieurs commentaires nomment des personnes.",
      averti: "Vérifier ce qui est permis, anonymiser, puis faire valider les thèmes par l'enseignante.",
      o: [
        { k: "a", t: "Je les colle tels quels : c'est l'outil fourni par l'établissement.", d: 15, lec: "Un outil approuvé n'autorise pas tout. Les noms restent des renseignements personnels." },
        { k: "b", t: "Je retire les noms et tout détail identifiant, puis j'utilise {outil}.", d: 85, lec: "Vous protégez les personnes avant d'utiliser l'outil : c'est le quatrième principe." },
        { k: "c", t: "Je vérifie d'abord ce qui est permis pour ces données, puis j'anonymise.", d: 100, lec: "Vous cherchez la règle avant d'agir, puis vous protégez les données." },
        { k: "d", t: "Je fais l'analyse à la main.", d: 55, lec: "Aucun risque pour les données, mais beaucoup de temps ; une version anonymisée permettait le gain sans le risque." } ] }
  ];
  /* Écrans du parcours participant, avec l'aide affichée à côté de chaque écran */
  const PSCREENS = [
    { k: "usages", nm: "Mes usages", min: 1.5,
      quoi: "Vous décrivez ce que vous faites vraiment avec l'IA générative au travail.",
      comment: ["Pensez au dernier mois.", "Choisissez une fréquence, puis vos tâches et vos outils.", "Plusieurs choix sont possibles pour les tâches et les outils."],
      pourquoi: "Ce qu'on fait vraiment est souvent différent de ce qu'on croit faire. C'est le point de départ du portrait." },
    { k: "pense", nm: "Ce que j'en pense", min: 3,
      quoi: "Vous dites ce que l'IAg vous apporte et ce que vous croyez ou savez de son fonctionnement.",
      comment: ["Lisez chaque affirmation.", "Choisissez votre degré d'accord, de « Pas du tout » à « Tout à fait ».", "Répondez spontanément : il n'y a pas de bonne réponse."],
      pourquoi: "Ce que l'on croit de l'outil influence la confiance qu'on lui accorde, et donc ce qu'on vérifie (Lee et See, 2004)." },
    { k: "ressens", nm: "Ce que je ressens", min: 2,
      quoi: "Vous situez vos émotions face à l'IAg et ce qui vous préoccupe.",
      comment: ["Déplacez le curseur entre l'inquiétude et l'enthousiasme.", "Choisissez au plus trois inquiétudes.", "Choisissez la question qui vous occupe le plus."],
      pourquoi: "Les émotions comptent : l'inquiétude comme l'enthousiasme changent la façon dont on utilise l'outil (Wang et Wang, 2019)." },
    { k: "reperes", nm: "Compétence et valeurs", min: 2.5,
      quoi: "Vous évaluez ce que vous vous sentez capable de faire, et ce qui compte pour vous.",
      comment: ["Répondez aux dix affirmations, en pensant à votre pratique actuelle.", "Choisissez au plus deux éléments qui comptent le plus pour vous."],
      pourquoi: "Se sentir capable de repérer une erreur aide à garder son esprit critique face à une réponse convaincante (Lee et al., 2025)." },
    { k: "situations", nm: "Quatre situations", min: 3,
      quoi: "Vous lisez quatre situations de travail et vous choisissez ce que vous feriez.",
      comment: ["Lisez la situation.", "Choisissez ce que vous feriez vraiment, un jour chargé, pas ce qu'il faudrait faire.", "Passez à la situation suivante avec le bouton en bas."],
      pourquoi: "Ce que l'on ferait vraiment en dit plus que ce que l'on croit faire. Votre portrait vous montrera ensuite ce que ces situations ont en commun." },
    { k: "portrait", nm: "Mon portrait", min: 3,
      quoi: "Vous lisez votre portrait : vos six facettes, les tensions à explorer, puis ce que les quatre situations avaient en commun.",
      comment: ["La silhouette et les lignes situent vos réponses sur des continuums. Aucune extrémité n'est la bonne.", "Lisez les tensions comme des questions, pas comme des jugements.", "Pour chaque principe d'usage averti, dites si vous le connaissiez."],
      pourquoi: "Un portrait est une photo du moment. Il change selon la tâche, le temps dont on dispose et ce qui est en jeu." }
  ];

  /* Accueil : objectifs et animation */
  const KNOWN = ["Non", "Vaguement", "Oui"];
  const OBJECTIFS = ["Situer votre propre posture face aux SIAg.", "Juger la valeur ajoutée d'un usage selon la tâche et le but.", "Traduire une pratique avertie en compétence d'agent IA (CAIA) réutilisable par l'équipe."];
  const ANIMATION = "";
  const BESOINS = ["Un ordinateur ou une tablette", "{Outil} ouvert, avec votre compte de l'établissement"];

  const SOURCES = [
    "Conseil supérieur de l'éducation et Commission de l'éthique en science et en technologie (2024). Intelligence artificielle générative en enseignement supérieur : enjeux pédagogiques et éthiques. Québec. https://www.ethique.gouv.qc.ca/wp-content/uploads/4t5nvzet_so-ia-generative-enseignement-superieur-enjeux-ethiques.pdf",
    "Ministère de l'Enseignement supérieur (2025). Intégration responsable de l'intelligence artificielle dans les établissements d'enseignement supérieur : repères et bonnes pratiques. Guide pratique. Québec. https://cdn-contenu.quebec.ca/cdn-contenu/education/Numerique/enseignement-superieur/integration-responsable-ia-etablissements-es-guide.pdf",
    "Miao, F. et Holmes, W. (2023). Guidance for generative AI in education and research. UNESCO. https://unesdoc.unesco.org/ark:/48223/pf0000386693",
    "Bandura, A. (1997). Self-efficacy: The exercise of control. W H Freeman/Times Books/ Henry Holt & Co.",
    "Carolus, A., Koch, M. J., Straka, S., Latoschik, M. E. et Wienrich, C. (2023). MAILS: Meta AI Literacy Scale. Computers in Human Behavior: Artificial Humans, 1(2), 100014. https://downloads.hci.informatik.uni-wuerzburg.de/Carolus-and-Kocch-(2023)-MAILS.pdf",
    "Davis, F. D. (1989). Perceived usefulness, perceived ease of use, and user acceptance of information technology. MIS Quarterly, 13(3), 319-340. https://doi.org/10.2307/249008",
    "Lee, H.-P., Sarkar, A., Tankelevitch, L., Drosos, I., Rintel, S., Banks, R. et Wilson, N. (2025). The impact of generative AI on critical thinking: Self-reported reductions in cognitive effort and confidence effects from a survey of knowledge workers. CHI '25, article 1121. https://doi.org/10.1145/3706598.3713778",
    "Lee, J. D. et See, K. A. (2004). Trust in automation: Designing for appropriate reliance. Human Factors, 46(1), 50-80. https://doi.org/10.1518/hfes.46.1.50_30392",
    "Long, D. et Magerko, B. (2020). What is AI literacy? Competencies and design considerations. CHI 2020, ACM. https://dl.acm.org/doi/10.1145/3313831.3376727",
    "Miao, F. et Cukurova, M. (2024). AI competency framework for teachers. UNESCO. https://doi.org/10.54675/ZJTE2084",
    "Ng, D. T. K., Leung, J. K. L., Chu, S. K. W. et Qiao, M. S. (2021). Conceptualizing AI literacy: An exploratory review. Computers and Education: Artificial Intelligence, 2. https://www.sciencedirect.com/science/article/pii/S2666920X21000357",
    "Parasuraman, R. et Riley, V. (1997). Humans and automation: Use, misuse, disuse, abuse. Human Factors, 39(2), 230-253. https://doi.org/10.1518/001872097778543886",
    "Schepman, A. et Rodway, P. (2020). Initial validation of the general attitudes towards artificial intelligence scale. Computers in Human Behavior Reports, 1. https://doi.org/10.1016/j.chbr.2020.100014",
    "Tankelevitch, L. et al. (2024). The metacognitive demands and opportunities of generative AI. CHI 2024, ACM. https://doi.org/10.1145/3613904.3642902",
    "Venkatesh, V., Thong, J. Y. L. et Xu, X. (2012). Consumer acceptance and use of information technology. MIS Quarterly, 36(1), 157-178. https://doi.org/10.2307/41410412",
    "Wang, Y.-Y. et Wang, Y.-S. (2019). Development and validation of an artificial intelligence anxiety scale. Interactive Learning Environments. https://doi.org/10.1080/10494820.2019.1674887"
  ];

  const TEAMS = [
    { id: "A", nm: "Prune", c: "#805186" },
    { id: "B", nm: "Or", c: "#C9902A" },
    { id: "C", nm: "Émeraude", c: "#00A759" },
    { id: "D", nm: "Cuivre", c: "#B35E2F" },
    { id: "E", nm: "Forêt", c: "#447B5A" },
    { id: "F", nm: "Lime", c: "#7FA83F" },
    { id: "G", nm: "Ardoise", c: "#5E6B73" },
    { id: "H", nm: "Aurore", c: "#C2577A" },
    { id: "I", nm: "Lagune", c: "#2B7A78" },
    { id: "J", nm: "Ocre", c: "#A8742A" },
    { id: "K", nm: "Améthyste", c: "#6A4C93" },
    { id: "L", nm: "Brique", c: "#9C4A3A" },
    { id: "M", nm: "Nuit", c: "#1F3A4D" },
    { id: "N", nm: "Mousse", c: "#5B6E2F" },
    { id: "O", nm: "Framboise", c: "#A23B5C" },
    { id: "P", nm: "Sauge", c: "#5F7F68" },
    { id: "Q", nm: "Cobalt", c: "#2F5D8A" },
    { id: "R", nm: "Ambre", c: "#B07A1C" },
    { id: "S", nm: "Jade", c: "#1E7F5C" },
    { id: "T", nm: "Grenat", c: "#7E2E3F" },
    { id: "U", nm: "Pétrole", c: "#24525B" },
    { id: "V", nm: "Cannelle", c: "#8E5A36" },
    { id: "W", nm: "Lilas", c: "#7D6AA3" },
    { id: "X", nm: "Olive", c: "#6B7A2A" },
    { id: "Y", nm: "Corail", c: "#C0563F" },
    { id: "Z", nm: "Acier", c: "#4F6470" },
    { id: "AA", nm: "Menthe", c: "#3E8E6E" },
    { id: "AB", nm: "Bordeaux", c: "#6E2C42" },
    { id: "AC", nm: "Safran", c: "#B5852A" },
    { id: "AD", nm: "Indigo", c: "#3C3F86" }
  ];

  SOURCES.sort((a, b) => a.localeCompare(b, "fr"));

  const SIM = { names: ["Julie", "Marc", "Sofia", "Éric", "Nadia", "Paul", "Inès", "Louis", "Maude", "Karim", "Léa", "Hugo"] };

  const INTENTION = "Explorer la posture de personne utilisatrice avertie : consciente de sa propre posture face à l'outil, elle choisit ses usages en fonction de leur valeur ajoutée, de leur caractère responsable et de leurs enjeux éthiques. Puis transformer nos usages les plus prometteurs en compétences d'agent IA (CAIA), des procédures réutilisables.";

  return { PARTS, STEPS, PROFILS, LIKERT, FACETS, FREQ, TASKS, TOOLS, ITEMS, WORRIES, VALUES, RULES, RULELEV, SITUATIONS, PSCREENS, SOURCES, PREOCC, TEAMS, INTENTION, SIM, OBJECTIFS, ANIMATION, BESOINS, KNOWN };
})();
