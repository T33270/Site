const LANES = { '*': 'Tous', T: 'Top', J: 'Jungle', M: 'Mid', A: 'ADC', S: 'Support' };
const COLORS = ['#ff6b5e', '#ffc938', '#3fd6a6', '#5cbcff', '#b99bff'];
const REACTS = ['GG', 'MDR', 'Aïe', 'Louche !', 'On y va'];

// Missions secrètes de l'imposteur : gênantes, jamais insultantes, jamais AFK
const SABOTAGE = ['Rate volontairement ton ultime dans deux combats.', 'Achète un objet absurde pour ton champion et garde-le.', 'Vole un camp à ton jungler.',
  'Utilise ton Saut éclair pour rien, deux fois.', 'Pars seul contre trois ennemis.', 'Pousse une voie pendant que ton équipe se bat pour un dragon.',
  'Arrive en retard à deux combats de suite.', 'Prends les sbires d’un allié pendant une minute.', 'Pousse ton équipe à faire le baron au pire moment.',
  'Pose une balise dans ta propre base.', 'Accuse quelqu’un d’autre deux fois à voix haute.', 'Rentre à la base pendant que ta tour est attaquée.',
  'Dis « vas-y, j’arrive »… et n’arrive pas.', 'Déclenche un combat sans prévenir personne.', 'Ne pose aucune balise avant 10 minutes.',
  'Rate un Châtiment, ou fais fuir la cible de ton jungler.', 'Laisse passer deux vagues de sbires complètes.', 'Change de voie sans raison pendant deux minutes.',
  'Annonce un sort ennemi disponible alors qu’il ne l’est pas.', 'Meurs une fois en poursuivant un ennemi sous sa tour.'];
// Petites consignes des équipiers, pour que tout le monde ait l'air louche
const QUIRKS = ['Fais danser ton champion après chaque élimination.', 'Dis « c’est louche » trois fois.', 'Reste muet pendant une minute entière.',
  'Change d’avis à voix haute sur ton prochain achat.', 'Félicite un allié pour une action ratée.', 'Pose une balise à un endroit inutile.',
  'Demande deux fois l’avis de l’équipe avant d’acheter.', 'Va dire bonjour sur une autre voie.', 'Vends un objet et rachète-le aussitôt.',
  'Parle de ton champion à la troisième personne pendant deux minutes.', 'Fais le tour d’un buisson avant d’entrer en combat.', 'Défends quelqu’un que tout le monde accuse.',
  'Annonce chacun de tes retours à la base comme un commentateur.', 'Hésite très longtemps avant de prendre un camp.', 'Propose un plan compliqué que personne ne suivra.'];
const ids = s => s.split(' ');
const THEMES = [
  { name: 'Mur de tanks', by: c => c.tags?.includes('Tank') }, { name: 'Que des mages', by: c => c.tags?.includes('Mage') },
  { name: 'Que des assassins', by: c => c.tags?.includes('Assassin') }, { name: 'Que des tireurs', by: c => c.tags?.includes('Marksman') },
  { name: 'Que des combattants', by: c => c.tags?.includes('Fighter') }, { name: 'Cinq supports', by: c => c.lanes.includes('S') },
  { name: 'Au corps à corps', by: c => c.range && c.range < 300 }, { name: 'Tout à distance', by: c => c.range >= 450 }, { name: 'Zéro mana', by: c => c.res && c.res !== 'Mana' },
  { name: 'Yordles en folie', set: ids('Teemo Tristana Veigar Lulu Ziggs Rumble Heimerdinger Corki Kennen Kled Poppy Gnar Vex') },
  { name: 'Le Néant', set: ids('Chogath Khazix KogMaw RekSai Velkoz Belveth Malzahar Kassadin Kaisa') },
  { name: 'Pour Demacia', set: ids('Garen Lux JarvanIV XinZhao Galio Quinn Fiora Vayne Shyvana Sylas Lucian') },
  { name: 'Noxus', set: ids('Darius Draven Katarina Swain Leblanc Sion Samira Riven Talon Vladimir Cassiopeia Rell Briar Ambessa') },
  { name: 'Piltover et Zaun', set: ids('Vi Caitlyn Jinx Ekko Jayce Viktor Singed Warwick Camille Heimerdinger Ezreal Orianna Blitzcrank DrMundo Twitch Urgot Zac Zeri Renata Seraphine') },
  { name: 'Freljord', set: ids('Ashe Sejuani Lissandra Braum Tryndamere Olaf Volibear Udyr Anivia Trundle Nunu Gragas Ornn') },
  { name: 'Îles obscures', set: ids('Thresh Hecarim Kalista Karthus Yorick Maokai Viego Gwen Vex') },
  { name: 'Ionia', set: ids('Yasuo Yone Ahri Akali Shen Zed Kennen Irelia Karma LeeSin MasterYi Syndra Xayah Rakan Varus Jhin Lillia Sett Ivern MonkeyKing') },
  { name: 'Shurima', set: ids('Azir Nasus Renekton Xerath Sivir Taliyah Amumu Rammus Akshan KSante') },
  { name: 'La même initiale', letter: true }];
const QUIZZES = { mix: ['Le grand mélange', 'Tous les quiz à la suite'], zoom: ['Zoom', 'Reconnais le champion sur un détail'], sort: ['À qui est ce sort ?', 'Une icône, quatre champions'],
  touche: ['Quelle touche ?', 'A, Z, E ou R'], desc: ['Sort mystère', 'Devine d’après la description'], titre: ['Les surnoms', 'Qui se cache derrière ce titre ?'],
  objet: ['Le bon objet', 'Retrouve son nom'], intrus: ['L’intrus', 'Un des quatre n’a rien à faire là'], lettres: ['Lettres mélangées', 'Remets le nom dans l’ordre'] };
const TROPHIES = [['first', 'Premier tour', 'Lancer la roulette une fois', s => s.n.spin >= 1], ['ten', 'Habitué', 'Lancer la roulette 10 fois', s => s.n.spin >= 10],
  ['fifty', 'La roue m’appartient', 'Lancer la roulette 50 fois', s => s.n.spin >= 50], ['full', 'Équipe au complet', 'Être 5 dans un salon', s => s.n.full >= 1],
  ['win', 'Ça paye', 'Noter une victoire', s => s.log.some(l => l.r === 1)], ['win3', 'Intouchable', 'Noter 3 victoires de suite', s => { const r = s.log.filter(l => l.r).slice(-3); return r.length === 3 && r.every(l => l.r === 1); }],
  ['imp', 'Ni vu ni connu', 'Gagner en tant qu’imposteur', s => s.n.impWin >= 1], ['catch', 'Bon flair', 'Démasquer 3 imposteurs', s => s.n.caught >= 3],
  ['quiz', 'Encyclopédie', '5 bonnes réponses de suite', s => s.n.best >= 5], ['build', 'Cuisinier du chaos', 'Tirer 5 builds', s => s.n.build >= 5],
  ['guide', 'Bon élève', 'Ouvrir 10 guides de champions', s => s.n.guide >= 10], ['swap', 'Bon copain', 'Échanger un champion', s => s.n.swap >= 1]];
