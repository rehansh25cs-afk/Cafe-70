import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, X } from 'lucide-react'
import gsap from 'gsap'
import { useDialogScroll } from './useDialogScroll'
import { categories, byId } from './data/menu'
import { restaurant, picks } from './data/restaurant'

const photos = restaurant.photos
const gallery = [
  [photos.sandwich, 'Grilled sandwiches'],
  [photos.waiting, 'A table beneath orange lamps'],
  [photos.feature, 'White Sauce Pasta'],
  [photos.room, 'Our café'],
  [photos.pair, 'Two skillets of pasta'],
]
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function HeroSlides() {
  const [index, setIndex] = useState(0),
    [paused, setPaused] = useState(reduced)
  const ref = useRef(),
    progress = useRef(),
    clock = useRef(),
    start = useRef()
  const next = () => setIndex((i) => 1 - i)
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const pause = () => {
      if (preference.matches) setPaused(true)
    }
    preference.addEventListener('change', pause)
    return () => preference.removeEventListener('change', pause)
  }, [])
  useLayoutEffect(() => {
    // A single timeline drives the remaining time and the slide change.
    clock.current = gsap.fromTo(
      progress.current,
      { scaleX: 1 },
      {
        scaleX: 0,
        duration: 5.5,
        ease: 'none',
        paused: true,
        onComplete: next,
      },
    )
    const reveal =
      !reduced() &&
      gsap.fromTo(
        ref.current,
        { opacity: 0.2, x: 14 },
        { opacity: 1, x: 0, duration: 0.48, ease: 'power2.out', clearProps: 'transform,opacity' },
      )
    return () => {
      clock.current.kill()
      if (reveal) reveal.revert()
    }
  }, [index])
  useLayoutEffect(() => {
    const sync = () =>
      clock.current.paused(paused || document.hidden || !!document.querySelector('dialog[open]'))
    sync()
    document.addEventListener('visibilitychange', sync)
    document.addEventListener('toggle', sync, true)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      document.removeEventListener('toggle', sync, true)
    }
  }, [index, paused])
  const to = index ? '/menu?category=Sandwiches' : '/menu?dish=white'
  const title = index ? 'Sandwiches' : byId.white.name
  return (
    <div
      className="showcase"
      role="region"
      aria-label="From the kitchen"
      aria-roledescription="carousel"
    >
      <div
        className="plates"
        ref={ref}
        onTouchStart={(e) => (start.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (Math.abs(e.changedTouches[0].clientX - start.current) > 50) next()
        }}
      >
        <img
          draggable={false}
          fetchPriority="high"
          width="1200"
          height="800"
          alt={title}
          src={index ? photos.sandwich : photos.feature}
        />
      </div>
      <div className="slide-bar">
        <div className="slide-index" aria-hidden="true">
          <span>0{index + 1}</span>/ 02
        </div>
        <Link className="slide-title" to={to}>
          {title}
          <ArrowUpRight className="icon" />
        </Link>
        <div className="arrows">
          <button className="circle" aria-label="Previous photo" onClick={next}>
            <ArrowLeft size={19} />
          </button>
          <button
            className="circle"
            aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button className="circle" aria-label="Next photo" onClick={next}>
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
      <div className="slide-time" aria-hidden="true">
        <span ref={progress} />
      </div>
    </div>
  )
}
export default function Home() {
  const [open, setOpen] = useState(false),
    [group, setGroup] = useState('table'),
    [selected, setSelected] = useState(0)
  const box = useRef(),
    start = useRef()
  useDialogScroll(box)
  const move = (step) => setSelected((s) => (s + step + gallery.length) % gallery.length)
  useLayoutEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      gsap.from('.hero-copy > *', {
        opacity: 0,
        y: 18,
        stagger: 0.07,
        duration: 0.58,
        clearProps: 'transform,opacity',
      })
      gsap.fromTo(
        'h1 path',
        { strokeDasharray: 1, strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 0.65, delay: 0.35 },
      )
    })
    const observer = new IntersectionObserver((entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          observer.unobserve(target)
          gsap.from(target, { opacity: 0, y: 16, duration: 0.45, clearProps: 'transform,opacity' })
        }
      }),
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el))
    return () => {
      observer.disconnect()
      ctx.revert()
    }
  }, [])
  useEffect(() => {
    if (!reduced())
      gsap.fromTo(
        '#preview a',
        { opacity: 0.1, y: 8 },
        {
          opacity: 1,
          y: 0,
          duration: 0.24,
          stagger: 0.04,
          overwrite: true,
          clearProps: 'transform,opacity',
        },
      )
  }, [group])
  return (
    <div
      className="landing"
      id="home"
      onErrorCapture={(e) => {
        if (e.target.tagName === 'IMG') e.target.hidden = true
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
      onClick={(e) => {
        if (!e.target.closest('.toggle')) setOpen(false)
      }}
    >
      <svg xmlns="http://www.w3.org/2000/svg" style={{ display: 'none' }} aria-hidden="true">
        <symbol id="arrow" viewBox="0 0 24 24">
          <path d="M3 12h18m-7-7 7 7-7 7" />
        </symbol>
        <symbol id="up" viewBox="0 0 24 24">
          <path d="M5 19 19 5M6 5h13v13" />
        </symbol>
        <symbol id="pin" viewBox="0 0 24 24">
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z" />
          <circle cx="12" cy="10" r="2.75" />
        </symbol>
        <symbol id="phone" viewBox="0 0 24 24">
          <path d="M4 3h4l2 5-3 2c1 3 4 6 7 7l2-3 5 2v4c0 1-1 2-3 2C10 21 3 14 2 6c0-2 1-3 2-3Z" />
        </symbol>
      </svg>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className="night intro">
        <header className="mast wrap">
          <a className="logo" href="#home">
            Café 70°
          </a>
          <nav onClick={() => setOpen(false)} id="navigation" aria-label="Main">
            <a className="active" href="#home" aria-current="page">
              Home
            </a>
            <Link to="/menu">Menu</Link>
            <a href="#story">Our café</a>
            <a href="#gallery">Gallery</a>
          </nav>
          <a className="pill outline" href="#visit">
            <svg className="icon" aria-hidden="true">
              <use href="#pin" />
            </svg>
            Visit us
          </a>
          <button
            className="toggle"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            aria-controls="navigation"
          >
            <span></span>
            <span></span>
          </button>
        </header>
      </div>
      <main id="main">
        <section className="night opening" aria-labelledby="hero-title">
          <div className="hero wrap">
            <div className="hero-copy">
              <p className="eyebrow">Seawoods, Navi Mumbai</p>
              <h1 id="hero-title">
                <span>Meet me at</span>{' '}
                <em>
                  Café 70°
                  <svg viewBox="0 0 390 32" aria-hidden="true">
                    <path
                      d="M4 26C105 5 260 -4 379 13C349 12 286 16 234 25"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength="1"
                    />
                  </svg>
                </em>
              </h1>
              <p className="lede">
                Creamy skillet pasta, fries for the table and cold coffee over long conversations.
              </p>
              <div className="actions">
                <Link className="pill" to="/menu">
                  Explore menu{' '}
                  <svg className="icon" aria-hidden="true">
                    <use href="#arrow" />
                  </svg>
                </Link>
                <a
                  className="text-link"
                  href="https://www.google.com/maps/dir/?api=1&amp;destination=Cafe+70+Degree+Celcius+Akshar+Shreeji+Heights+Seawoods+Navi+Mumbai"
                  target="_blank"
                  rel="noopener"
                >
                  Get directions{' '}
                  <svg className="icon" aria-hidden="true">
                    <use href="#up" />
                  </svg>
                </a>
              </div>
            </div>
            <HeroSlides />
          </div>
        </section>
        <nav className="ribbon" aria-label="Browse by craving">
          <div className="ribbon-track">
            {categories.map((c) => (
              <Link key={c} to={'/menu?category=' + encodeURIComponent(c)}>
                {c}
              </Link>
            ))}
          </div>
        </nav>
        <section className="wrap section picks" id="menu">
          <div className="heading" data-reveal>
            <div>
              <p className="eyebrow">From the kitchen</p>
              <h2>
                A taste of <em>the menu.</em>
              </h2>
            </div>
            <Link className="text-link" to="/menu">
              View full menu{' '}
              <svg className="icon" aria-hidden="true">
                <use href="#arrow" />
              </svg>
            </Link>
          </div>
          <div className="pick-grid">
            <Link to="/menu?view=help" className="pair-photo" data-reveal>
              <img
                src="assets/pastas-177f88.webp"
                width="556"
                height="709"
                alt="Skillets of white and red sauce pasta together"
                loading="lazy"
              />
              <div>
                <div>
                  <span className="label">For two</span>
                  <h3>One of each?</h3>
                </div>
                <span className="circle">
                  <svg className="icon" aria-hidden="true">
                    <use href="#arrow" />
                  </svg>
                </span>
              </div>
            </Link>
            <div className="editor" data-reveal>
              <div className="filters" role="group" aria-label="Featured dishes">
                <button onClick={() => setGroup('table')} aria-pressed={group === 'table'}>
                  For the table
                </button>
                <button onClick={() => setGroup('lunch')} aria-pressed={group === 'lunch'}>
                  Lunch
                </button>
                <button onClick={() => setGroup('coffee')} aria-pressed={group === 'coffee'}>
                  Coffee break
                </button>
              </div>
              <div id="preview" aria-live="polite">
                {picks[group].map((id) => {
                  const d = byId[id]
                  return (
                    <Link key={id} to={'/menu?dish=' + id}>
                      <span>
                        <strong>{d.name}</strong>
                        <small>
                          {d.ingredients.join(', ')}
                          {d.pieces && ' · ' + d.pieces + ' pieces'}
                        </small>
                      </span>
                      <b>₹{d.price}</b>
                      <ArrowUpRight />
                    </Link>
                  )
                })}
              </div>
              <Link className="text-link" to="/menu?view=help">
                Help me choose by budget{' '}
                <svg className="icon" aria-hidden="true">
                  <use href="#up" />
                </svg>
              </Link>
            </div>
          </div>
        </section>
        <section className="story section" id="story">
          <div className="wrap story-grid">
            <div data-reveal>
              <p className="eyebrow">Our café</p>
              <h2>
                A little corner
                <br />
                of <em>Seawoods.</em>
              </h2>
              <p className="reading">
                Look for the orange lamps and pull up a yellow chair. We’re a neighbourhood café on Palm
                Beach Road, with doodles on the walls and room for a board game between plates.
              </p>
              <p className="reading">
                Come by for coffee on your own or bring a friend and swap a forkful of red sauce pasta
                for a taste of white.
              </p>
              <a className="text-link" href="#visit">
                Plan your visit{' '}
                <svg className="icon" aria-hidden="true">
                  <use href="#arrow" />
                </svg>
              </a>
            </div>
            <figure data-reveal>
              <img
                loading="lazy"
                src="assets/room-e6c9a5.webp"
                width="1146"
                height="660"
                alt="Yellow and blue chairs against the café’s chalkboard walls"
              />
            </figure>
          </div>
        </section>
        <section id="gallery" className="wrap section">
          <div className="heading" data-reveal>
            <div>
              <p className="eyebrow">Gallery</p>
              <h2>
                Life at <em>70°.</em>
              </h2>
            </div>
            <p className="credit">
              Photography from{' '}
              <a
                href="https://www.zomato.com/mumbai/cafe-70-degree-celcius-seawoods-navi-mumbai/photos"
                target="_blank"
                rel="noopener"
              >
                Café 70° on Zomato{' '}
                <svg className="icon" aria-hidden="true">
                  <use href="#up" />
                </svg>
              </a>
            </p>
          </div>
          <div
            className="gallery"
            onClick={(e) => {
              const b = e.target.closest('button')
              if (b) {
                setSelected([...e.currentTarget.children].indexOf(b))
                box.current.showModal()
              }
            }}
          >
            <button data-reveal aria-label="Enlarge the sandwich photo">
              <img
                src="assets/toast-b4062b.webp"
                width="4128"
                height="2752"
                alt="Grilled sandwiches"
                loading="lazy"
              />
              <svg className="icon" aria-hidden="true">
                <use href="#up" />
              </svg>
            </button>
            <button data-reveal aria-label="Enlarge the café interior">
              <img
                src="assets/tables-d13eab.webp"
                width="754"
                height="873"
                alt="A table beneath the orange lamps"
                loading="lazy"
              />
              <svg className="icon" aria-hidden="true">
                <use href="#up" />
              </svg>
            </button>
            <button data-reveal aria-label="Enlarge the pasta photo">
              <img
                src="assets/penne-c85dcb.webp"
                width="1200"
                height="800"
                alt="White Sauce Pasta"
                loading="lazy"
              />
              <svg className="icon" aria-hidden="true">
                <use href="#up" />
              </svg>
            </button>
          </div>
        </section>
        <section id="visit" className="night">
          <div className="wrap section visit-grid">
            <div data-reveal>
              <p className="eyebrow">Visit us</p>
              <h2>
                See you at
                <br />
                <em>Café 70°.</em>
              </h2>
              <div className="actions">
                <a
                  className="pill"
                  href="https://www.google.com/maps/dir/?api=1&amp;destination=Cafe+70+Degree+Celcius+Akshar+Shreeji+Heights+Seawoods+Navi+Mumbai"
                  target="_blank"
                  rel="noopener"
                >
                  Get directions{' '}
                  <svg className="icon" aria-hidden="true">
                    <use href="#up" />
                  </svg>
                </a>
                <a className="text-link" href="tel:+919769459092">
                  <svg className="icon" aria-hidden="true">
                    <use href="#phone" />
                  </svg>{' '}
                  Call café
                </a>
              </div>
            </div>
            <dl data-reveal>
              <div>
                <dt>Find us</dt>
                <dd>
                  Shop 18, Akshar Shreeji Heights,
                  <br />
                  Palm Beach Road, Seawoods,
                  <br />
                  Navi Mumbai, Maharashtra
                </dd>
              </div>
              <div>
                <dt>Every day</dt>
                <dd>11:00 am – 11:30 pm</dd>
              </div>
              <div>
                <dt>Call us</dt>
                <dd>
                  <a href="tel:+919769459092">+91 97694 59092</a>
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
      <footer className="night">
        <div className="wrap footer-inner">
          <span>© Café 70 Degree Celcius · Seawoods</span>
          <Link to="/menu">Menu</Link>
          <Link to="/qr">Menu QR</Link>
          <a href="#home">
            Back to top{' '}
            <svg className="icon" aria-hidden="true">
              <use href="#up" />
            </svg>
          </a>
        </div>
      </footer>

      <dialog
        ref={box}
        id="lightbox"
        aria-label="Photo gallery"
        onClick={(e) => {
          if (e.target === box.current) box.current.close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') move(-1)
          if (e.key === 'ArrowRight') move(1)
        }}
      >
        <button className="circle close" aria-label="Close gallery" onClick={() => box.current.close()}>
          <X />
        </button>
        <img
          key={selected}
          src={gallery[selected][0]}
          alt={gallery[selected][1]}
          loading="lazy"
          onTouchStart={(e) => (start.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = e.changedTouches[0].clientX - start.current
            if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1)
          }}
        />
        <div className="light-caption">
          <button className="circle" aria-label="Previous image" onClick={() => move(-1)}>
            <ArrowLeft />
          </button>
          <span aria-live="polite">{gallery[selected][1]}</span>
          <button className="circle" aria-label="Next image" onClick={() => move(1)}>
            <ArrowRight />
          </button>
        </div>
      </dialog>
    </div>
  )
}
