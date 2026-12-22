import vocab from './data/vocab.json'
import type { VocabDataset } from './domain/vocab'

const dataset = vocab as VocabDataset

// Temporary debug view: checks that the dataset loads and that Arabic renders well.
function App() {
  return (
    <main className="debug">
      <h1>Quran Vocab — données ({dataset.entries.length} lemmes, v{dataset.datasetVersion})</h1>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Lemme</th>
            <th>Traduction</th>
            <th>Catégorie</th>
            <th>Racine</th>
            <th>Occ.</th>
          </tr>
        </thead>
        <tbody>
          {dataset.entries.map((entry) => (
            <tr key={entry.id}>
              <td>{entry.rank}</td>
              <td lang="ar" dir="rtl" className="arabic">
                {entry.lemma}
              </td>
              <td>{entry.translations.fr.flashcard}</td>
              <td>{entry.verbForm ?? entry.category}</td>
              <td lang="ar" dir="rtl">
                {entry.root ?? '—'}
              </td>
              <td>{entry.occurrences}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}

export default App
