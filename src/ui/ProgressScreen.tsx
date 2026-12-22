import { dailyActivity, summarizeProgress } from '../domain/progress'
import type { StudyState } from '../domain/queue'
import { ACQUIRED_STABILITY_DAYS } from '../domain/srs'
import { formatInteger, formatPercent, plural } from './format'
import { useNow } from './useNow'

const ACTIVITY_DAYS = 30

export function ProgressScreen({ studyState }: { studyState: StudyState }) {
  const now = useNow()
  const summary = summarizeProgress(studyState, now)
  const activity = dailyActivity(studyState, now, ACTIVITY_DAYS)
  const maxReviews = Math.max(1, ...activity.map((day) => day.reviews))
  const totalReviews = activity.reduce((sum, day) => sum + day.reviews, 0)

  const { acquired: acquiredInGoal, learning: learningInGoal } = summary.goalBreakdown
  const share = (value: number) => `${(value / Math.max(1, summary.goal)) * 100}%`

  return (
    <section className="progress">
      <header className="progress-hero">
        <h2 className="hero-number">{formatInteger(summary.acquired)}</h2>
        <p className="hero-label">mots acquis sur un objectif de {formatInteger(summary.goal)}</p>
      </header>

      <div className="goal-bar" role="img" aria-label={`${acquiredInGoal} acquis, ${learningInGoal} en cours, ${summary.notStarted} à découvrir`}>
        <span className="goal-bar-acquired" style={{ width: share(acquiredInGoal) }} />
        <span className="goal-bar-learning" style={{ width: share(learningInGoal) }} />
      </div>
      <ul className="goal-legend">
        <li className="legend-acquired">{formatInteger(summary.acquired)} acquis</li>
        <li className="legend-learning">{formatInteger(summary.learning)} en cours d’apprentissage</li>
        <li className="legend-unseen">{formatInteger(summary.notStarted)} à découvrir</li>
      </ul>

      <dl className="stats panel">
        <div>
          <dt>À réviser aujourd’hui</dt>
          <dd>{formatInteger(summary.dueToday)}</dd>
        </div>
        <div>
          <dt>Nouveaux mots restants aujourd’hui</dt>
          <dd>{formatInteger(summary.newToday)}</dd>
        </div>
        <div>
          <dt>Mots déjà étudiés</dt>
          <dd>{formatInteger(summary.studied)}</dd>
        </div>
      </dl>

      <section className="coverage panel">
        <h3>Couverture lexicale théorique</h3>
        <p className="coverage-value">{formatPercent(summary.acquiredCoveragePct)}</p>
        <p className="coverage-explain">
          Part des mots du Coran qui correspondent aux lemmes que vous avez acquis. Votre objectif actuel représente{' '}
          {formatPercent(summary.goalCoveragePct)}. Ce chiffre mesure la fréquence des mots connus, pas la compréhension
          du texte, qui dépend aussi de la grammaire, des formes conjuguées et du contexte.
        </p>
      </section>

      <section className="activity panel">
        <h3>Activité des {ACTIVITY_DAYS} derniers jours</h3>
        <div className="activity-chart" role="img" aria-label={`${totalReviews} réponses sur ${ACTIVITY_DAYS} jours`}>
          {activity.map((day) => (
            <span
              key={day.day}
              className="activity-bar"
              style={{ height: `${(day.reviews / maxReviews) * 100}%` }}
              title={`${day.day} : ${plural(day.reviews, 'réponse')}`}
            />
          ))}
        </div>
        <p className="activity-total">{plural(totalReviews, 'réponse')} au total sur la période.</p>
      </section>

      <p className="progress-footnote">
        Un mot est acquis quand l’algorithme estime que vous le retiendrez au moins {ACQUIRED_STABILITY_DAYS} jours.
      </p>
    </section>
  )
}
