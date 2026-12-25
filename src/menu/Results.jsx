import { Component, createRef } from 'react'
import { reducedMotion } from '../motion'

function visibleCards(list) {
  const cards = new Map()
  for (const node of list.querySelectorAll('[data-dish]')) {
    const rect = node.getBoundingClientRect()
    if (rect.top < innerHeight && rect.bottom > 0) cards.set(node.dataset.dish, { node, rect })
  }
  return cards
}

// React can remount a dish under a different category. Snapshot by dish ID
// before the commit, including any movement still in progress from typing.
export default class Results extends Component {
  list = createRef()
  animations = []

  getSnapshotBeforeUpdate(previous) {
    if (previous.groups === this.props.groups || reducedMotion.matches) return null
    return visibleCards(this.list.current)
  }

  componentDidUpdate(previous, state, before) {
    if (!before) return
    this.animations.forEach((animation) => animation.cancel())
    this.animations = []
    const after = visibleCards(this.list.current)
    const easing = getComputedStyle(this.list.current).getPropertyValue('--ease-out').trim()
    for (const [id, { node, rect }] of after) {
      const old = before.get(id)?.rect
      const x = old ? old.left - rect.left : 0
      const y = old ? old.top - rect.top : 8
      if (!x && !y) continue
      const start = { transform: `translate(${x}px, ${y}px)`, opacity: old ? 1 : 0.6 }
      this.animations.push(
        node.animate([start, { transform: 'none', opacity: 1 }], { duration: 200, easing }),
      )
    }
  }

  render() {
    return (
      <div className="catalogue" ref={this.list}>
        {this.props.children}
      </div>
    )
  }
}
