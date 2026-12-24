// English interface texts. Typed against the French dictionary: a missing key fails the build.

import { formatters } from '../format'
import type { Messages } from './fr'

const { integer: n, percent } = formatters('en')
const s = (count: number) => (count === 1 ? '' : 's')

export const en: Messages = {
  tabs: {
    navigation: 'Main navigation',
    learn: 'Learn',
    practice: 'Practice',
    lexicon: 'Lexicon',
    progress: 'Progress',
    settings: 'Settings',
  },

  notices: {
    updateAvailable: 'A new version is available.',
    reload: 'Reload',
    saveFailed: 'Your progress can no longer be saved on this device. Export it so nothing is lost.',
    openSettings: 'Export',
  },

  common: {
    quitSession: 'Quit session',
    sessionProgress: 'Session progress',
    remainingSteps: (count) => `About ${n(count)} step${s(count)} left`,
    showAnswer: 'Show answer',
    continue: 'Continue',
    close: 'Close',
    listen: 'Listen',
    noArabicVoice: 'No Arabic voice is installed on this device.',
  },

  card: {
    newWord: 'New word',
    tapToReveal: 'Tap the card to see the meaning',
    root: 'Root',
    nature: 'Type',
    frequency: 'Frequency',
    occurrences: (count) => `${n(count)} occurrence${s(count)}`,
    note: 'Note (in French)',
    expertCheck: 'The meaning of this word is flagged for review by a specialist.',
    categories: { noun: 'noun', verb: 'verb', particle: 'particle' },
    verbForm: (form) => form,
  },

  learn: {
    ratings: { again: 'Again', hard: 'Hard', good: 'Good', easy: 'Easy' },
    rateAnswer: 'Rate your answer',
    remember: 'Got it',
    todaySummary(due, fresh) {
      const parts = [
        due > 0 && `${n(due)} card${s(due)} to review`,
        fresh > 0 && `${n(fresh)} new word${s(fresh)}`,
      ].filter(Boolean)
      return parts.length > 0 ? `${parts.join(' and ')} today.` : 'A few cards to review in a moment.'
    },
    start: 'Start session',
    sessionDone: 'Session complete.',
    dayDone: 'Today’s goal reached.',
    dayDoneDetail: 'Studied cards will come back when your memory needs them.',
    matchToday: 'Match today’s words',
    learnMore: (count) => `Learn ${n(count)} more words`,
    learnMoreNote: 'Each new word adds a few reviews over the following days.',
    goalDiscovered: (goal) => `You have discovered all ${n(goal)} words of your goal.`,
    raiseGoal: (goal) => `Go to ${n(goal)} words`,
    streak: (days) => (days === 0 ? 'Start a streak today' : `${n(days)}-day streak`),
    nextNewWord: 'Next word to discover',
    nextReview: 'Next review',
    planReviews: 'to review',
    planNew: (count) => (count === 1 ? 'new word' : 'new words'),
    goalProgress: (studied, goal) => `${n(studied)} of ${n(goal)} words discovered`,
    goalCoverage: (pct) => `Your goal covers ${percent(pct)} of the words of the Qur’an.`,
  },

  games: {
    meaningPrompt: 'What does this word mean?',
    rightAnswer: 'Correct.',
    wrongAnswer: 'Not quite: the right answer is highlighted.',
    chooseMeaning: 'Choose the meaning',
    listenWord: 'Play the word',
    listenPrompt: 'Which word did you hear?',
    chooseHeard: 'Choose the word you heard',
    listenResult: (correct, transliteration, meaning) =>
      `${correct ? 'Correct' : 'Not quite'}: ${transliteration}, “${meaning}”.`,
    matchPrompt: 'Match each word with its meaning.',
    matchDone: (mistakes) => (mistakes === 0 ? 'Done, no mistakes.' : `Done, ${n(mistakes)} mistake${s(mistakes)}.`),
    finish: 'Finish',
  },

  practice: {
    intro: 'Practise freely, as much as you like. Practice never changes your review schedule.',
    whichWords: 'Which words?',
    whichExercise: 'Which exercise?',
    sets: {
      learning: { title: 'Words in progress', help: (count) => `${n(count)} not yet acquired` },
      difficult: { title: 'Difficult words', help: (count) => `${n(count)} forgotten or rated hard` },
      today: { title: 'Today’s words', help: (count) => `${n(count)} discovered today` },
      studied: { title: 'All studied words', help: (count) => `${n(count)} in total` },
    },
    modes: {
      flashcards: { title: 'Cards', help: 'Recall the meaning, then check' },
      choice: { title: 'Multiple choice', help: 'Pick the meaning out of four' },
      listening: { title: 'Listening', help: 'Recognise the word you hear' },
      matching: { title: 'Matching', help: 'Pair words with meanings' },
    },
    noWords: 'No words in this selection yet: learn a few words in the Learn tab.',
    needAtLeast: (count) => `This exercise needs at least ${n(count)} words.`,
    start: 'Start',
    correctAnswers: 'correct answers.',
    matchedWords: 'words matched.',
    noScheduleChange: 'Practice does not change your review schedule.',
    restart: 'Play again',
    changeExercise: 'Change exercise',
    knew: 'I knew it',
    again: 'Again',
  },

  lexicon: {
    searchPlaceholder: 'Arabic, English or phonetic',
    searchLabel: 'Search for a word',
    filterLabel: 'Filter by status',
    all: 'All',
    status: { new: 'Not started', learning: 'Learning', acquired: 'Acquired' },
    empty: 'No word matches this search.',
    sheetLabel: (lemma) => `Word sheet: ${lemma}`,
    rank: (rank, total) => `Rank ${n(rank)} of ${n(total)}.`,
    nextReview: (delay) => ` Next review ${delay ? `in ${delay}` : 'today'}.`,
  },

  progress: {
    heroLabel: (goal) => `words acquired out of a goal of ${n(goal)}`,
    goalBar: (acquired, learning, unseen) => `${n(acquired)} acquired, ${n(learning)} learning, ${n(unseen)} not started`,
    acquired: (count) => `${n(count)} acquired`,
    learning: (count) => `${n(count)} learning`,
    unseen: (count) => `${n(count)} not started`,
    dueToday: 'To review today',
    newLeftToday: 'New words left today',
    studied: 'Words studied',
    coverageTitle: 'Theoretical lexical coverage',
    coverageExplain: (goalPct) =>
      `Share of the words of the Qur’an that belong to the lemmas you have acquired. Your current goal covers ${percent(goalPct)}. This measures how frequent the words you know are, not how well you understand the text, which also depends on grammar, inflected forms and context.`,
    activityTitle: (days) => `Activity over the last ${n(days)} days`,
    activityChart: (total, days) => `${n(total)} answer${s(total)} over ${n(days)} days`,
    activityDay: (day, count) => `${day}: ${n(count)} answer${s(count)}`,
    activityTotal: (total) => `${n(total)} answer${s(total)} in total over the period.`,
    footnote: (days) => `A word is acquired when the algorithm estimates you will remember it for at least ${n(days)} days.`,
  },

  account: {
    title: 'Account and sync',
    intro: 'Optional. Sign in to get your progress on all your devices. Your current progress is kept.',
    email: 'Email address',
    sendCode: 'Get a code',
    codeSent: (email) => `A code was sent to ${email}. It may take a minute to arrive.`,
    code: 'Code from the email',
    signIn: 'Sign in',
    otherEmail: 'Use another address',
    sending: 'Sending…',
    sendFailed: 'Could not send the code. Check the address or try again in a few minutes.',
    invalidCode: 'Wrong or expired code.',
    signedInAs: (email) => `Signed in as ${email}.`,
    signOut: 'Sign out',
    signOutNote: 'After signing out, your progress stays on this device.',
    status: {
      idle: '',
      synced: (time) => `Synced at ${time}.`,
      offline: 'Offline: sync will resume when the network is back.',
      error: 'Sync failed. It will retry at the next change.',
    },
  },

  settings: {
    goal: 'Vocabulary goal',
    goalHelp: 'Words are introduced from the most to the least frequent.',
    words: (count) => `${n(count)} words`,
    ofText: (pct) => `${percent(pct)} of the text`,
    newPerDay: 'New words per day',
    newPerDayHelp: 'Each new word brings reviews over the following days: 10 a day is a good pace.',
    language: 'Language',
    languageHelp: 'Language of the app and of the translations.',
    pronunciation: 'Pronunciation',
    pronunciationHelp:
      'Transliteration shown on the back, under the Arabic word, once you have tried to read it. Generated automatically from the vowel marks: a help, not a reference.',
    show: 'Show',
    hide: 'Hide',
    style: 'Style',
    styleHelp: 'How the app looks.',
    styles: { modern: 'Modern', minimal: 'Minimal' },
    backup: 'Backup',
    backupHelp:
      'Without an account, your progress is stored in this browser only. Export it regularly, especially on iPhone, where Safari may erase the data of a site left unused for several days.',
    export: 'Export progress',
    import: 'Import a backup',
    backupFileName: 'kalima-backup',
    exported: 'Backup downloaded.',
    confirmImport: 'Replace your current progress with the backup?',
    imported: (studied) => `Backup restored: ${n(studied)} words studied.`,
    importFailed: 'Import failed: this file is not a valid backup.',
    reset: 'Reset',
    resetButton: 'Erase progress',
    confirmReset: 'Erase all your progress, here and in your account if you are signed in? Settings are kept. This cannot be undone.',
    resetDone: 'Progress erased.',
    about: (lemmas, version) =>
      `${n(lemmas)} lemmas, dataset v${version}. Translations established by comparing sources (Quranic Arabic Corpus, QuranicWords…), without exhaustive validation by a specialist.`,
  },
}
