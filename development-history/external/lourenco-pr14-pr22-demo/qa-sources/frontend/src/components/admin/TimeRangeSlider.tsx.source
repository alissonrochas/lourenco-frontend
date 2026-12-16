import { Slider } from '@base-ui/react/slider'
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatTime } from '@/lib/booking'

// One position every ten minutes. The last one is 23:59 instead of 24:00.
const dayEnd = 144
const toMinutes = (position: number) => Math.min(position * 10, 1439)
const toPosition = (minutes: number) => Math.min(Math.ceil(minutes / 10), dayEnd)

/** One track, the whole day by default: the left handle is the start and the right one the end. */
export function TimeRangeSlider({
  label,
  labels,
  context = '',
  start,
  end,
  from = 0,
  to = 1439,
  minimumMinutes,
  disabled,
  onChange,
}: {
  label: string
  labels: [start: string, end: string]
  /** Completes the handle names when several sliders are shown. */
  context?: string
  start: string
  end: string
  /** The part of the day shown on the track, in minutes. It must include both times. */
  from?: number
  to?: number
  minimumMinutes: number
  disabled: boolean
  onChange: (start: string, end: string) => void
}) {
  const times = [Number(start), Number(end)]
  const names = labels.map((text) => `${text}${context}`)
  const positions = times.map(toPosition)
  const first = toPosition(from)
  const last = toPosition(to)
  // In a short range the handles overlap. At either end of the track, the one that can still
  // move stays on top; elsewhere the last one used does.
  const onTop = positions[1] === last ? 0 : positions[0] === first ? 1 : null

  /** The times after moving to these positions, or null when they are not allowed. */
  function moved(next: readonly number[]) {
    if (next.some((position) => position < first || position > last)) return null
    // Only the handle that moved changes, so a stored 24:00 stays until it is moved.
    const [startTime, endTime] = times.map((time, index) =>
      next[index] === positions[index] ? time : toMinutes(next[index]),
    )
    return endTime - startTime < minimumMinutes
      ? null
      : ([String(startTime), String(endTime)] as const)
  }
  function move(next: readonly number[]) {
    const range = moved(next)
    if (range) onChange(...range)
  }
  const nudged = (index: number, change: number) =>
    positions.map((position, i) => (i === index ? position + change : position))

  return (
    <div className="time-slider">
      <div className="time-slider-values">
        {names.map((name, index) => (
          <div key={name} className="time-slider-value">
            <span>{labels[index]}</span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={`${name} mais cedo`}
              disabled={disabled || !moved(nudged(index, -1))}
              onClick={() => move(nudged(index, -1))}
            >
              <Minus aria-hidden="true" />
            </Button>
            <output>{formatTime(times[index])}</output>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={`${name} mais tarde`}
              disabled={disabled || !moved(nudged(index, 1))}
              onClick={() => move(nudged(index, 1))}
            >
              <Plus aria-hidden="true" />
            </Button>
          </div>
        ))}
      </div>
      <Slider.Root
        aria-label={label}
        value={positions}
        min={first}
        max={last}
        step={1}
        largeStep={6}
        minStepsBetweenValues={minimumMinutes / 10}
        thumbCollisionBehavior="none"
        disabled={disabled}
        onValueChange={move}
      >
        <Slider.Control className="time-slider-control">
          <Slider.Track className="time-slider-track">
            <Slider.Indicator className="time-slider-fill" />
            {names.map((name, index) => (
              <Slider.Thumb
                key={name}
                index={index}
                className="time-slider-thumb"
                style={onTop === index ? { zIndex: 3 } : undefined}
                getAriaLabel={() => name}
                getAriaValueText={() => formatTime(times[index])}
              />
            ))}
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <div className="time-slider-limits" aria-hidden="true">
        <span>{formatTime(toMinutes(first))}</span>
        <span>{formatTime(toMinutes(last))}</span>
      </div>
    </div>
  )
}
