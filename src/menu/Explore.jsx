import { useState, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'
import { byId, categories } from '../data/menu'
import { restaurant } from '../data/restaurant'
import { defaults, money, options, spent, remaining, track } from './engine'
import { useVisit } from './visit'
import { Diet, Disclosure, HeartButton, Photo, QuickAdd, Row, Step, Suggestion } from './Items'

export function DishDetails() {
  const { v, id, open, add } = useVisit(),
    d = byId[id]
  const [qty, setQty] = useState(1),
    [people, setPeople] = useState(v.people)
  const pieces = d.pieces * qty,
    rest = pieces % people
  useEffect(() => track('dish_viewed', { id }), [id])
  return (
    <>
      {d.images[0] && <Photo src={d.images[0]} alt={d.name} width="1200" height="800" eager />}
      <div className="line">
        <h2>{d.name}</h2>
        <b>{money(d.price)}</b>
      </div>
      <div className="line">
        <Diet d={d} />
        {d.pieces && <span>{d.pieces} pieces</span>}
        {d.portionSize}
        <HeartButton d={d} />
      </div>
      <p>{d.description}</p>
      {d.ingredients.length > 0 && (
        <>
          <h3>Key ingredients</h3>
          <p>{d.ingredients.join(', ')}</p>
        </>
      )}
      {d.pieces && (
        <section className="portion">
          <div className="line">
            <b>Sharing between</b>
            <Step label="people" value={people} max={20} onChange={setPeople} />
          </div>
          <p aria-live="polite">
            {pieces} pieces · {Math.floor(pieces / people)} each
            {rest ? ' with ' + rest + ' remaining' : ''}
          </p>
          <small>{money((d.price * qty) / people)} per person if split equally</small>
        </section>
      )}
      <Disclosure title="Ingredients &amp; dietary questions">
        {d.spiceLevel && <p>Spice level · {d.spiceLevel}</p>}
        {d.calories != null && <p>{d.calories} kcal</p>}
        {d.nutritionalInformation && <p>{d.nutritionalInformation}</p>}
        {d.allergens && <p>Contains {d.allergens.join(', ')}</p>}
        {d.customizationOptions.map((o) => (
          <p key={o}>{o}</p>
        ))}
        <p>Ask our staff about the full recipe, spice level and any allergies before ordering.</p>
      </Disclosure>
      <Suggestion dish={d} qty={qty} />
      {remaining(v) < qty * d.price && <p>This would go over your table budget.</p>}
      <div className="sheet-foot">
        <Step label="quantity" value={qty} onChange={setQty} />
        <button
          disabled={!d.available}
          className="primary"
          onClick={() => {
            add([id], qty)
            open('list', true)
          }}
        >
          {d.available ? 'Add to my list · ' + money(qty * d.price) : 'Unavailable'}
        </button>
      </div>
    </>
  )
}
function DietSelect({ value, set }) {
  return (
    <label>
      Dietary preference
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="">All dishes</option>
        <option value="Veg">Vegetarian only</option>
        <option value="Non-veg">Non-vegetarian only</option>
      </select>
    </label>
  )
}
export function Filters({ dismiss }) {
  const { v, change } = useVisit()
  const [f, set] = useState(v.filters)
  const edit = (patch) => set({ ...f, ...patch })
  return (
    <form
      className="settings"
      onSubmit={(e) => {
        e.preventDefault()
        change({ filters: f })
        track('filter_applied')
        dismiss()
      }}
    >
      <DietSelect value={f.diet} set={(diet) => edit({ diet })} />
      <label>
        Maximum per dish (₹)
        <input
          type="number"
          min="1"
          placeholder="Any price"
          inputMode="numeric"
          value={f.max}
          onChange={(e) => edit({ max: e.target.value })}
        />
      </label>
      <label>
        Category
        <select value={f.category} onChange={(e) => edit({ category: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Sort by
        <select value={f.sort} onChange={(e) => edit({ sort: e.target.value })}>
          <option value="">Recommended</option>
          <option value="low">Price · low to high</option>
          <option value="high">Price · high to low</option>
        </select>
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={f.available}
          onChange={(e) => edit({ available: e.target.checked })}
        />
        Available only
      </label>
      <div className="sheet-foot">
        <button className="text" type="button" onClick={() => set(defaults)}>
          Reset
        </button>
        <button className="primary">Apply filters</button>
      </div>
    </form>
  )
}
export function Help({ browse }) {
  const { v, change, open, add } = useVisit()
  const [amount, setAmount] = useState(String(v.budget ?? 300)),
    [diet, setDiet] = useState(v.filters.diet)
  const [people, setPeople] = useState(v.people),
    [mood, setMood] = useState(''),
    [index, setIndex] = useState(0)
  const [edit, setEdit] = useState(true)
  const draft = { ...v, budget: +amount, filters: { ...v.filters, diet } }
  const choices = options(draft, mood),
    pick = choices[index % choices.length]
  const sum = pick?.reduce((n, d) => n + d.price, 0)
  const valid = /^[1-9]\d{0,6}$/.test(amount)
  const apply = () => {
    change({ budget: +amount, people, filters: draft.filters })
    track('help_me_choose_used')
  }
  return (
    <>
      {edit ? (
        <div className="settings" onChange={() => setIndex(0)}>
          <div className="line">
            <b>People eating</b>
            <Step label="people" value={people} max={20} onChange={setPeople} />
          </div>
          <label>
            Total table budget (₹)
            <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <DietSelect value={diet} set={setDiet} />
          <label>
            In the mood for
            <select value={mood} onChange={(e) => setMood(e.target.value)}>
              <option value="">Surprise me</option>
              {Object.keys(restaurant.moods).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <div className="line">
            <button
              disabled={!valid}
              className="text"
              onClick={() => {
                apply()
                setEdit(false)
              }}
            >
              Save preferences
            </button>
            {v.budget !== null && (
              <button
                className="text"
                onClick={() => {
                  change({ budget: null })
                  browse()
                }}
              >
                Remove budget
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="line">
          {people} guests · {money(+amount)}
          <button className="text" onClick={() => setEdit(true)}>
            Edit preferences
          </button>
        </div>
      )}
      {!valid ? (
        <p role="alert">Enter a positive whole amount in rupees.</p>
      ) : !pick ? (
        <p>
          No new dishes fit these preferences. You have {money(Math.max(0, remaining(draft)))} left after
          selected and previous items. Try changing the budget or filters.
        </p>
      ) : (
        <>
          <h2>
            {pick.map((d) => d.id).join() === 'white,red'
              ? 'One of each?'
              : pick.length === 2
                ? 'A pairing to try'
                : 'A single pick'}
          </h2>
          <p>
            {mood ? mood + ' picks for your table. ' : ''}
            {pick[0].id === 'white' && pick[1]?.id === 'red'
              ? 'Compare creamy white sauce with tangy tomato. '
              : ''}
            {diet ? diet + ' · ' : ''}
            {money(remaining(draft) - sum)} remaining.
          </p>
          {pick[0].id === 'white' && pick[1]?.id === 'red' && (
            <Photo
              className="pair"
              src={restaurant.photos.pair}
              alt="Red and white sauce pasta"
              width="556"
              height="709"
            />
          )}
          {pick.map((d) => (
            <button
              className="line choice"
              key={d.id}
              onClick={() => {
                apply()
                open(d.id)
              }}
            >
              {d.name}
              <b>{money(d.price)}</b>
              <ChevronRight />
            </button>
          ))}
          <div className="line">
            <b>Total {money(sum)}</b>
            <span>{money(sum / people)} each</span>
          </div>
          {spent(v) > 0 && <small>Already selected or ordered · {money(spent(v))}</small>}
          <div className="sheet-foot">
            {choices.length > 1 && (
              <button className="text" onClick={() => setIndex(index + 1)}>
                Try another
              </button>
            )}
            <button
              className="primary"
              onClick={() => {
                apply()
                add(pick.map((d) => d.id))
                open('list', true)
              }}
            >
              {pick.length === 2 ? 'Add both' : 'Add dish'} · {money(sum)}
            </button>
          </div>
        </>
      )}
    </>
  )
}
export function Saved() {
  const { v, compare, setCompare, open } = useVisit()
  if (!v.saved.length) return <p>Tap the heart by a dish to keep it here for this visit.</p>
  return (
    <>
      {v.saved.length > 1 && <p>Select two or three dishes to compare.</p>}
      {v.saved.map((k) => (
        <section key={k}>
          <Row d={byId[k]} />
          {v.saved.length > 1 && (
            <label className="check">
              <input
                type="checkbox"
                checked={compare.includes(k)}
                disabled={compare.length === 3 && !compare.includes(k)}
                onChange={(e) =>
                  setCompare(e.target.checked ? [...compare, k] : compare.filter((x) => x !== k))
                }
              />
              Compare {byId[k].name}
            </label>
          )}
        </section>
      ))}
      {v.saved.length > 1 && (
        <div className="sheet-foot">
          <button className="primary" disabled={compare.length < 2} onClick={() => open('compare')}>
            Compare ({compare.length})
          </button>
        </div>
      )}
    </>
  )
}
export function Comparison() {
  const { compare, open } = useVisit()
  if (compare.length < 2)
    return (
      <button className="text" onClick={() => open('saved', true)}>
        Select saved dishes
      </button>
    )
  const choices = compare.map((k) => byId[k])
  return (
    <div className="compare">
      <table>
        <tbody>
          {['Dish', 'Price', 'Portion', 'Ingredients', 'Diet', 'Spice', 'Calories', 'My list'].map(
            (label) => (
              <tr key={label}>
                {choices.map((d) => (
                  <td key={d.id}>
                    <small>{label}</small>
                    {{
                      Dish: <strong>{d.name}</strong>,
                      Price: money(d.price),
                      Portion: d.pieces ? d.pieces + ' pcs' : d.portionSize,
                      Ingredients: d.ingredients.join(', '),
                      Diet: d.dietaryType,
                      Spice: d.spiceLevel,
                      Calories: d.calories,
                      'My list': <QuickAdd d={d} />,
                    }[label] ?? 'Ask staff'}
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
      <button className="primary" onClick={() => open('list')}>
        View my list
      </button>
    </div>
  )
}
