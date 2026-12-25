import { Heart, Minus, Plus, X, ChevronRight, ChevronDown } from 'lucide-react'
import { memo, useEffect, useRef } from 'react'
import { useVisit } from './visit'
import { reducedMotion } from '../motion'
import { money, pairing, spent, track } from './engine'

export function Disclosure({ title, children }) {
  const content = useRef()
  const animation = useRef()
  function toggle(event) {
    const details = event.currentTarget.parentElement
    const body = content.current
    if (reducedMotion.matches) {
      animation.current?.cancel()
      animation.current = null
      details.classList.remove('collapsing')
      return
    }
    event.preventDefault()
    // Keep native details open until the final frame, including on rapid reversals.
    if (animation.current) {
      details.classList.toggle('collapsing')
      animation.current.reverse()
      return
    }
    const closing = details.open
    details.open = true
    details.classList.toggle('collapsing', closing)
    const tween = body.animate(
      [
        { height: '0px', opacity: 0 },
        { height: body.scrollHeight + 'px', opacity: 1 },
      ],
      { duration: 350, easing: 'cubic-bezier(.35,0,.2,1)', fill: 'both' },
    )
    if (closing) tween.reverse()
    animation.current = tween
    tween.onfinish = () => {
      details.open = tween.playbackRate > 0
      tween.cancel()
      details.classList.remove('collapsing')
      animation.current = null
    }
  }
  return (
    <details>
      <summary onClick={toggle}>
        {title}
        <ChevronDown />
      </summary>
      <div ref={content}>{children}</div>
    </details>
  )
}
export function Photo({ src, alt, eager = false, ...props }) {
  return (
    <img
      {...props}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      onError={(e) => (e.currentTarget.hidden = true)}
    />
  )
}
export function DishPhoto({ d, eager = false }) {
  if (!d.images[0]) return null
  return (
    <span className="dish-photo" data-photo={d.id}>
      <Photo
        src={d.images[0]}
        alt={d.photoAlt || d.name}
        style={{ objectPosition: d.photoPosition }}
        decoding="async"
        eager={eager}
      />
    </span>
  )
}
export function Step({ value, min = 1, max = 99, onChange, label }) {
  return (
    <div className="step">
      <button
        aria-label={'Decrease ' + label}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus />
      </button>
      <output key={value}>{value}</output>
      <button
        aria-label={'Increase ' + label}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus />
      </button>
    </div>
  )
}
const SavedIcon = memo(Heart)
const AddIcon = memo(Plus)

export function HeartButton({ d }) {
  const { v, favorite } = useVisit()
  const on = v.saved.includes(d.id)
  return (
    <button
      aria-label={(on ? 'Unsave ' : 'Save ') + d.name}
      aria-pressed={on}
      className="love"
      onClick={() => favorite(d.id)}
    >
      <SavedIcon key={String(on)} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Diet({ d }) {
  return (
    <span className={'diet ' + (d.dietaryType === 'Veg' ? 'veg' : 'meat')}>
      <i />
      {d.dietaryType}
    </span>
  )
}
export function QuickAdd({ d }) {
  const { bag, quantity, add } = useVisit()
  return !d.available ? (
    <span className="sold">Unavailable</span>
  ) : bag[d.id] ? (
    <Step label={d.name} value={bag[d.id]} min={0} onChange={(n) => quantity(d.id, n)} />
  ) : (
    <button className="quick" aria-label={'Add ' + d.name} onClick={() => add([d.id])}>
      Add <AddIcon />
    </button>
  )
}
// Unchanged cards can skip filter renders. The action buttons still
// subscribe to visit changes for saved state and quantities.
export const Row = memo(function Row({ d, featured = false, open }) {
  return (
    <article data-dish={d.id} className={'dish' + (featured ? ' feature' : '')}>
      <button className="read" onClick={() => open(d.id)} aria-label={'View ' + d.name}>
        <DishPhoto d={d} eager={featured} />
        <span className="line">
          <strong>{d.name}</strong>
          <i className="leader" />
          <b>{money(d.price)}</b>
        </span>
        <span className="summary">{d.description}</span>
      </button>
      <div className="row-tools">
        <Diet d={d} />
        {d.pieces && <small>{d.pieces} pcs</small>}
        {d.spiceLevel && <small>{d.spiceLevel}</small>}
        <button className="text details-link" onClick={() => open(d.id)}>
          Details <ChevronRight />
        </button>
        <HeartButton d={d} />
        <QuickAdd d={d} />
      </div>
    </article>
  )
})
export function Suggestion({ dish, qty = 1 }) {
  const { v, bag, add, change, open } = useVisit()
  const cost = dish ? dish.price * qty : 0
  const d = pairing(v, dish ? [dish.id] : Object.keys(bag), cost)
  useEffect(() => {
    if (d) track('recommendation_viewed', { id: d.id })
  }, [d])
  if (!d || (dish && !dish.available)) return null
  return (
    <aside className="suggest">
      <div className="line">
        <h3>Goes well with</h3>
        <button
          aria-label={'Dismiss ' + d.name}
          onClick={() => {
            track('recommendation_dismissed', { id: d.id })
            change({ dismissed: [...v.dismissed, d.id] })
          }}
        >
          <X />
        </button>
      </div>
      <div className="line">
        <button className="text" onClick={() => open(d.id)}>
          {d.name} · +{money(d.price)}
        </button>
        <button
          className="quick"
          aria-label={'Add ' + d.name + ' recommendation'}
          onClick={() => {
            add([d.id])
            track('recommendation_accepted', { id: d.id })
          }}
        >
          Add <Plus />
        </button>
      </div>
      <small>
        {dish ? 'Dish and side' : 'Visit total with this extra'} ·{' '}
        {money((dish ? cost : spent(v)) + d.price)}
      </small>
    </aside>
  )
}
