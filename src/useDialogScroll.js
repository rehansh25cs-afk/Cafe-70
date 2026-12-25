import { useLayoutEffect } from 'react'

// Some browsers scroll the document directly over a native backdrop. Only
// intercept that input while a modal is open, leaving normal page scroll passive.
export function useDialogScroll(ref) {
  useLayoutEffect(() => {
    const dialog = ref.current
    function containScroll(event) {
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.touches?.length > 1) return
      const { clientX, clientY } = event.touches?.[0] ?? event
      const { top, bottom, left, right } = dialog.getBoundingClientRect()
      const outside = clientX < left || clientX > right || clientY < top || clientY > bottom
      const fits = dialog.scrollHeight <= dialog.clientHeight
      if (outside || (fits && !event.target.closest('.compare'))) {
        event.preventDefault()
      }
    }
    function release() {
      document.removeEventListener('wheel', containScroll)
      document.removeEventListener('touchmove', containScroll)
    }
    function sync() {
      if (!dialog.open) return release()
      document.addEventListener('wheel', containScroll, { passive: false })
      document.addEventListener('touchmove', containScroll, { passive: false })
    }
    const observer = new MutationObserver(sync)
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
    sync()
    return () => {
      observer.disconnect()
      release()
    }
  }, [ref])
}
