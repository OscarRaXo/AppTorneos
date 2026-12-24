import { useEffect, useMemo, useState, type CSSProperties } from 'react'

const COLORS = ['#f5b942', '#ffd97a', '#d99a1f', '#fbbf24', '#f59e0b', '#fde68a']

interface Piece {
  id: number
  left: number
  delay: number
  duration: number
  color: string
  size: number
  drift: number
  rotation: number
}

interface Props {
  tournamentId: number
  showDuration?: number
}

export function ChampionConfetti({ tournamentId, showDuration = 6000 }: Props) {
  const storageKey = `champion-confetti-${tournamentId}`

  // Se lee UNA vez en el primer render. Si ya se mostró en esta sesión, arranca en false.
  const [visible, setVisible] = useState<boolean>(
    () => !sessionStorage.getItem(storageKey)
  )

  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: 60 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.5,
        duration: 2.5 + Math.random() * 2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: 6 + Math.random() * 8,
        drift: (Math.random() - 0.5) * 200,
        rotation: 360 + Math.random() * 720,
      })),
    []
  )

  useEffect(() => {
    if (!visible) return
    sessionStorage.setItem(storageKey, '1')
    const t = setTimeout(() => setVisible(false), showDuration)
    return () => clearTimeout(t)
  }, [visible, storageKey, showDuration])

  if (!visible) return null

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-50"
      aria-hidden="true"
    >
      {pieces.map((p) => {
        const style = {
          left: `${p.left}%`,
          width: `${p.size}px`,
          height: `${p.size * 0.6}px`,
          backgroundColor: p.color,
          animationDelay: `${p.delay}s`,
          animationDuration: `${p.duration}s`,
          '--confetti-drift': `${p.drift}px`,
          '--confetti-rotation': `${p.rotation}deg`,
        } as CSSProperties
        return <span key={p.id} className="absolute top-0 animate-confetti" style={style} />
      })}
    </div>
  )
}