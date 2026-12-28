import { cn } from '@/lib/utils'

const PIECES = Array.from({ length: 22 }, (_, index) => {
  // Steps of the golden angle spread the pieces without a visible pattern.
  const angle = index * 2.4
  const reach = 130 + (index % 5) * 48

  return {
    x: Math.round(Math.cos(angle) * reach * 1.3),
    y: Math.round(Math.sin(angle) * reach - 60),
    turn: (index % 2 ? 1 : -1) * (180 + index * 17),
  }
})

export const Confetti = () => (
  <div
    className="pointer-events-none absolute inset-0 -z-10 overflow-clip rounded-[inherit]"
    aria-hidden="true"
  >
    {PIECES.map((piece, index) => (
      <span
        key={piece.turn}
        className={cn(
          'confetti tag-top [--cut:5px] [--hole-top:7px] [--hole:2px]',
          index % 3 ? 'bg-card' : 'bg-primary',
        )}
        style={{
          '--x': `${piece.x}px`,
          '--y': `${piece.y}px`,
          '--turn': `${piece.turn}deg`,
        }}
      />
    ))}
  </div>
)
