const TILTS = [-2.5, 1.5, -1, 2.5, -1.5, 2, -2]

const CELL =
  'bunting flex shrink-0 basis-[calc(100%/var(--per-row))] justify-center'

export const TagString = ({
  names,
  groupSize,
}: {
  names: string[]
  groupSize: number
}) => (
  <ul
    className="flex flex-wrap gap-y-3"
    // Five to a row where four would leave one tag alone on the last string.
    style={{ '--per-row': groupSize % 4 === 1 ? 5 : 4 }}
  >
    {names.map((name, index) => (
      <li key={name} className={CELL}>
        <div
          className="hung"
          style={{
            '--tilt': `${TILTS[index % TILTS.length]}deg`,
            '--i': index,
          }}
        >
          <span className="tag-top grid h-full content-end bg-primary px-1 pt-7 pb-2.5 text-center text-[0.8125rem] leading-[1.15] font-bold text-primary-foreground [--cut:14px] [--hole-top:15px] [--hole:5px] max-[359px]:px-0.5">
            <span className="line-clamp-3 wrap-anywhere">{name}</span>
          </span>
        </div>
      </li>
    ))}
    {Array.from({ length: groupSize - names.length }, (_, index) => (
      <li key={`waiting-${index}`} className={CELL} aria-hidden="true">
        <div className="hung waiting">
          <div className="h-full rounded-lg border-2 border-dashed border-input" />
        </div>
      </li>
    ))}
  </ul>
)
