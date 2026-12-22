'use client'
import { useRef, useState } from 'react'
import Image from 'next/image'
import { Expand, ArrowLeft, ArrowRight, X } from 'lucide-react'
import { useSite } from './SiteContext'
import { Label } from './ui'
import './gallery.css'

type Slide = { index: number; previous: number | null; direction: number }

export function Gallery() {
  const site = useSite()
  const dialog = useRef<HTMLDialogElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const [slide, setSlide] = useState<Slide | null>(null)
  const count = site.gallery.length
  function next(dir: number) {
    if (count < 2) return
    setSlide(
      (current) =>
        current && {
          previous: current.index,
          index: (current.index + dir + count) % count,
          direction: dir,
        },
    )
  }
  if (!count) return null
  return (
    <section className="section wrap culture">
      <div data-reveal>
        <Label>Workplace culture</Label>
        <h2>People behind the calls.</h2>
        <p className="lead mt-5">
          Good calls take teamwork. A colleague who listens to a practice call or steps in with the right
          detail can change the whole conversation.
        </p>
      </div>
      <div className="photos">
        {site.gallery.map((img, i) => (
          <button
            key={img.src}
            type="button"
            aria-label={'Enlarge ' + img.title}
            aria-haspopup="dialog"
            data-photo
            onClick={() => {
              setSlide({ index: i, previous: null, direction: 0 })
              dialog.current?.showModal()
            }}
          >
            <span className="photo-drift">
              <Image
                src={img.src}
                unoptimized={img.src.startsWith('/media/')}
                fill
                sizes="(max-width:760px) 90vw, 45vw"
                alt={img.alt}
              />
            </span>
            <span className="photo-caption">
              <span className="photo-title">{img.title}</span>
              <span className="photo-expand">
                <Expand size={18} />
              </span>
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Workplace gallery"
        onClose={() => {
          setSlide(null)
          start.current = null
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault()
            next(e.key === 'ArrowRight' ? 1 : -1)
          }
        }}
        onTouchStart={(e) => {
          const touch = e.touches[0]
          start.current = e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY ?? 0 } : null
        }}
        onTouchCancel={() => {
          start.current = null
        }}
        onTouchEnd={(e) => {
          if (!start.current) return
          const touch = e.changedTouches[0]
          const dx = touch.clientX - start.current.x
          const dy = (touch.clientY ?? 0) - start.current.y
          start.current = null
          if (Math.abs(dx) > Math.max(45, Math.abs(dy))) next(dx > 0 ? -1 : 1)
        }}
      >
        <button
          type="button"
          aria-label="Close gallery"
          className="icon-button"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <div className="gallery-focus" data-direction={slide?.direction}>
          {/* Keep the prior frame in place while the next full-size image decodes. */}
          {slide &&
            [slide.previous, slide.index].map((i) => {
              if (i === null) return null
              const image = site.gallery[i]
              if (!image) return null
              const current = i === slide.index
              return (
                <Image
                  key={image.src}
                  src={image.src}
                  unoptimized={image.src.startsWith('/media/')}
                  fill
                  sizes="min(95vw, 102dvh, 1200px)"
                  loading="eager"
                  alt={current ? image.alt : ''}
                  aria-hidden={!current}
                  onLoad={(e) => e.currentTarget.setAttribute('data-ready', '')}
                />
              )
            })}
        </div>
        <div className="gallery-nav">
          <button
            type="button"
            aria-label="Previous image"
            className="icon-button"
            disabled={count < 2}
            onClick={() => next(-1)}
          >
            <ArrowLeft />
          </button>
          <span aria-live="polite" aria-atomic="true">
            {slide && site.gallery[slide.index] && (
              <span key={slide.index}>
                {slide.index + 1} / {count} · {site.gallery[slide.index].title}
              </span>
            )}
          </span>
          <button
            type="button"
            aria-label="Next image"
            className="icon-button"
            disabled={count < 2}
            onClick={() => next(1)}
          >
            <ArrowRight />
          </button>
        </div>
      </dialog>
    </section>
  )
}
