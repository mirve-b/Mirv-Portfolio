import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { loadProjectShowcaseVideo } from '../../data/projectAssets'
import styles from './ShowcaseVideoCard.module.css'

export function MediaLoader({ label = 'Loading preview' }: { label?: string }) {
  return (
    <div className={styles.mediaLoader} aria-hidden="true">
      <span className={styles.mediaLoaderSpinner} />
      <span className={styles.mediaLoaderText}>{label}</span>
    </div>
  )
}

export function ShowcaseVideoCard({
  poster,
  projectId,
}: {
  poster: string
  projectId: string
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  /** Set when the visitor pauses a film themselves, so scrolling back doesn't restart it. */
  const userPausedRef = useRef(false)
  const loadedVideoSrcRef = useRef<string | null>(null)
  const [videoSrc, setVideoSrc] = useState<string>()
  const [videoLoading, setVideoLoadingState] = useState(false)
  const [videoActive, setVideoActive] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  /** An autoplay start is under way: the poster stays up quietly (no spinner, no play button). */
  const [autoPending, setAutoPending] = useState(false)

  const showPlayButton = !videoLoading && !isPlaying && !autoPending

  useEffect(() => {
    let cancelled = false

    void loadProjectShowcaseVideo(projectId).then((src) => {
      if (!cancelled && src) setVideoSrc(src)
    })

    return () => {
      cancelled = true
    }
  }, [projectId, poster])

  useEffect(() => {
    setVideoLoadingState(false)
    setVideoActive(false)
    setIsPlaying(false)
    setAutoPending(false)
    userPausedRef.current = false
    loadedVideoSrcRef.current = null
  }, [poster, projectId])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoActive) return

    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)

    video.addEventListener('play', onPlay)
    video.addEventListener('pause', onPause)

    return () => {
      video.removeEventListener('play', onPlay)
      video.removeEventListener('pause', onPause)
    }
  }, [videoActive])

  const startVideo = useCallback(
    async (quiet: boolean) => {
      const video = videoRef.current
      if (!video) return

      // a click shows the loader; an autoplay start just keeps the poster up
      const setVideoLoading = quiet ? setAutoPending : setVideoLoadingState
      setVideoLoading(true)

      if (videoActive && video.paused && loadedVideoSrcRef.current) {
        video.muted = true
        try {
          await video.play()
          setIsPlaying(true)
        } catch {
          /* playback blocked */
        } finally {
          setVideoLoading(false)
        }
        return
      }

      let src = videoSrc
      if (!src) {
        src = await loadProjectShowcaseVideo(projectId)
        if (!src) {
          setVideoLoading(false)
          return
        }
        setVideoSrc(src)
      }

      const startPlayback = async () => {
        video.loop = true
        video.muted = true

        try {
          await video.play()
        } catch {
          /* autoplay blocked */
        }

        setVideoActive(true)
        setIsPlaying(true)
        setVideoLoading(false)
      }

      try {
        if (loadedVideoSrcRef.current !== src) {
          loadedVideoSrcRef.current = src
          video.src = src
          video.preload = 'auto'

          await new Promise<void>((resolve, reject) => {
            const onReady = () => {
              cleanup()
              resolve()
            }
            const onError = () => {
              cleanup()
              reject(new Error('Video failed to load'))
            }
            const cleanup = () => {
              video.removeEventListener('canplay', onReady)
              video.removeEventListener('error', onError)
            }

            video.addEventListener('canplay', onReady, { once: true })
            video.addEventListener('error', onError, { once: true })
            video.load()
          })
        } else if (video.readyState < 3) {
          await new Promise<void>((resolve, reject) => {
            const onReady = () => {
              cleanup()
              resolve()
            }
            const onError = () => {
              cleanup()
              reject(new Error('Video failed to load'))
            }
            const cleanup = () => {
              video.removeEventListener('canplay', onReady)
              video.removeEventListener('error', onError)
            }

            video.addEventListener('canplay', onReady, { once: true })
            video.addEventListener('error', onError, { once: true })
          })
        }

        await startPlayback()
      } catch {
        setVideoLoading(false)
      }
    },
    [projectId, videoActive, videoSrc],
  )

  const handlePlayButton = useCallback(
    (event: MouseEvent) => {
      event.stopPropagation()
      userPausedRef.current = false
      void startVideo(false)
    },
    [startVideo],
  )

  // Autoplay: each film starts (muted, looping) as its card scrolls into view and pauses when it
  // leaves, so only the films on screen play. Reduced-motion visitors keep the play button.
  const startRef = useRef(startVideo)
  startRef.current = startVideo
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        const video = videoRef.current
        if (!video) return
        if (entry.isIntersecting) {
          if (userPausedRef.current || !video.paused) return
          if (loadedVideoSrcRef.current) void video.play().catch(() => {})
          else void startRef.current(true)
        } else if (!video.paused) {
          video.pause()
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [poster, projectId])

  const handleVideoClick = useCallback(async () => {
    if (!videoActive || videoLoading || showPlayButton) return

    const video = videoRef.current
    if (!video) return

    if (video.paused) {
      userPausedRef.current = false
      video.muted = true
      try {
        await video.play()
        setIsPlaying(true)
      } catch {
        /* playback blocked */
      }
      return
    }

    userPausedRef.current = true
    video.pause()
    setIsPlaying(false)
  }, [showPlayButton, videoActive, videoLoading])

  return (
    <div ref={wrapRef} className={styles.showcaseVideoWrap}>
      {videoLoading ? (
        <div className={styles.showcaseLoaderSlot}>
          <MediaLoader label="Loading video" />
        </div>
      ) : null}
      {!videoActive ? (
        <img
          src={poster}
          alt=""
          className={styles.showcasePoster}
          draggable={false}
          decoding="async"
        />
      ) : null}
      <video
        ref={videoRef}
        className={styles.showcaseVideo}
        data-ready={poster ? 'true' : undefined}
        data-active={videoActive ? 'true' : undefined}
        loop
        muted
        playsInline
        preload="none"
        draggable={false}
        onClick={handleVideoClick}
      />
      {showPlayButton ? (
        <button
          type="button"
          className={styles.showcasePlayButton}
          aria-label="Play video"
          onClick={handlePlayButton}
        >
          <span className={styles.showcasePlayIcon} aria-hidden="true">
            <svg viewBox="0 0 12 14" fill="none">
              <path d="M1 1.5L11 7L1 12.5V1.5Z" fill="currentColor" />
            </svg>
          </span>
        </button>
      ) : null}
      {videoActive && isPlaying && !videoLoading ? (
        <div className={styles.showcasePausedHint} aria-hidden="true" />
      ) : null}
    </div>
  )
}
