// Rule-based transliteration of a vocalised Arabic lemma into Latin letters, in the style
// of the QUL word transliterations (macrons, ʿ, dotted letters, digraphs).
//
// Ported from the V1 project (quran-vocab, scripts/import/transliterate.ts, GPL-3.0-or-later),
// where it matched QUL on 99.2 % of the Qur'an's words without clitics. Output is generated,
// not taken from a source: the app shows it as a reading aid only.
//
// V2 change: this dataset writes the article's initial alif without a mark (الَّذِي) where
// the V1 corpus used an alif wasla (ٱلَّذِي); both are read 'a' (see ARTICLE_ALIF below).

const CONSONANTS: Record<number, string> = {
  0x0628: 'b', // ب
  0x062a: 't', // ت
  0x062b: 'th', // ث
  0x062c: 'j', // ج
  0x062d: 'ḥ', // ح
  0x062e: 'kh', // خ
  0x062f: 'd', // د
  0x0630: 'dh', // ذ
  0x0631: 'r', // ر
  0x0632: 'z', // ز
  0x0633: 's', // س
  0x0634: 'sh', // ش
  0x0635: 'ṣ', // ص
  0x0636: 'ḍ', // ض
  0x0637: 'ṭ', // ط
  0x0638: 'ẓ', // ظ
  0x0639: 'ʿ', // ع
  0x063a: 'gh', // غ
  0x0641: 'f', // ف
  0x0642: 'q', // ق
  0x0643: 'k', // ك
  0x0644: 'l', // ل
  0x0645: 'm', // م
  0x0646: 'n', // ن
  0x0647: 'h', // ه
  0x0648: 'w', // و
  0x064a: 'y', // ي
};

const HAMZAS = new Set([0x0621, 0x0623, 0x0624, 0x0625, 0x0626]); // ء أ ؤ إ ئ
const ALIF = 0x0627;
const ALIF_WASLA = 0x0671;
const LAM = 0x0644;
const ALIF_MADDA = 0x0622;
const ALIF_MAQSURA = 0x0649;
const TA_MARBUTA = 0x0629;
const WAW = 0x0648;
const YA = 0x064a;

const FATHA = 0x064e;
const DAMMA = 0x064f;
const KASRA = 0x0650;
const SHORT: Record<number, string> = { [FATHA]: 'a', [DAMMA]: 'u', [KASRA]: 'i' };
const TANWIN: Record<number, string> = { 0x064b: 'an', 0x064c: 'un', 0x064d: 'in', 0x08f0: 'an', 0x08f1: 'un', 0x08f2: 'in' };
const SHADDA = 0x0651;
const SUKUN = 0x0652;
const DAGGER_ALIF = 0x0670;
const SMALL_WAW = 0x06e5;
const SMALL_YA = 0x06e6;
const SILENT = 0x06df; // small high rounded zero: letter not pronounced
const MADDA = 0x0653; // maddah above, written on a plain alif by the corpus conversion

type Letter = { base: number; marks: Set<number> };

const isMark = (cp: number): boolean => (cp >= 0x064b && cp <= 0x065f) || cp === DAGGER_ALIF || (cp >= 0x06d6 && cp <= 0x06ed) || (cp >= 0x08f0 && cp <= 0x08ff);

function letters(form: string): Letter[] {
  const out: Letter[] = [];
  for (const ch of form) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp === 0x0640) continue; // tatweel
    if (isMark(cp) && out.length > 0) out[out.length - 1].marks.add(cp);
    else if (!isMark(cp)) out.push({ base: cp, marks: new Set() });
  }
  return out;
}

const vowelOf = (l: Letter | undefined): number | undefined =>
  l === undefined ? undefined : [FATHA, DAMMA, KASRA].find((v) => l.marks.has(v));

const hasVowel = (l: Letter | undefined): boolean =>
  l !== undefined && (vowelOf(l) !== undefined || Object.keys(TANWIN).some((t) => l.marks.has(Number(t))));

export function transliterate(form: string): string {
  const ls = letters(form);
  let out = '';
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i];
    const prev = ls[i - 1];
    const next = ls[i + 1];
    if (l.marks.has(SILENT)) continue;

    // A suffix lemma made of a bare long-vowel letter (pronoun suffixes -ū, -ī, -ā).
    if (i === 0 && !hasVowel(l) && !l.marks.has(SHADDA) && !l.marks.has(SUKUN)) {
      const bare: Record<number, string> = { [WAW]: 'ū', [YA]: 'ī', [ALIF_MAQSURA]: 'ī', [ALIF]: 'ā' };
      if (bare[l.base] && ls.slice(1).every((x) => x.marks.has(SILENT))) {
        out += bare[l.base];
        continue;
      }
    }

    let cons = '';
    const afterTanwin = prev !== undefined && Object.keys(TANWIN).some((t) => prev.marks.has(Number(t)));
    // ARTICLE_ALIF: an unmarked initial alif before lam is the article's hamzat al-wasl.
    if (i === 0 && l.base === ALIF && next?.base === LAM && !hasVowel(l) && l.marks.size === 0) {
      out += 'a';
      continue;
    }
    if (l.base === ALIF_WASLA) {
      // Initial hamzat al-wasl: 'a' before the article's lam, 'i' otherwise (verb forms VII-X, ism, ibn).
      // Imperatives of yafʿulu verbs take 'u' (damma on the letter after the first radical).
      if (i === 0) cons = next?.base === 0x0644 ? 'a' : vowelOf(ls[i + 2]) === DAMMA ? 'u' : 'i';
    } else if (l.base === ALIF_MADDA || (l.base === ALIF && i === 0 && l.marks.has(MADDA))) {
      // Alif madda, precomposed or as alif + maddah mark: a long ā (hamza + ā at word start).
      out += 'ā';
      continue;
    } else if ((l.base === ALIF || l.base === ALIF_MAQSURA) && afterTanwin && !hasVowel(l)) {
      continue; // seat of a tanwin fath
    } else if (l.base === ALIF) {
      // Long ā after a fatha (or a dagger alif already written); otherwise a seat for a vowel.
      if (vowelOf(prev) === FATHA && !hasVowel(l)) {
        out += 'ā';
        continue;
      }
      if (!hasVowel(l) && !l.marks.has(SHADDA)) continue;
    } else if (l.base === ALIF_MAQSURA) {
      // Without vowel, sukun or shadda it lengthens the previous vowel; otherwise it is a y.
      if (!hasVowel(l) && !l.marks.has(SUKUN) && !l.marks.has(SHADDA)) {
        out += vowelOf(prev) === KASRA ? 'ī' : 'ā';
        continue;
      }
      cons = 'y';
    } else if (l.base === TA_MARBUTA) {
      cons = hasVowel(l) ? 't' : 'h';
    } else if (HAMZAS.has(l.base)) {
      cons = i === 0 ? '' : "'" // hamza inside a word
    } else if (l.base === WAW && vowelOf(prev) === DAMMA && !hasVowel(l) && !l.marks.has(SUKUN) && !l.marks.has(SHADDA)) {
      out += 'ū';
      continue;
    } else if (l.base === YA && vowelOf(prev) === KASRA && !hasVowel(l) && !l.marks.has(SUKUN) && !l.marks.has(SHADDA)) {
      out += 'ī';
      continue;
    } else if (l.base === WAW && l.marks.has(DAGGER_ALIF) && !hasVowel(l)) {
      out += 'ā';
      continue;
    } else {
      cons = CONSONANTS[l.base] ?? '';
    }

    // Shadda doubles the consonant, except at word start (assimilation from the previous word)
    // and after the same consonant written without vowel (the article's lam before a sun letter).
    const doubled = l.marks.has(SHADDA) && i > 0 && !(prev?.base === l.base && !hasVowel(prev));
    out += doubled ? cons + cons : cons;
    const v = vowelOf(l);
    if (v !== undefined) out += SHORT[v];
    for (const [t, s] of Object.entries(TANWIN)) if (l.marks.has(Number(t))) out += s;
    if (l.marks.has(DAGGER_ALIF)) out += 'ā';
    if (l.marks.has(SMALL_WAW)) out += 'ū';
    if (l.marks.has(SMALL_YA)) out += 'ī';
  }
  // Collapse a short vowel directly followed by its long form (e.g. 'aā' from fatha + dagger alif).
  return out.replace(/aā/g, 'ā').replace(/uū/g, 'ū').replace(/iī/g, 'ī');
}
