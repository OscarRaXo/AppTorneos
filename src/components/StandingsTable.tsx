import type { StandingRow } from '../standings'

interface Props {
  standings: StandingRow[]
}

const rankStyles = [
  'text-gold font-bold',        // 1°
  'text-slate-300 font-bold',   // 2°
  'text-amber-600 font-bold',   // 3°
]

export function StandingsTable({ standings }: Props) {
  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-fg-muted text-xs uppercase tracking-wider">
              <th className="text-left py-3 px-4 w-12">#</th>
              <th className="text-left py-3 px-4">Jugador</th>
              <th className="text-right py-3 px-4">Pts</th>
              <th className="text-right py-3 px-4">OMW%</th>
              <th className="text-right py-3 px-4">OOMW%</th>
              <th className="text-right py-3 px-4">GP</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row, idx) => (
              <tr
                key={row.playerId}
                className="border-b border-border/60 last:border-0 hover:bg-surface-hover transition-colors"
              >
                <td className={`py-3 px-4 ${rankStyles[idx] ?? 'text-fg-muted'}`}>
                  {idx + 1}
                </td>
                <td
                  className={`py-3 px-4 ${row.dropped ? 'line-through text-fg-muted' : ''}`}
                >
                  {row.name}
                </td>
                <td className="py-3 px-4 text-right font-bold text-gold">
                  {row.points}
                </td>
                <td className="py-3 px-4 text-right text-fg-muted">
                  {(row.omwPercent * 100).toFixed(1)}%
                </td>
                <td className="py-3 px-4 text-right text-fg-muted">
                  {(row.oomwPercent * 100).toFixed(1)}%
                </td>
                <td className="py-3 px-4 text-right text-fg-muted">{row.gamePoints}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}