import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { reducedMotion } from '../motion'

const mobile = () => matchMedia('(max-width: 767px)').matches
const ease = 'power3.out'
const clearProps = 'transform,opacity,clipPath'

function desktopOrigin(sheet, card) {
  const from = card?.getBoundingClientRect()
  if (!from || from.bottom <= 0 || from.top >= innerHeight) return { scale: 0.96 }

  // Crop the short axis instead of stretching the dish text to the card's shape.
  const to = sheet.getBoundingClientRect()
  const scale = Math.max(from.width / to.width, from.height / to.height)
  const vertical = (to.height - from.height / scale) / 2
  const horizontal = (to.width - from.width / scale) / 2
  return {
    x: from.left + from.width / 2 - (to.left + to.width / 2),
    y: from.top + from.height / 2 - (to.top + to.height / 2),
    scale,
    clipPath: `inset(${vertical}px ${horizontal}px round 12px)`,
  }
}

// Keep native scrolling unless a single finger pulls down from the top or header.
function bindSwipe(sheet, dismiss) {
  let drag
  const moveY = gsap.quickSetter(sheet, 'y', 'px')
  function cancel() {
    if (drag?.moving && !sheet.classList.contains('closing') && !reducedMotion.matches) {
      gsap.to(sheet, { y: 0, duration: 0.25, ease, overwrite: true, clearProps })
    }
    drag = null
  }
  function start(e) {
    if (e.touches.length !== 1) return cancel()
    if (!mobile() || sheet.classList.contains('closing')) return
    if (e.target.closest('button, a, input, select, summary, .compare')) return
    const header = !!e.target.closest('header')
    if (sheet.scrollTop > 0 && !header) return
    const { clientX: x, clientY: y } = e.touches[0]
    drag = { x, y, header, time: e.timeStamp }
  }
  function move(e) {
    if (!drag) return
    if (e.touches.length !== 1 || sheet.classList.contains('closing')) return cancel()
    // The first move on the handle may still belong to a finishing inertial scroll.
    if (!e.cancelable && drag.header && !drag.moving) return
    if (!e.cancelable) return cancel()
    const { clientX, clientY } = e.touches[0]
    const dy = clientY - drag.y
    if (!drag.moving) {
      if (dy <= 0 || dy <= Math.abs(clientX - drag.x)) return cancel()
      drag.moving = true
      drag.offset = gsap.getProperty(sheet, 'y')
      gsap.killTweensOf(sheet)
    }
    e.preventDefault()
    if (!reducedMotion.matches) {
      const y = drag.offset + dy
      moveY(y < 0 ? -Math.sqrt(-y) : y)
    }
  }
  function end(e) {
    if (!drag?.moving) return cancel()
    const distance = e.changedTouches[0].clientY - drag.y
    const velocity = distance / Math.max(1, e.timeStamp - drag.time)
    if (distance < 90 && (distance < 32 || velocity < 0.5)) return cancel()
    drag = null
    dismiss()
  }
  sheet.addEventListener('touchstart', start, { passive: true })
  sheet.addEventListener('touchmove', move, { passive: false })
  sheet.addEventListener('touchend', end)
  sheet.addEventListener('touchcancel', cancel)
  return () => {
    sheet.removeEventListener('touchstart', start)
    sheet.removeEventListener('touchmove', move)
    sheet.removeEventListener('touchend', end)
    sheet.removeEventListener('touchcancel', cancel)
  }
}

export function useSheetMotion(ref, panel, id, close, overlay) {
  const opened = useRef(false)
  const origin = useRef()
  function exit(done) {
    const sheet = ref.current
    if (sheet.classList.contains('closing')) return
    if (reducedMotion.matches) return done()
    sheet.classList.add('closing')
    const pose = mobile() ? { y: sheet.offsetHeight } : origin.current
    if (pose.clipPath && !sheet.style.clipPath) {
      gsap.set(sheet, { clipPath: 'inset(0px 0px round 18px)' })
    }
    gsap.to(sheet, {
      ...pose,
      opacity: 0,
      duration: 0.2,
      ease,
      overwrite: true,
      onComplete: done,
    })
  }
  const dismiss = useEffectEvent(() => exit(close))
  useLayoutEffect(() => {
    const sheet = ref.current
    sheet.classList.remove('closing')
    sheet.scrollTop = 0
    sheet.querySelector('header button').focus({ preventScroll: true })
    const fromCard = !mobile() && !opened.current && overlay && panel === 'dish'
    const card = fromCard && document.querySelector(`.catalogue [data-dish="${CSS.escape(id)}"]`)
    origin.current = card ? desktopOrigin(sheet, card) : { scale: 0.96 }
    const body = sheet.querySelector('.sheet-body')
    if (!reducedMotion.matches) {
      if (opened.current) {
        gsap.from(body, { opacity: 0.6, duration: 0.2, ease, clearProps: 'opacity' })
      } else {
        const pose = mobile() ? { y: sheet.offsetHeight } : origin.current
        gsap.fromTo(
          sheet,
          { ...pose, opacity: mobile() ? 1 : 0 },
          {
            x: 0,
            y: 0,
            scale: 1,
            opacity: 1,
            ...(pose.clipPath && { clipPath: 'inset(0px 0px round 18px)' }),
            duration: 0.3,
            ease,
            clearProps,
          },
        )
      }
    }
    opened.current = true
    const unbind = bindSwipe(sheet, dismiss)
    function finishMotion() {
      if (!reducedMotion.matches) return
      gsap.getTweensOf([sheet, body]).forEach((tween) => tween.progress(1))
      gsap.set(sheet, { clearProps })
    }
    reducedMotion.addEventListener('change', finishMotion)
    return () => {
      reducedMotion.removeEventListener('change', finishMotion)
      unbind()
      gsap.killTweensOf([sheet, body])
      gsap.set(sheet, { clearProps })
    }
  }, [ref, panel, id, overlay])
  return exit
}
