import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useVisit } from './visit'
import { byId } from '../data/menu'
import { restaurant } from '../data/restaurant'
import { eligible, money, total, remaining, track } from './engine'
import { Disclosure, Step, Suggestion, Photo } from './Items'

function Lines({ items }) {
  return Object.entries(items).map(([id, n]) => (
    <div className="line order-line" key={id}>
      <span>
        {n} × {byId[id].name}
      </span>
      <b>{money(n * byId[id].price)}</b>
    </div>
  ))
}
export function MyList({ browse }) {
  const { v, bag, change, open, modify, quantity, undo, current, added } = useVisit()
  const other = v.round ? 'bag' : 'extra'
  const sum = total(bag)
  return (
    <>
      {undo?.current === current && (
        <div className="line undo">
          Removed from list
          <button className="text" onClick={() => modify(undo.previous)}>
            Undo
          </button>
        </div>
      )}
      {sum ? (
        <>
          {Object.entries(bag).map(([id, n]) => {
            const d = byId[id]
            return (
              <article className={'order-item' + (added?.includes(id) ? ' added' : '')} key={id}>
                <div className="line">
                  <strong>{d.name}</strong>
                  <b>{money(d.price * n)}</b>
                </div>
                <div className="line">
                  <small>{money(d.price)} each</small>
                  <Step label={d.name} value={n} onChange={(q) => quantity(id, q)} />
                  <button aria-label={'Remove ' + d.name} onClick={() => quantity(id, 0)}>
                    <Trash2 />
                  </button>
                </div>
              </article>
            )
          })}
          <div className="line">
            <button className="text" onClick={() => modify({}, true)}>
              Clear list
            </button>
            <strong>Subtotal · {money(sum)}</strong>
          </div>
          <Suggestion />
        </>
      ) : (
        <p>{v.round ? 'Nothing new to order.' : 'Your list is empty.'}</p>
      )}
      {v.budget !== null && (
        <div className="line">
          <small>
            {money(Math.abs(remaining(v)))} {remaining(v) < 0 ? 'over budget' : 'remaining'}
          </small>
          <button className="text" onClick={() => open('help')}>
            Edit budget
          </button>
        </div>
      )}
      {!!total(v[other]) && (
        <button className="text" onClick={() => change({ round: !v.round })}>
          View {v.round ? 'original list' : 'extras'} · {money(total(v[other]))}
        </button>
      )}
      {v.history.length > 0 && (
        <Disclosure title={'Already ordered · ' + money(v.history.reduce((n, b) => n + total(b), 0))}>
          {v.history.map((items, i) => (
            <section key={i}>
              <Lines items={items} />
            </section>
          ))}
        </Disclosure>
      )}
      <button className="text" onClick={() => open('wait', true)}>
        While you wait
      </button>
      <div className="sheet-foot">
        <button className="text" onClick={browse}>
          Continue browsing
        </button>
        {!!sum && (
          <button
            className="primary"
            onClick={() => {
              track('waiter_view_opened')
              open('waiter')
            }}
          >
            Show waiter
          </button>
        )}
      </div>
    </>
  )
}
export function WaiterView() {
  const { bag, confirm, table, open } = useVisit()
  if (!total(bag))
    return (
      <button className="text" onClick={() => open('list', true)}>
        Return to list
      </button>
    )
  return (
    <div className="handoff">
      <h2>Table {table}</h2>
      <Lines items={bag} />
      <div className="line">
        <strong>Subtotal</strong>
        <b>{money(total(bag))}</b>
      </div>
      <p>Confirm after speaking to your waiter. Nothing is sent to the kitchen.</p>
      <button className="primary" onClick={confirm}>
        I’ve ordered with the waiter
      </button>
      <button className="text" onClick={() => open('list', true)}>
        Back to editing
      </button>
    </div>
  )
}
export function Waiting({ browse }) {
  const { v, open, add } = useVisit()
  const [choice, set] = useState('')
  const { specials, photos } = restaurant
  const items = restaurant.recommendations
    ? specials.ids.map((id) => byId[id]).filter((d) => eligible(v, d))
    : []
  return (
    <>
      {items.length > 0 ? (
        <>
          <h2>{specials.name}</h2>
          <p>Something extra at regular menu prices.</p>
          <Photo
            className="pair"
            width="754"
            height="873"
            src={photos.waiting}
            alt="A table under the café’s orange lamps"
          />
          {items.map((d) => (
            <label className="line choice" key={d.id}>
              <input
                type="radio"
                name="extra"
                value={d.id}
                checked={choice === d.id}
                onChange={() => set(d.id)}
              />
              {d.name}
              <b>{money(d.price)}</b>
            </label>
          ))}
          <button
            className="primary"
            disabled={!choice}
            onClick={() => {
              if (!items.some((d) => d.id === choice)) return
              add([choice], 1, 'extra')
              open('list', true)
            }}
          >
            {choice ? 'Add ' + byId[choice].name + ' · ' + money(byId[choice].price) : 'Select an item'}
          </button>
        </>
      ) : (
        <>
          <h2>Enjoy your meal.</h2>
          <p>
            {Number.isFinite(remaining(v))
              ? 'Your remaining budget is ' + money(Math.max(0, remaining(v))) + '. '
              : ''}
            Your list is here whenever you need it.
          </p>
          {v.budget !== null && (
            <button className="text" onClick={() => open('help')}>
              Edit budget
            </button>
          )}
        </>
      )}
      <div className="line">
        <button className="text" onClick={() => open('list', true)}>
          My list
        </button>
        <button className="text" onClick={browse}>
          Back to menu
        </button>
      </div>
    </>
  )
}
