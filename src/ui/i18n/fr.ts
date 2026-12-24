// French interface texts: the reference dictionary. `en.ts` must have the same shape.

import type { WordStatus } from '../../domain/lexicon'
import type { PracticeMode, PracticeSet } from '../../domain/practice'
import type { AppStyle } from '../../domain/settings'
import type { ReviewRating } from '../../domain/srs'
import type { LemmaCategory } from '../../domain/vocab'
import { formatters } from '../format'

const { integer: n, percent } = formatters('fr')
const s = (count: number, plural = 's') => (count > 1 ? plural : '')

export const fr = {
  tabs: {
    navigation: 'Navigation principale',
    learn: 'Apprendre',
    practice: 'S’entraîner',
    lexicon: 'Lexique',
    progress: 'Progrès',
    settings: 'Réglages',
  },

  notices: {
    updateAvailable: 'Une nouvelle version est disponible.',
    reload: 'Recharger',
    saveFailed: 'Votre progression ne peut plus être enregistrée sur cet appareil. Exportez-la pour ne rien perdre.',
    openSettings: 'Exporter',
  },

  common: {
    quitSession: 'Quitter la session',
    sessionProgress: 'Progression de la session',
    remainingSteps: (count: number) => `Environ ${n(count)} étape${s(count)} restante${s(count)}`,
    showAnswer: 'Afficher la réponse',
    continue: 'Continuer',
    close: 'Fermer',
    listen: 'Écouter',
    noArabicVoice: 'Aucune voix arabe n’est installée sur cet appareil.',
  },

  card: {
    newWord: 'Nouveau mot',
    tapToReveal: 'Touchez la carte pour voir le sens',
    root: 'Racine',
    nature: 'Nature',
    frequency: 'Fréquence',
    occurrences: (count: number) => `${n(count)} occurrence${s(count)}`,
    note: 'Note',
    expertCheck: 'Le sens de ce mot est signalé comme à vérifier par un spécialiste.',
    categories: { noun: 'nom', verb: 'verbe', particle: 'particule' } satisfies Record<LemmaCategory, string>,
    /** "Form IV" → "forme IV" */
    verbForm: (form: string) => form.replace(/^Form\b/, 'forme'),
  },

  learn: {
    ratings: { again: 'À revoir', hard: 'Difficile', good: 'Correct', easy: 'Facile' } satisfies Record<ReviewRating, string>,
    rateAnswer: 'Évaluer votre réponse',
    remember: 'Je retiens',
    todaySummary(due: number, fresh: number) {
      const parts = [
        due > 0 && `${n(due)} carte${s(due)} à réviser`,
        fresh > 0 && `${n(fresh)} ${fresh > 1 ? 'nouveaux mots' : 'nouveau mot'}`,
      ].filter(Boolean)
      return parts.length > 0 ? `${parts.join(' et ')} aujourd’hui.` : 'Quelques cartes à revoir dans un instant.'
    },
    start: 'Commencer la session',
    sessionDone: 'Session terminée.',
    dayDone: 'Objectif du jour atteint.',
    dayDoneDetail: 'Les cartes étudiées reviendront au bon moment pour votre mémoire.',
    matchToday: 'Associer les mots du jour',
    learnMore: (count: number) => `Apprendre ${n(count)} mots de plus`,
    learnMoreNote: 'Chaque nouveau mot ajoute quelques révisions les jours suivants.',
    goalDiscovered: (goal: number) => `Vous avez découvert les ${n(goal)} mots de votre objectif.`,
    raiseGoal: (goal: number) => `Passer à ${n(goal)} mots`,
    streak: (days: number) => (days === 0 ? 'Première série aujourd’hui' : `${n(days)} jour${s(days)} d’affilée`),
    nextNewWord: 'Prochain mot à découvrir',
    nextReview: 'Prochaine révision',
    planReviews: 'à réviser',
    planNew: (count: number): string => (count > 1 ? 'nouveaux mots' : 'nouveau mot'),
    goalProgress: (studied: number, goal: number) => `${n(studied)} mots découverts sur ${n(goal)}`,
    goalCoverage: (pct: number) => `Votre objectif couvre ${percent(pct)} des mots du Coran.`,
  },

  games: {
    meaningPrompt: 'Quel est le sens de ce mot ?',
    rightAnswer: 'Bonne réponse.',
    wrongAnswer: 'Ce n’est pas ça : la bonne réponse est en surbrillance.',
    chooseMeaning: 'Choisissez le sens',
    listenWord: 'Écouter le mot',
    listenPrompt: 'Quel mot avez-vous entendu ?',
    chooseHeard: 'Choisissez le mot entendu',
    listenResult: (correct: boolean, transliteration: string, meaning: string) =>
      `${correct ? 'Bonne réponse' : 'Ce n’était pas ça'} : ${transliteration}, « ${meaning} ».`,
    matchPrompt: 'Associez chaque mot à son sens.',
    matchDone: (mistakes: number) =>
      mistakes === 0 ? 'Terminé, sans erreur.' : `Terminé, ${n(mistakes)} erreur${s(mistakes)}.`,
    finish: 'Terminer',
  },

  practice: {
    intro: 'Révisez librement, autant que vous voulez. L’entraînement ne modifie pas le planning de vos révisions.',
    whichWords: 'Quels mots ?',
    whichExercise: 'Quel exercice ?',
    sets: {
      learning: { title: 'Mots en cours', help: (count: number) => `${n(count)} pas encore acquis` },
      difficult: {
        title: 'Mots difficiles',
        help: (count: number) => `${n(count)} oublié${s(count)} ou jugé${s(count)} difficile${s(count)}`,
      },
      today: { title: 'Mots du jour', help: (count: number) => `${n(count)} découvert${s(count)} aujourd’hui` },
      studied: { title: 'Tous les mots étudiés', help: (count: number) => `${n(count)} au total` },
    } satisfies Record<PracticeSet, { title: string; help: (count: number) => string }>,
    modes: {
      flashcards: { title: 'Cartes', help: 'Retrouver le sens, puis vérifier' },
      choice: { title: 'QCM', help: 'Choisir le sens parmi quatre' },
      listening: { title: 'Écoute', help: 'Reconnaître le mot entendu' },
      matching: { title: 'Association', help: 'Relier mots et sens' },
    } satisfies Record<PracticeMode, { title: string; help: string }>,
    noWords: 'Aucun mot dans cette sélection pour l’instant : apprenez quelques mots dans l’onglet Apprendre.',
    needAtLeast: (count: number) => `Il faut au moins ${n(count)} mots pour cet exercice.`,
    start: 'Commencer',
    correctAnswers: 'bonnes réponses.',
    matchedWords: 'mots associés.',
    noScheduleChange: 'L’entraînement ne modifie pas votre planning de révision.',
    restart: 'Recommencer',
    changeExercise: 'Changer d’exercice',
    knew: 'Je savais',
    again: 'À revoir',
  },

  lexicon: {
    searchPlaceholder: 'Arabe, français ou phonétique',
    searchLabel: 'Rechercher un mot',
    filterLabel: 'Filtrer par statut',
    all: 'Tous',
    status: { new: 'À découvrir', learning: 'En cours', acquired: 'Acquis' } satisfies Record<WordStatus, string>,
    empty: 'Aucun mot ne correspond à cette recherche.',
    sheetLabel: (lemma: string) => `Fiche du mot ${lemma}`,
    rank: (rank: number, total: number) => `Rang ${n(rank)} sur ${n(total)}.`,
    nextReview: (delay: string | null) => ` Prochaine révision ${delay ? `dans ${delay}` : 'aujourd’hui'}.`,
  },

  progress: {
    heroLabel: (goal: number) => `mots acquis sur un objectif de ${n(goal)}`,
    goalBar: (acquired: number, learning: number, unseen: number) =>
      `${n(acquired)} acquis, ${n(learning)} en cours, ${n(unseen)} à découvrir`,
    acquired: (count: number) => `${n(count)} acquis`,
    learning: (count: number) => `${n(count)} en cours d’apprentissage`,
    unseen: (count: number) => `${n(count)} à découvrir`,
    dueToday: 'À réviser aujourd’hui',
    newLeftToday: 'Nouveaux mots restants aujourd’hui',
    studied: 'Mots déjà étudiés',
    coverageTitle: 'Couverture lexicale théorique',
    coverageExplain: (goalPct: number) =>
      `Part des mots du Coran qui correspondent aux lemmes que vous avez acquis. Votre objectif actuel représente ${percent(goalPct)}. Ce chiffre mesure la fréquence des mots connus, pas la compréhension du texte, qui dépend aussi de la grammaire, des formes conjuguées et du contexte.`,
    activityTitle: (days: number) => `Activité des ${n(days)} derniers jours`,
    activityChart: (total: number, days: number) => `${n(total)} réponse${s(total)} sur ${n(days)} jours`,
    activityDay: (day: string, count: number) => `${day} : ${n(count)} réponse${s(count)}`,
    activityTotal: (total: number) => `${n(total)} réponse${s(total)} au total sur la période.`,
    footnote: (days: number) => `Un mot est acquis quand l’algorithme estime que vous le retiendrez au moins ${n(days)} jours.`,
  },

  account: {
    title: 'Compte et synchronisation',
    intro:
      'Facultatif. Connectez-vous pour retrouver votre progression sur tous vos appareils. Votre progression actuelle sera conservée.',
    email: 'Adresse email',
    sendCode: 'Recevoir un code',
    codeSent: (email: string) => `Un code a été envoyé à ${email}. Il peut mettre une minute à arriver.`,
    code: 'Code reçu par email',
    signIn: 'Se connecter',
    otherEmail: 'Changer d’adresse',
    sending: 'Envoi…',
    sendFailed: 'Envoi impossible. Vérifiez l’adresse ou réessayez dans quelques minutes.',
    invalidCode: 'Code incorrect ou expiré.',
    signedInAs: (email: string) => `Connecté avec ${email}.`,
    signOut: 'Se déconnecter',
    signOutNote: 'Après déconnexion, la progression reste sur cet appareil.',
    status: {
      idle: '',
      synced: (time: string) => `Synchronisé à ${time}.`,
      offline: 'Hors ligne : la synchronisation reprendra au retour du réseau.',
      error: 'La synchronisation a échoué. Nouvel essai au prochain changement.',
    },
  },

  settings: {
    goal: 'Objectif de vocabulaire',
    goalHelp: 'Les mots sont introduits du plus fréquent au moins fréquent.',
    words: (count: number) => `${n(count)} mots`,
    ofText: (pct: number) => `${percent(pct)} du texte`,
    newPerDay: 'Nouveaux mots par jour',
    newPerDayHelp: 'Chaque nouveau mot entraîne des révisions les jours suivants : 10 par jour est un bon rythme.',
    language: 'Langue',
    languageHelp: 'Langue de l’application et des traductions.',
    pronunciation: 'Prononciation',
    pronunciationHelp:
      'Translittération affichée au verso, sous le mot arabe, après avoir essayé de le lire. Générée automatiquement à partir des voyelles : c’est une aide, pas une référence.',
    show: 'Afficher',
    hide: 'Masquer',
    style: 'Style',
    styleHelp: 'Apparence de l’application.',
    styles: { modern: 'Moderne', minimal: 'Épuré' } satisfies Record<AppStyle, string>,
    backup: 'Sauvegarde',
    backupHelp:
      'Sans compte, votre progression est enregistrée dans ce navigateur uniquement. Exportez-la régulièrement, surtout sur iPhone, où Safari peut effacer les données d’un site non utilisé pendant plusieurs jours.',
    export: 'Exporter la progression',
    import: 'Importer une sauvegarde',
    backupFileName: 'kalima-sauvegarde',
    exported: 'Sauvegarde téléchargée.',
    confirmImport: 'Remplacer votre progression actuelle par celle de la sauvegarde ?',
    imported: (studied: number) => `Sauvegarde restaurée : ${n(studied)} mots étudiés.`,
    importFailed: 'Import impossible : ce fichier n’est pas une sauvegarde valide.',
    reset: 'Réinitialiser',
    resetButton: 'Effacer la progression',
    confirmReset:
      'Effacer toute votre progression, ici et dans votre compte si vous êtes connecté ? Les réglages seront conservés. Cette action est définitive.',
    resetDone: 'Progression effacée.',
    about: (lemmas: number, version: string) =>
      `${n(lemmas)} lemmes, dataset v${version}. Traductions établies par comparaison de sources (Quranic Arabic Corpus, QuranicWords…), sans validation exhaustive par un spécialiste.`,
  },
}

export type Messages = typeof fr
