import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'

const THUMB_SIZE = 48
const EDGE = 6

export default function SlideToOrder({ amount, disabled, busy, resetKey, onConfirm }) {
  const trackRef = useRef(null)
  const grabOffset = useRef(0)
  const progressRef = useRef(0)
  const [position, setPosition] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  const maxPosition = () => Math.max(0, (trackRef.current?.clientWidth || 0) - THUMB_SIZE - EDGE * 2)
  const setProgress = (nextPosition) => {
    const max = maxPosition()
    const next = Math.max(0, Math.min(max, nextPosition))
    setPosition(next)
    progressRef.current = max ? next / max : 0
  }
  const reset = () => {
    setPosition(0)
    progressRef.current = 0
    setDragging(false)
    setConfirmed(false)
  }

  useEffect(() => { reset() }, [resetKey])

  const handlePointerDown = (event) => {
    if (disabled || confirmed) return
    const thumbRect = event.currentTarget.getBoundingClientRect()
    grabOffset.current = event.clientX - thumbRect.left
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }
  const handlePointerMove = (event) => {
    if (!dragging) return
    const trackRect = trackRef.current.getBoundingClientRect()
    setProgress(event.clientX - trackRect.left - grabOffset.current - EDGE)
  }
  const completeSlide = () => {
    if (disabled || confirmed || busy || progressRef.current < 0.92) return
    setProgress(maxPosition())
    setConfirmed(true)
    onConfirm()
  }
  const finishSlide = () => {
    if (!dragging) return
    setDragging(false)
    if (progressRef.current >= 0.92) {
      completeSlide()
    } else {
      setProgress(0)
    }
  }
  const handleKeyDown = (event) => {
    if (disabled || confirmed) return
    const max = maxPosition()
    if (event.key === 'Home') { event.preventDefault(); setProgress(0) }
    else if (event.key === 'End') { event.preventDefault(); setProgress(max) }
    else if (event.key === 'ArrowRight') { event.preventDefault(); setProgress(position + Math.max(24, max * 0.12)) }
    else if (event.key === 'Enter' && progressRef.current >= 0.92) { event.preventDefault(); completeSlide() }
  }

  return <div className="slide-order-wrap">
    <div className="slide-order-caption"><span>{disabled && !busy ? 'Enter your name to continue' : busy ? 'Sending your order' : 'Slide to place your order'}</span><strong>{amount}</strong></div>
    <div ref={trackRef} className={`slide-order-track${dragging ? ' is-dragging' : ''}${confirmed ? ' is-confirmed' : ''}${disabled ? ' is-disabled' : ''}`}>
      <div className="slide-order-fill" style={{ width: `calc(${progressRef.current * 100}% + ${THUMB_SIZE}px)` }} />
      <span className="slide-order-label">{busy ? 'Sending to the kitchen…' : confirmed ? 'Order on its way' : 'Slide to confirm'}</span>
      <button
        type="button"
        className="slide-order-thumb"
        style={{ transform: `translateX(${position}px)` }}
        role="slider"
        aria-label="Slide to place your order"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progressRef.current * 100)}
        aria-valuetext={`${Math.round(progressRef.current * 100)} percent`}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishSlide}
        onPointerCancel={() => { setDragging(false); setProgress(0) }}
        onKeyDown={handleKeyDown}
        onClick={(event) => event.preventDefault()}
      >{confirmed ? <Check size={19} /> : <ArrowRight size={19} />}</button>
    </div>
  </div>
}
