import { dailyActivity, summarizeProgress } from '../domain/progress'
import type { StudyState } from '../domain/queue'
import { ACQUIRED_STABILITY_DAYS } from '../domain/srs'
import { useI18n } from './i18n'
import { useNow } from './useNow'

const ACTIVITY_DAYS = 30

export function ProgressScreen({ studyState }: { studyState: StudyState }) {
  const { t, format } = useI18n()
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
        <h2 className="hero-number">{format.integer(summary.acquired)}</h2>
        <p className="hero-label">{t.progress.heroLabel(summary.goal)}</p>
      </header>

      <div className="goal-bar" role="img" aria-label={t.progress.goalBar(acquiredInGoal, learningInGoal, summary.notStarted)}>
        <span className="goal-bar-acquired" style={{ width: share(acquiredInGoal) }} />
        <span className="goal-bar-learning" style={{ width: share(learningInGoal) }} />
      </div>
      <ul className="goal-legend">
        <li className="legend-acquired">{t.progress.acquired(summary.acquired)}</li>
        <li className="legend-learning">{t.progress.learning(summary.learning)}</li>
        <li className="legend-unseen">{t.progress.unseen(summary.notStarted)}</li>
      </ul>

      <dl className="stats panel">
        <div>
          <dt>{t.progress.dueToday}</dt>
          <dd>{format.integer(summary.dueToday)}</dd>
        </div>
        <div>
          <dt>{t.progress.newLeftToday}</dt>
          <dd>{format.integer(summary.newToday)}</dd>
        </div>
        <div>
          <dt>{t.progress.studied}</dt>
          <dd>{format.integer(summary.studied)}</dd>
        </div>
      </dl>

      <section className="coverage panel">
        <h3>{t.progress.coverageTitle}</h3>
        <p className="coverage-value">{format.percent(summary.acquiredCoveragePct)}</p>
        <p className="coverage-explain">{t.progress.coverageExplain(summary.goalCoveragePct)}</p>
      </section>

      <section className="activity panel">
        <h3>{t.progress.activityTitle(ACTIVITY_DAYS)}</h3>
        <div className="activity-chart" role="img" aria-label={t.progress.activityChart(totalReviews, ACTIVITY_DAYS)}>
          {activity.map((day) => (
            <span
              key={day.day}
              className="activity-bar"
              style={{ height: `${(day.reviews / maxReviews) * 100}%` }}
              title={t.progress.activityDay(day.day, day.reviews)}
            />
          ))}
        </div>
        <p className="activity-total">{t.progress.activityTotal(totalReviews)}</p>
      </section>

      <p className="progress-footnote">{t.progress.footnote(ACQUIRED_STABILITY_DAYS)}</p>
    </section>
  )
}
