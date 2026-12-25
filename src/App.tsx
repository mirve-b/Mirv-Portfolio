import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import {
  loadCategoryThumbnails,
  loadProjectAssets,
  mergeProjectWithAssets,
} from './data/projectAssets'
import {
  getProjectMetaById,
  isProjectOpenable,
  type PortfolioProject,
} from './data/portfolioProjects'
import { AboutSection } from './components/AboutSection'
import { ExpertiseSection } from './components/ExpertiseSection'
import { LazyFooter } from './components/Footer/LazyFooter'
import { Hero } from './components/Hero'
import { IntroSplash } from './components/IntroSplash'
import { NameMarquee } from './components/NameMarquee'
import { CURTAIN_COVER_S, CURTAIN_HOLD_MS, PageCurtain, type CurtainPhase } from './components/PageCurtain'
import { Navbar } from './components/Navbar'
import { AboutIntro } from './components/AboutIntro'
import { FounderSection } from './components/FounderSection'
import { warmExpertisePage } from './components/ExpertiseSection/thumbnails'
import { hasSeenIntro, markIntroSeen } from './lib/introStorage'
import { pageSlideTween } from './lib/motion'
import { preloadSpotifyIframeApi } from './components/NowPlaying/spotifyPreload'
import {
  type AppRoute,
  type ExpertiseCategory,
  getInitialRoute,
  pathToRoute,
  readRouteFromHistoryState,
  routeDepth,
  routeToPath,
  storeRoute,
  syncBrowserHistory,
} from './lib/pageNavigation'
import styles from './App.module.css'
import { scrollPageTo } from './lib/smoothScroll'

const ProjectGallery = lazy(() =>
  import('./components/ProjectGallery').then((m) => ({ default: m.ProjectGallery })),
)

const DevSuiteView = lazy(() =>
  import('./components/DevSuiteView').then((m) => ({ default: m.DevSuiteView })),
)

const ToyBoxSuiteView = lazy(() =>
  import('./components/ToyBoxSuiteView').then((m) => ({ default: m.ToyBoxSuiteView })),
)

function isSuiteDetail(detailType: string | undefined) {
  return detailType === 'dev-suite' || detailType === 'art-suite'
}

const instantTransition = { duration: 0 }
/** Longest the page-switch curtain waits for the next page's pictures before fading anyway. */
const CURTAIN_READY_MAX_MS = 1500

const pageVariants = {
  initial: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
  }),
  animate: {
    x: 0,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? '-100%' : '100%',
  }),
}

function App() {
  const skipIntro = hasSeenIntro()
  const [showContent, setShowContent] = useState(skipIntro)
  const [showSplash, setShowSplash] = useState(!skipIntro)
  const [route, setRoute] = useState<AppRoute>(() => getInitialRoute())
  const [loadedProject, setLoadedProject] = useState<PortfolioProject | null>(null)
  const [transitionDirection, setTransitionDirection] = useState(1)
  const [transitionInstant, setTransitionInstant] = useState(false)
  const [expertiseEntrancePending, setExpertiseEntrancePending] = useState(false)
  const expertiseEntrancePendingRef = useRef(false)
  const routeRef = useRef(route)
  const projectLoadRequest = useRef(0)
  const projectCache = useRef<Map<string, PortfolioProject>>(new Map())
  const galleryEntranceRef = useRef(false)
  const historyReady = useRef(false)

  routeRef.current = route

  const pageTransition = transitionInstant ? instantTransition : pageSlideTween
  const slideCompleteRef = useRef(false)

  useEffect(() => {
    syncBrowserHistory(routeRef.current, 'replace')
    historyReady.current = true
  }, [])

  useEffect(() => {
    if (!showContent) return
    void preloadSpotifyIframeApi()
    void loadCategoryThumbnails('development')
  }, [showContent])

  useEffect(() => {
    storeRoute(route)
  }, [route])

  useEffect(() => {
    if (route.type === 'home') return
    void import('./components/ProjectGallery')
    void import('./components/DevSuiteView')
    void import('./components/ToyBoxSuiteView')
    void loadCategoryThumbnails('development')
  }, [route.type])

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const previous = routeRef.current
      const next =
        readRouteFromHistoryState(event.state) ??
        pathToRoute(window.location.pathname) ??
        { type: 'home' }

      if (
        next.type === previous.type &&
        (next.type === 'home' ||
          (next.type === 'expertise' &&
            previous.type === 'expertise' &&
            next.category === previous.category) ||
          (next.type === 'project' &&
            previous.type === 'project' &&
            next.projectId === previous.projectId))
      ) {
        return
      }

      setTransitionInstant(true)

      setExpertiseEntrancePending(false)
      expertiseEntrancePendingRef.current = false
      setTransitionDirection(routeDepth(next) >= routeDepth(previous) ? 1 : -1)

      setRoute(next)
    }

    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (route.type !== 'project') return

    const { projectId } = route
    const meta = getProjectMetaById(projectId)
    if (!meta) return

    const cached = projectCache.current.get(projectId)
    if (cached) {
      setLoadedProject(cached)
      return
    }

    if (isSuiteDetail(meta.detailType)) {
      const merged = mergeProjectWithAssets(meta, { thumbnail: '', gallery: [] })
      projectCache.current.set(projectId, merged)
      setLoadedProject(merged)
      return
    }

    galleryEntranceRef.current = true
    setLoadedProject(null)

    const requestId = ++projectLoadRequest.current

    loadProjectAssets(projectId)
      .then((assets) => {
        if (projectLoadRequest.current !== requestId) return
        const merged = mergeProjectWithAssets(meta, assets)
        projectCache.current.set(projectId, merged)
        setLoadedProject(merged)
      })
      .catch(() => {
        if (projectLoadRequest.current !== requestId) return
        const next = { type: 'home' as const }
        syncBrowserHistory(next, 'replace')
        setTransitionInstant(true)
        setRoute(next)
      })
  }, [route])

  const applyRoute = useCallback((next: AppRoute, mode: 'push' | 'replace') => {
    if (historyReady.current) {
      syncBrowserHistory(next, mode)
    }
    setRoute(next)
  }, [])

  const navigate = useCallback(
    (next: AppRoute) => {
      applyRoute(next, 'push')
    },
    [applyRoute],
  )

  const replaceRoute = useCallback(
    (next: AppRoute) => {
      applyRoute(next, 'replace')
    },
    [applyRoute],
  )

  const [curtainPhase, setCurtainPhase] = useState<CurtainPhase>('idle')
  const [curtainRun, setCurtainRun] = useState(0)
  const curtainBusy = useRef(false)
  const curtainPending = useRef<(() => void) | null>(null)
  const curtainFallback = useRef(0)
  /** What the next page needs before it's shown (its pictures), if anything. */
  const curtainReady = useRef<Promise<void> | null>(null)

  const flushCurtain = useCallback(() => {
    window.clearTimeout(curtainFallback.current)
    const run = curtainPending.current
    if (!run) return
    curtainPending.current = null
    run()
    // Stay black until the new page is ready (its first pictures decoded), never more than
    // CURTAIN_READY_MAX_MS, then hold a beat so the wordmark registers, and fade away. The page then
    // appears complete, all at once, instead of frames first and pictures after.
    const ready = curtainReady.current ?? Promise.resolve()
    curtainReady.current = null
    const cap = new Promise<void>((resolve) => window.setTimeout(resolve, CURTAIN_READY_MAX_MS))
    void Promise.race([ready, cap]).then(() => {
      window.setTimeout(() => setCurtainPhase('reveal'), CURTAIN_HOLD_MS)
    })
    // Same safety net for the reveal, so the overlay can never trap clicks.
    curtainFallback.current = window.setTimeout(() => {
      curtainBusy.current = false
      setCurtainPhase('idle')
    }, 1600 + CURTAIN_HOLD_MS + CURTAIN_READY_MAX_MS)
  }, [])

  /**
   * Sweep the curtain over the page, run the navigation while it's covered,
   * then sweep it away. Falls back to running immediately for reduced motion.
   */
  const withCurtain = useCallback((run: () => void) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      run()
      return
    }
    if (curtainBusy.current) return
    curtainBusy.current = true
    curtainPending.current = run
    setCurtainRun((n) => n + 1)
    setCurtainPhase('cover')
    // Safety net in case the cover animation never reports completion.
    curtainFallback.current = window.setTimeout(flushCurtain, CURTAIN_COVER_S * 1000 + 900)
  }, [flushCurtain])

  const handleCurtainDone = useCallback(() => {
    window.clearTimeout(curtainFallback.current)
    curtainBusy.current = false
    setCurtainPhase('idle')
  }, [])

  const handleIntroReveal = useCallback(() => {
    markIntroSeen()
    setShowContent(true)
  }, [])

  const handleIntroExitComplete = useCallback(() => {
    setShowSplash(false)
  }, [])

  const beginAnimatedNavigation = useCallback((direction: number) => {
    setTransitionDirection(direction)
    setTransitionInstant(false)
  }, [])

  const navigateToExpertise = useCallback(
    (category: ExpertiseCategory) => {
      // start fetching the page's pictures now, while the black fades in
      curtainReady.current = warmExpertisePage(category)
      withCurtain(() => {
        // the swap happens behind the black, so it's instant: the page is simply there, whole,
        // when the black fades (no hidden slide, no cards held back until it ends)
        setTransitionInstant(true)
        navigate({ type: 'expertise', category })
      })
    },
    [navigate, withCurtain],
  )

  const navigateHome = useCallback(() => {
    if (routeRef.current.type === 'home') {
      scrollPageTo(0)
      return
    }

    withCurtain(() => {
      setTransitionDirection(-1)
      setTransitionInstant(true)

      navigate({ type: 'home' })
    })
  }, [navigate, withCurtain])

  const openedSuiteChildRef = useRef(false)

  const openProjectNow = useCallback(
    (projectId: string) => {
      const project = getProjectMetaById(projectId)
      if (!project || !isProjectOpenable(project)) return

      beginAnimatedNavigation(1)

      setExpertiseEntrancePending(false)
      expertiseEntrancePendingRef.current = false

      const current = routeRef.current
      openedSuiteChildRef.current =
        Boolean(project.parentSuiteId) &&
        current.type === 'project' &&
        current.projectId === project.parentSuiteId

      const cached = projectCache.current.get(projectId)
      galleryEntranceRef.current = cached == null
      setLoadedProject(cached ?? null)

      if (isSuiteDetail(project.detailType)) {
        const merged = mergeProjectWithAssets(project, { thumbnail: '', gallery: [] })
        projectCache.current.set(projectId, merged)
        setLoadedProject(merged)
        navigate({ type: 'project', projectId })
        return
      }

      navigate({ type: 'project', projectId })
    },
    [beginAnimatedNavigation, navigate],
  )

  const openProject = useCallback(
    (projectId: string) => {
      const project = getProjectMetaById(projectId)
      if (!project || !isProjectOpenable(project)) return
      withCurtain(() => openProjectNow(projectId))
    },
    [openProjectNow, withCurtain],
  )

  const backToExpertise = useCallback(
    (_category: ExpertiseCategory) => {
      withCurtain(() => {
        setTransitionInstant(true)

        window.history.back()
      })
    },
    [withCurtain],
  )

  const backFromProjectNow = useCallback(
    (projectId: string) => {
      const project = getProjectMetaById(projectId)
      if (!project) return

      setTransitionInstant(true)

      if (project.parentSuiteId) {
        if (openedSuiteChildRef.current) {
          openedSuiteChildRef.current = false
          window.history.back()
          return
        }

        beginAnimatedNavigation(-1)

        const parentId = project.parentSuiteId
        const parent = getProjectMetaById(parentId)
        if (!parent) {
          window.history.back()
          return
        }

        if (isSuiteDetail(parent.detailType)) {
          const merged = mergeProjectWithAssets(parent, { thumbnail: '', gallery: [] })
          projectCache.current.set(parentId, merged)
          setLoadedProject(merged)
        }

        replaceRoute({ type: 'project', projectId: parentId })
        return
      }

      window.history.back()
    },
    [beginAnimatedNavigation, replaceRoute],
  )

  const backFromProject = useCallback(
    (projectId: string) => {
      withCurtain(() => backFromProjectNow(projectId))
    },
    [backFromProjectNow, withCurtain],
  )

  const activeProjectMeta =
    route.type === 'project' ? getProjectMetaById(route.projectId) : undefined

  const projectReady =
    route.type === 'project' &&
    loadedProject != null &&
    activeProjectMeta != null &&
    loadedProject.id === activeProjectMeta.id

  useEffect(() => {
    if (route.type === 'project' && !activeProjectMeta) {
      const next = { type: 'home' as const }
      syncBrowserHistory(next, 'replace')
      setTransitionInstant(true)
      setRoute(next)
    }
  }, [route, activeProjectMeta])

  const isHome = route.type === 'home'
  const isProject = route.type === 'project'

  useEffect(() => {
    scrollPageTo(0, { immediate: true })
  }, [route])

  useLayoutEffect(() => {
    if (route.type !== 'home') return

    const frame = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'))
    })

    return () => window.cancelAnimationFrame(frame)
  }, [route])

  useEffect(() => {
    slideCompleteRef.current = false
  }, [route, transitionInstant])

  const handlePageSlideComplete = useCallback(() => {
    if (!expertiseEntrancePendingRef.current) return

    expertiseEntrancePendingRef.current = false
    setExpertiseEntrancePending(false)
  }, [])

  const projectView =
    projectReady && activeProjectMeta ? (
      activeProjectMeta.detailType === 'dev-suite' ? (
        <DevSuiteView
          key={activeProjectMeta.id}
          project={activeProjectMeta}
          onBack={() => backToExpertise(activeProjectMeta.category)}
        />
      ) : activeProjectMeta.detailType === 'art-suite' ? (
        <ToyBoxSuiteView
          key={activeProjectMeta.id}
          project={activeProjectMeta}
          onBack={() => backToExpertise(activeProjectMeta.category)}
          onOpenProject={openProject}
        />
      ) : loadedProject ? (
        <ProjectGallery
          key={loadedProject.id}
          project={loadedProject}
          onBack={() => backFromProject(activeProjectMeta.id)}
        />
      ) : null
    ) : null

  const pageKey =
    route.type === 'home'
      ? 'home'
      : route.type === 'expertise'
        ? `expertise-${route.category}`
        : `project-${route.projectId}`

  const analyticsPath = routeToPath(route)

  return (
    <div className={styles.app}>
      <PageCurtain
        phase={curtainPhase}
        runId={curtainRun}
        onCovered={flushCurtain}
        onRevealComplete={handleCurtainDone}
      />
      {showContent ? (
        <>
          <main className={styles.main}>
            <div className={styles.heroWrap}>
              <Navbar
                isHome={isHome}
                activeCategory={route.type === 'expertise' ? route.category : undefined}
                onNavigateHome={navigateHome}
                onSelectCategory={navigateToExpertise}
              />

              <div className={styles.viewStage}>
                <AnimatePresence
                  initial={false}
                  mode="popLayout"
                  custom={transitionDirection}
                >
                  <motion.div
                    key={pageKey}
                    className={`${styles.pageLayer}${
                      route.type === 'project' ? ` ${styles.pageProject}` : ''
                    }`}
                    custom={transitionDirection}
                    variants={pageVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    transition={pageTransition}
                    onAnimationComplete={() => {
                      if (transitionInstant || slideCompleteRef.current) return
                      slideCompleteRef.current = true
                      handlePageSlideComplete()
                    }}
                  >
                    {route.type === 'home' ? (
                      <>
                        <Hero active />
                        <AboutIntro />
                        <FounderSection />
                        <AboutSection
                          onSelectCategory={navigateToExpertise}
                          isHomeActive
                        />
                      </>
                    ) : null}

                    {route.type === 'expertise' ? (
                      <ExpertiseSection
                        category={route.category}
                        onOpenProject={openProject}
                        hideCards={expertiseEntrancePending}
                      />
                    ) : null}

                    {route.type === 'project' ? (
                      <Suspense
                        fallback={
                          <div className={styles.pageLoading}>
                            <span className={styles.pageLoadingSpinner} />
                          </div>
                        }
                      >
                        {projectView ? (
                          // The wrapper stays mounted for the page's whole life: dropping it once the
                          // entrance ends would change the tree and remount the page (it would show twice).
                          // `initial` is only read on mount, so later renders don't replay the slide.
                          <motion.div
                            key={`gallery-enter-${route.projectId}`}
                            custom={1}
                            variants={pageVariants}
                            initial={galleryEntranceRef.current ? 'initial' : false}
                            animate="animate"
                            transition={pageSlideTween}
                            onAnimationComplete={() => {
                              galleryEntranceRef.current = false
                            }}
                          >
                            {projectView}
                          </motion.div>
                        ) : (
                          <div className={styles.pageLoading}>
                            <span className={styles.pageLoadingSpinner} />
                          </div>
                        )}
                      </Suspense>
                    ) : null}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div
              className={styles.siteChrome}
              data-hidden={isProject ? 'true' : undefined}
              aria-hidden={isProject}
            >
              <NameMarquee />
              <LazyFooter
                scrollPfpEnabled={!isProject}
                scrollPfpKey={isHome ? 'home' : 'expertise'}
              />
            </div>
          </main>
        </>
      ) : null}

      {showSplash ? (
        <IntroSplash
          onReveal={handleIntroReveal}
          onExitComplete={handleIntroExitComplete}
        />
      ) : null}

      <Analytics path={analyticsPath} />
      <SpeedInsights route={analyticsPath} />
    </div>
  )
}

export default App
