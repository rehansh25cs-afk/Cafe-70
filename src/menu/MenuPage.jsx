import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { useDialogScroll } from '../useDialogScroll'
import {
  Search,
  House,
  Heart,
  SlidersHorizontal,
  List,
  NotebookText,
  Utensils,
  X,
  ArrowRight,
  Check,
} from 'lucide-react'
import { Visit, useVisit } from './visit'
import { restaurant } from '../data/restaurant'
import { categories } from '../data/menu'
import { defaults, total, money, count, search, track } from './engine'
import { Photo, Row } from './Items'
import { Comparison, DishDetails, Filters, Help, Saved } from './Explore'
import { MyList, WaiterView, Waiting } from './Orders'
import '../styles/menu.css'

function Categories({ names, jump }) {
  const [active, set] = useState(names[0])
  const { open } = useVisit()
  const nav = useRef()
  const signature = names.join(',')
  useLayoutEffect(() => {
    const sections = [...document.querySelectorAll('[data-category]')]
    let frame
    function update() {
      frame = null
      const edge = nav.current.offsetHeight + 12
      const visible = sections.filter((s) => s.getBoundingClientRect().top <= edge)
      const last = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      set((last ? sections.at(-1) : visible.at(-1) || sections[0])?.dataset.category)
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', queue)
    window.addEventListener('resize', queue)
    return () => {
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      cancelAnimationFrame(frame)
    }
  }, [signature])
  useEffect(() => {
    const node = nav.current.querySelector('[aria-current]')
    if (node) {
      const rail = node.parentNode
      rail.scrollTo({
        left: node.offsetLeft - (rail.clientWidth - node.clientWidth) / 2,
        behavior: 'instant',
      })
      track('category_viewed', { category: active })
    }
  }, [active, signature])
  return (
    <nav ref={nav} className="category-nav" aria-label="Menu categories">
      <div>
        {names.map((c) => (
          <button key={c} aria-current={active === c ? 'true' : undefined} onClick={() => jump(c)}>
            {c}
          </button>
        ))}
      </div>
      <button aria-label="All categories" onClick={() => open('categories')}>
        <List />
      </button>
    </nav>
  )
}
const panels = {
  dish: ['Dish details', DishDetails],
  saved: ['Saved dishes', Saved],
  compare: ['Compare dishes', Comparison],
  filters: ['Filters', Filters],
  help: ['Help me choose', Help],
  list: ['My list', MyList],
  waiter: ['Show waiter', WaiterView],
  wait: ['While you wait', Waiting],
  categories: ['All categories'],
  venue: ['About the café'],
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const mobile = () => matchMedia('(max-width: 767px)').matches
function Sheet({ names, jump, clear }) {
  const { close, open, panel, id, v, reset, added, notice } = useVisit()
  const ref = useRef(),
    touch = useRef()
  const [title, Content] = panels[panel]
  useDialogScroll(ref)
  const previousHeight = useRef(0)
  useLayoutEffect(() => {
    const el = ref.current,
      focus = document.activeElement
    el.showModal()
    return () => {
      el.close()
      focus?.focus({ preventScroll: true })
    }
  }, [])
  useLayoutEffect(() => {
    const el = ref.current
    const previous = previousHeight.current
    el.classList.remove('closing')
    el.scrollTop = 0
    el.querySelector('header button').focus({ preventScroll: true })
    const observer = new ResizeObserver(() => {
      previousHeight.current = el.offsetHeight
    })
    observer.observe(el)
    const motion = gsap.context(() => {
      if (reduced()) return
      if (previous) {
        gsap.fromTo(
          el,
          { height: previous },
          {
            height: el.offsetHeight,
            duration: 0.35,
            ease: 'power3.out',
            clearProps: 'height',
          },
        )
        gsap.from('.sheet-body', {
          opacity: 0,
          y: 10,
          duration: 0.3,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        })
      } else
        gsap.fromTo(
          el,
          mobile() ? { yPercent: 85, opacity: 0.35 } : { y: 38, scale: 0.95, opacity: 0 },
          {
            yPercent: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'power3.out',
            duration: 0.43,
            clearProps: 'transform,opacity',
          },
        )
      if (panel === 'dish') {
        gsap.from('.sheet-body > :is(img, .line, p, h3):not(header)', {
          opacity: 0,
          y: 12,
          duration: 0.32,
          delay: 0.09,
          stagger: 0.035,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        })
      }
    }, el)
    return () => {
      observer.disconnect()
      gsap.killTweensOf(el)
      motion.revert()
      // The same native dialog may be reused after closing a nested panel.
      gsap.set(el, { clearProps: 'opacity,transform,height' })
    }
  }, [panel, id])
  function exit(done) {
    const el = ref.current
    if (el.classList.contains('closing')) return
    if (reduced()) return done()
    el.classList.add('closing')
    gsap.to(el, {
      ...(mobile() ? { yPercent: 100 } : { y: 22, scale: 0.97 }),
      opacity: 0,
      duration: 0.22,
      ease: 'power2.in',
      overwrite: true,
      onComplete: done,
    })
  }
  const dismiss = () => exit(close)
  const browse = () => exit(() => open(null, true))
  return (
    <dialog
      ref={ref}
      className={'sheet ' + panel}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target !== ref.current) return
        const { left, right, top, bottom } = ref.current.getBoundingClientRect()
        if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dismiss()
      }}
      onTouchStart={(e) => (touch.current = ref.current.scrollTop <= 0 ? e.touches[0] : null)}
      onTouchEnd={(e) => {
        const t = e.changedTouches[0],
          s = touch.current
        if (s && t.clientY - s.clientY > 90 && Math.abs(t.clientX - s.clientX) < 65) dismiss()
      }}
    >
      <div className="sheet-body" key={panel + id}>
        <header className="line">
          <h1>{panel === 'list' && v.round ? 'New items' : title}</h1>
          <span className="sr-only" role="status">
            {notice}
          </span>
          {added && ['dish', 'list', 'compare', 'saved'].includes(panel) && (
            <span className="added-mark" key={added.join()} aria-hidden="true">
              <Check /> Added
            </span>
          )}
          <button aria-label="Close" onClick={dismiss}>
            <X />
          </button>
        </header>
        {Content ? (
          <Content dismiss={dismiss} browse={browse} />
        ) : panel === 'categories' ? (
          <>
            {names.map((c) => (
              <button
                className="choice line"
                key={c}
                onClick={() =>
                  exit(() => {
                    close()
                    requestAnimationFrame(() => requestAnimationFrame(() => jump(c)))
                  })
                }
              >
                {c}
                <ArrowRight />
              </button>
            ))}
            <div className="line">
              <button className="text" onClick={() => open('wait', true)}>
                While you wait
              </button>
              <button className="text" onClick={() => open('saved', true)}>
                Saved dishes
              </button>
            </div>
            <Link to="/">
              <House /> Café home
            </Link>
          </>
        ) : (
          <>
            <h2>{restaurant.name}</h2>
            <p>{restaurant.location} · Menu preview</p>
            <Photo src={restaurant.photos.room} alt="Inside the café" />
            <p>Check prices and availability with staff. Your selections stay on this device.</p>
            <Link to="/">Café homepage &amp; photo credits</Link>
            <button
              className="text"
              onClick={() => {
                reset()
                clear()
              }}
            >
              Reset demo
            </button>
          </>
        )}
      </div>
    </dialog>
  )
}
function Catalogue() {
  const { table, v, change, open, panel, bag, current, undo, modify } = useVisit()
  const [query, setQuery] = useState('')
  const f = v.filters
  const active = Object.values(f).filter(Boolean).length
  const hits = useMemo(() => search(query, f), [query, f])
  const groups = useMemo(() => {
    if (f.sort || query.trim())
      return hits.length ? [[query.trim() ? 'Search results' : 'By price', hits]] : []
    return categories
      .map((c) => [c, hits.filter((d) => d.category === c)])
      .filter(([, items]) => items.length)
  }, [hits])
  function jump(c, instant = false) {
    const el = [...document.querySelectorAll('[data-category]')].find(
      (node) => node.dataset.category === c,
    )
    el?.scrollIntoView({
      behavior: instant || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  }
  const clear = () => {
    setQuery('')
    change({ filters: defaults })
  }
  useEffect(() => {
    track('menu_viewed')
    const cat = new URLSearchParams(location.search).get('category')
    if (cat) requestAnimationFrame(() => jump(cat, true))
  }, [])
  useEffect(() => {
    if (!query) return
    const timer = setTimeout(
      () => track(hits.length ? 'search_performed' : 'search_no_results', { matches: hits.length }),
      250,
    )
    return () => clearTimeout(timer)
  }, [query, hits])
  const countAll = count(bag)
  return (
    <div className="menu-app">
      <header className="brand-row">
        <Link className="menu-home" to="/" aria-label="Café home">
          <House />
          <span>Home</span>
        </Link>
        <button className="brand" onClick={() => open('venue')}>
          {restaurant.name}
        </button>
        <span>Table {table}</span>
        <button aria-label={'Saved dishes ' + v.saved.length} onClick={() => open('saved')}>
          <Heart />
          {!!v.saved.length && <sup key={v.saved.length}>{v.saved.length}</sup>}
        </button>
        <button aria-label="My list" onClick={() => open('list')}>
          <NotebookText />
          {!!countAll && <sup key={countAll}>{countAll}</sup>}
        </button>
      </header>
      <main>
        <div className="tools">
          <label className="search">
            <Search />
            <input
              type="search"
              placeholder="Search dishes or ingredients"
              aria-label="Search menu"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="filter-row">
            <button
              className="veg-toggle"
              aria-pressed={f.diet === 'Veg'}
              onClick={() => {
                track('filter_applied')
                change({ filters: { ...f, diet: f.diet === 'Veg' ? '' : 'Veg' } })
              }}
            >
              {f.diet === 'Veg' ? <Check /> : <i />}Veg only
            </button>
            <button onClick={() => open('filters')}>
              <SlidersHorizontal />
              Filters{active ? ' · ' + active : ''}
            </button>
            {restaurant.recommendations && (
              <button className="help-link" onClick={() => open('help')}>
                <Utensils />
                Help me choose
              </button>
            )}
          </div>
          {!!active && (
            <div className="line applied">
              <small>
                {[
                  f.diet,
                  f.max && 'Up to ₹' + f.max,
                  f.category,
                  f.available && 'Available only',
                  f.sort && 'Price ' + (f.sort === 'low' ? '↑' : '↓'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
              <button className="text" onClick={() => change({ filters: defaults })}>
                Clear filters
              </button>
            </div>
          )}
        </div>
        {groups.length > 1 && <Categories names={groups.map(([c]) => c)} jump={jump} />}
        <div className="catalogue">
          {!hits.length && (
            <section className="empty" role="status">
              <h2>No matching dishes</h2>
              <p>
                {active
                  ? 'Nothing matches your current filters. Try a different search or adjust the filters above.'
                  : 'Try a shorter name, like “pasta” or “fries”.'}
              </p>
              {query && (
                <button className="text" onClick={() => setQuery('')}>
                  Clear search
                </button>
              )}
            </section>
          )}
          {groups.map(([c, items]) => (
            <section key={c} data-category={c}>
              <h2>
                {c}
                <span>{items.length}</span>
              </h2>
              {restaurant.categoryImages[c] && (
                <Photo src={restaurant.categoryImages[c]} alt={c} width="4128" height="2752" />
              )}
              {items.map((d) => (
                <Row key={d.id} d={d} featured={d.featured && !query && !f.sort} />
              ))}
            </section>
          ))}
        </div>
        <footer className="line">
          <Link to="/">Café home</Link>
          <button className="text" onClick={() => open('wait')}>
            Already ordered?
          </button>
        </footer>
      </main>
      {(countAll > 0 || undo?.current === current) && (
        <div className="dock">
          {undo?.current === current && (
            <div className="line undo">
              Item removed
              <button className="text" onClick={() => modify(undo.previous)}>
                Undo
              </button>
            </div>
          )}
          {countAll > 0 && (
            <button className="primary line" onClick={() => open('list')}>
              <span key={total(bag)}>
                {countAll} {countAll === 1 ? 'item' : 'items'} · {money(total(bag))}
              </span>
              View my list <ArrowRight />
            </button>
          )}
        </div>
      )}
      {Object.hasOwn(panels, panel) && (
        <Sheet names={groups.map(([c]) => c)} jump={jump} clear={clear} />
      )}
    </div>
  )
}
export default function MenuPage() {
  const { search } = useLocation()
  let table = new URLSearchParams(search).get('table')
  try {
    table ??= sessionStorage.getItem(restaurant.id + '-table')
  } catch {}
  table = /^\d{1,3}$/.test(table) ? table.padStart(2, '0') : restaurant.defaultTable
  return (
    <Visit key={table} table={table}>
      <Catalogue />
    </Visit>
  )
}
