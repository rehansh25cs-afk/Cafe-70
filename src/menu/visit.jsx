import { createContext, useCallback, useContext, useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { restaurant } from '../data/restaurant'
import { byId } from '../data/menu'
import { defaults, track } from './engine'

const context = createContext(null)
export const useVisit = () => useContext(context)
function fresh() {
  return {
    filters: { ...defaults },
    people: 2,
    budget: null,
    bag: {},
    extra: {},
    history: [],
    saved: [],
    dismissed: [],
    round: false,
  }
}
function load(key) {
  try {
    const record = JSON.parse(sessionStorage.getItem(key))
    if (record && Date.now() - record.time < 7200000) return record.value
  } catch {}
  return fresh()
}
export function Visit({ children, table }) {
  const key = restaurant.id + ':' + table
  const [v, set] = useState(() => load(key))
  const [undo, setUndo] = useState(null)
  const [notice, announce] = useState('')
  const [added, setAdded] = useState(null)
  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(null), 1750)
    return () => clearTimeout(timer)
  }, [added])
  const [compare, setCompare] = useState([])
  const nav = useNavigate(),
    loc = useLocation()
  const query = new URLSearchParams(loc.search)
  const id = query.get('dish')
  const view = query.get('view')
  const panel = Object.hasOwn(byId, id)
    ? 'dish'
    : view === 'dish' || (view === 'help' && !restaurant.recommendations)
      ? null
      : view
  const current = v.round ? 'extra' : 'bag'
  const bag = v[current]
  const change = (patch) => set((old) => ({ ...old, ...patch }))
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), value: v }))
      sessionStorage.setItem(restaurant.id + '-table', table)
    } catch {}
  }, [v, key, table])
  const category = query.get('category')
  const overlay = loc.state?.overlay
  const open = useCallback(
    (view, replace = false) => {
      const params = new URLSearchParams({ table })
      if (category !== null) params.set('category', category)
      if (view) params.set(Object.hasOwn(byId, view) ? 'dish' : 'view', view)
      nav({ search: '?' + params }, { replace, state: { overlay: view && (!replace || overlay) } })
    },
    [category, nav, overlay, table],
  )
  const close = () => (loc.state?.overlay ? nav(-1) : open(null, true))
  function modify(contents, removed = false) {
    setUndo(removed ? { current, previous: bag } : null)
    change({ [current]: contents })
  }
  function add(ids, qty = 1, target = current) {
    if (!ids.every((k) => byId[k]?.available)) return
    const next = { ...v[target] }
    ids.forEach((k) => {
      next[k] = (next[k] || 0) + qty
      track('dish_added', { id: k, qty })
    })
    setUndo(null)
    change({ [target]: next, round: target === 'extra' })
    setAdded(ids)
    announce(ids.map((k) => byId[k].name).join(' and ') + ' added to my list.')
  }
  function quantity(k, q) {
    setAdded(null)
    const next = { ...bag }
    if (q > 0) next[k] = q
    else delete next[k]
    track(q > bag[k] ? 'dish_added' : 'dish_removed', { id: k })
    modify(next, !q)
  }
  function favorite(k) {
    const saved = v.saved.includes(k)
    change({ saved: saved ? v.saved.filter((i) => i !== k) : [...v.saved, k] })
    if (!saved) track('dish_saved', { id: k })
    else setCompare((prev) => prev.filter((i) => i !== k))
    announce(saved ? 'Removed from saved dishes' : 'Dish saved')
  }
  function confirm() {
    if (!Object.keys(bag).length) return
    track(v.round || v.history.length ? 'additional_item_recorded' : 'initial_order_recorded')
    set((old) =>
      Object.keys(old[current]).length
        ? { ...old, [current]: {}, history: [...old.history, old[current]], round: true }
        : old,
    )
    setUndo(null)
    open('wait', true)
  }
  function reset() {
    setAdded(null)
    set(fresh())
    setUndo(null)
    setCompare([])
    open(null, true)
  }
  return (
    <context.Provider
      value={{
        v,
        change,
        bag,
        current,
        undo,
        modify,
        add,
        added,
        notice,
        quantity,
        favorite,
        open,
        close,
        panel,
        id,
        table,
        compare,
        setCompare,
        confirm,
        reset,
      }}
    >
      {children}
      <span className="sr-only" role="status" hidden={!!panel}>
        {notice}
      </span>
    </context.Provider>
  )
}
