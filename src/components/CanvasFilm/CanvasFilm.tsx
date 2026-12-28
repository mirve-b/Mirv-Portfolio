import { useEffect, useRef, useState } from 'react'
import { prepareAutoplay } from '../../lib/autoplay'

/**
 * A narrow strip film painted onto a canvas instead of shown in its own <video>.
 *
 * Why: Chrome holds the whole page to the films' pace when two or more videos play on screen at once
 * (the hero's main film plus its two strip slices ran the page at 15 frames a second, the MABLE part
 * at 30), so scrolling past them stuttered. A canvas is an ordinary picture to the browser, so with
 * the slices painted this way only the main film is a video and the page stays at full speed.
 *
 * It looks exactly like the <video> it replaces: the same file (its colour grade baked in), cropped
 * like object-fit: cover at the element's own object-position, and painted on every new film frame.
 * The film itself is a <video> kept out of the page; `videoRef` hands it to the section, which plays
 * and pauses it as before.
 *
 * Safari keeps real videos (`useCanvasFilms` is false there): this is a Chrome fix.
 */
export function CanvasFilm({
  src,
  className,
  preload = 'metadata',
  videoRef,
}: {
  src: string
  className: string
  preload?: 'none' | 'metadata' | 'auto'
  videoRef: (video: HTMLVideoElement | null) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { alpha: false })
    if (!canvas || !ctx) return

    const video = document.createElement('video')
    prepareAutoplay(video)
    video.preload = preload
    video.src = src
    videoRef(video)

    let pos: [number, number] = [0.5, 0.5]
    const readPosition = () => {
      const [x = '50%', y = '50%'] = getComputedStyle(canvas).objectPosition.split(' ')
      pos = [parseFloat(x) / 100, parseFloat(y) / 100]
    }

    const draw = () => {
      const w = Math.round(canvas.clientWidth * devicePixelRatio)
      const h = Math.round(canvas.clientHeight * devicePixelRatio)
      if (!w || !h || !video.videoWidth) return
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      // object-fit: cover, at the element's object-position
      const s = Math.max(w / video.videoWidth, h / video.videoHeight)
      const dw = video.videoWidth * s
      const dh = video.videoHeight * s
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(video, (w - dw) * pos[0], (h - dh) * pos[1], dw, dh)
    }

    // paint each new film frame (only while it plays: a paused film asks for nothing)
    let frame = 0
    let stopped = false
    const onFrame = () => {
      if (stopped) return
      draw()
      frame = video.requestVideoFrameCallback(onFrame)
    }
    const start = () => {
      video.cancelVideoFrameCallback(frame)
      frame = video.requestVideoFrameCallback(onFrame)
    }
    video.addEventListener('play', start)
    video.addEventListener('loadeddata', draw)
    video.addEventListener('seeked', draw)

    readPosition()
    const resize = new ResizeObserver(() => {
      readPosition()
      draw()
    })
    resize.observe(canvas)

    return () => {
      stopped = true
      video.cancelVideoFrameCallback(frame)
      video.removeEventListener('play', start)
      video.removeEventListener('loadeddata', draw)
      video.removeEventListener('seeked', draw)
      resize.disconnect()
      videoRef(null)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    // videoRef is a fresh callback each render; the film only needs setting up once per source
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, preload])

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />
}

/** Paint strip films on canvases everywhere but Safari (WebKit), where they stay real videos. */
export function useCanvasFilms(): boolean {
  const [ok] = useState(
    () =>
      typeof window !== 'undefined' &&
      !('GestureEvent' in window) &&
      typeof HTMLVideoElement !== 'undefined' &&
      'requestVideoFrameCallback' in HTMLVideoElement.prototype,
  )
  return ok
}
