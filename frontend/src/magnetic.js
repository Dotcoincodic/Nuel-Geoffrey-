import { animate, motionValue } from 'framer-motion'

const CONTROL_SELECTOR = 'button:not(:disabled), a[href]'
const CSS_PROPERTIES = {
  x: '--magnetic-x',
  y: '--magnetic-y',
  z: '--magnetic-z',
  rotateX: '--magnetic-rotate-x',
  rotateY: '--magnetic-rotate-y',
  scale: '--magnetic-scale',
}
const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.55 }

function classNames(element) {
  return typeof element.className === 'string' ? element.className : ''
}

function isMagneticControl(element) {
  if (!(element instanceof HTMLElement) || element.hasAttribute('disabled')) return false
  if (element.getAttribute('aria-disabled') === 'true' || element.closest('[data-magnetic-off]')) return false
  if (element.matches('[role="tab"], input, select, textarea')) return false

  const classes = classNames(element)
  if (/(?:^|\s)(?:absolute|fixed)(?:\s|$)/.test(classes)) return false
  if (/(?:^|\s)aspect-/.test(classes) || classes.includes('group/image')) return false

  const buttonLike = /(?:^|\s)(?:rounded-full|rounded-lg|rounded-xl|rounded-2xl|bg-primary|bg-neutral-950|bg-black)(?:\s|\/|$)/.test(classes)
  const iconButton = element.hasAttribute('aria-label')
    && /(?:^|\s)h-(?:9|10|11|12|14|16)(?:\s|$)/.test(classes)
    && /(?:^|\s)w-(?:9|10|11|12|14|16)(?:\s|$)/.test(classes)

  if (element instanceof HTMLAnchorElement) {
    if (element.closest('nav') && !classes.includes('bg-primary')) return false
    return buttonLike
  }

  return buttonLike || iconButton
}

function makeMotionState(element) {
  const values = Object.fromEntries(Object.keys(CSS_PROPERTIES).map((key) => [key, motionValue(key === 'scale' ? 1 : 0)]))
  const subscriptions = Object.entries(values).map(([key, value]) => value.on('change', (latest) => {
    const unit = key.startsWith('rotate') ? 'deg' : key === 'scale' ? '' : 'px'
    element.style.setProperty(CSS_PROPERTIES[key], `${latest.toFixed(3)}${unit}`)
  }))

  return {
    values,
    subscriptions,
    returnToken: 0,
    stop() {
      this.returnToken += 1
      Object.values(values).forEach((value) => value.stop())
    },
    dispose() {
      this.stop()
      subscriptions.forEach((unsubscribe) => unsubscribe())
    },
  }
}

export function installMagneticButtons() {
  const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)')
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const controls = new Set()
  const motionStates = new Map()
  let observer
  let activeControl = null
  let pressedControl = null
  let pointerFrame = 0
  let pointerX = 0
  let pointerY = 0
  let running = false
  let pointerEventsActive = false

  const getState = (element) => {
    let state = motionStates.get(element)
    if (!state) {
      state = makeMotionState(element)
      motionStates.set(element, state)
    }
    return state
  }

  const clearMotion = (element, state) => {
    state?.dispose()
    motionStates.delete(element)
    Object.values(CSS_PROPERTIES).forEach((property) => element.style.removeProperty(property))
    element.classList.remove('is-magnetic-active', 'is-magnetic-returning')
  }

  const releaseControl = (element) => {
    if (!element) return
    if (activeControl === element) activeControl = null
    element.classList.remove('is-magnetic-active')

    const state = motionStates.get(element)
    if (!state) {
      element.classList.remove('is-magnetic-returning')
      return
    }

    element.classList.add('is-magnetic-returning')
    const token = ++state.returnToken
    const returns = Object.entries(state.values).map(([key, value]) => animate(value, key === 'scale' ? 1 : 0, SPRING))
    Promise.all(returns.map((animation) => animation.finished.catch(() => undefined))).then(() => {
      if (state.returnToken === token && element.isConnected && !element.classList.contains('is-magnetic-active')) {
        element.classList.remove('is-magnetic-returning')
      }
    })
  }

  const removeControl = (element) => {
    if (activeControl === element) activeControl = null
    if (pressedControl === element) pressedControl = null
    controls.delete(element)
    clearMotion(element, motionStates.get(element))
    element.removeAttribute('data-magnetic-button')
    element.classList.remove('magnetic-control')
  }

  const scanControls = () => {
    for (const element of controls) {
      if (!element.isConnected || !isMagneticControl(element)) removeControl(element)
    }
    document.querySelectorAll(CONTROL_SELECTOR).forEach((element) => {
      if (!controls.has(element) && isMagneticControl(element)) {
        controls.add(element)
        element.classList.add('magnetic-control')
        element.setAttribute('data-magnetic-button', '')
      }
    })
  }

  const findControl = (x, y) => {
    let best = null
    let bestScore = Infinity

    for (const element of controls) {
      if (!element.isConnected) continue
      const rect = element.getBoundingClientRect()
      if (!rect.width || !rect.height || rect.width > 640 || rect.height > 180) continue

      const reachX = Math.min(52, Math.max(24, rect.width * 0.16))
      const reachY = Math.min(38, Math.max(22, rect.height * 0.36))
      const gapX = Math.max(rect.left - x, 0, x - rect.right)
      const gapY = Math.max(rect.top - y, 0, y - rect.bottom)
      if (gapX > reachX || gapY > reachY) continue

      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const score = gapX * gapX + gapY * gapY + Math.hypot(x - centerX, y - centerY) * 0.0001
      if (score < bestScore) {
        best = { element, rect, centerX, centerY }
        bestScore = score
      }
    }
    return best
  }

  const updateAt = (x, y) => {
    const match = findControl(x, y)
    const nextControl = match?.element || null

    if (activeControl !== nextControl) {
      releaseControl(activeControl)
      activeControl = nextControl
      if (activeControl) {
        const state = getState(activeControl)
        state.stop()
        activeControl.classList.remove('is-magnetic-returning')
        activeControl.classList.add('is-magnetic-active')
      }
    }
    if (!match) return

    const state = getState(match.element)
    state.stop()
    const dx = x - match.centerX
    const dy = y - match.centerY
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
    state.values.x.set(clamp(dx * 0.12, -10, 10))
    state.values.y.set(clamp(dy * 0.12, -8, 8))
    state.values.z.set(pressedControl === match.element ? 0 : 7)
    state.values.rotateY.set(clamp((dx / Math.max(match.rect.width / 2, 1)) * 3.4, -3.4, 3.4))
    state.values.rotateX.set(clamp((-dy / Math.max(match.rect.height / 2, 1)) * 3.4, -3.4, 3.4))
    state.values.scale.set(pressedControl === match.element ? 0.975 : 1.025)
  }

  const scheduleUpdate = (event) => {
    if (event.pointerType && event.pointerType !== 'mouse') return
    pointerX = event.clientX
    pointerY = event.clientY
    if (pointerFrame) return
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0
      updateAt(pointerX, pointerY)
    })
  }

  const onPointerDown = (event) => {
    if (event.pointerType !== 'mouse') return
    pointerX = event.clientX
    pointerY = event.clientY
    updateAt(pointerX, pointerY)
    const control = event.target instanceof Element ? event.target.closest('[data-magnetic-button]') : null
    if (!control || !controls.has(control)) return
    pressedControl = control
    updateAt(pointerX, pointerY)
  }

  const onPointerUp = (event) => {
    if (event.pointerType !== 'mouse') return
    pressedControl = null
    pointerX = event.clientX
    pointerY = event.clientY
    updateAt(pointerX, pointerY)
  }

  const onPointerOut = (event) => {
    if (!event.relatedTarget) resetPointer()
  }

  const resetPointer = () => {
    pressedControl = null
    releaseControl(activeControl)
  }

  const attachPointerEvents = () => {
    if (pointerEventsActive) return
    pointerEventsActive = true
    document.addEventListener('pointermove', scheduleUpdate, { passive: true })
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('pointerup', onPointerUp, true)
    document.addEventListener('pointercancel', resetPointer, true)
    document.addEventListener('pointerout', onPointerOut)
    window.addEventListener('blur', resetPointer)
  }

  const detachPointerEvents = () => {
    if (!pointerEventsActive) return
    pointerEventsActive = false
    if (pointerFrame) cancelAnimationFrame(pointerFrame)
    pointerFrame = 0
    document.removeEventListener('pointermove', scheduleUpdate)
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('pointerup', onPointerUp, true)
    document.removeEventListener('pointercancel', resetPointer, true)
    document.removeEventListener('pointerout', onPointerOut)
    window.removeEventListener('blur', resetPointer)
    resetPointer()
  }

  const start = () => {
    if (running || reducedMotionQuery.matches) return
    running = true
    scanControls()
    observer = new MutationObserver(scanControls)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'disabled', 'aria-disabled', 'href'] })
    if (pointerQuery.matches) attachPointerEvents()
  }

  const stop = () => {
    if (!running) return
    running = false
    detachPointerEvents()
    observer?.disconnect()
    activeControl = null
    pressedControl = null
    for (const element of [...controls]) removeControl(element)
  }

  const onPreferencesChange = () => {
    if (reducedMotionQuery.matches) {
      stop()
      return
    }
    start()
    if (pointerQuery.matches) attachPointerEvents()
    else detachPointerEvents()
  }

  pointerQuery.addEventListener('change', onPreferencesChange)
  reducedMotionQuery.addEventListener('change', onPreferencesChange)
  onPreferencesChange()

  return () => {
    stop()
    pointerQuery.removeEventListener('change', onPreferencesChange)
    reducedMotionQuery.removeEventListener('change', onPreferencesChange)
  }
}
