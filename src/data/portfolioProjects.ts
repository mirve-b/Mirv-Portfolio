import type { ExpertiseCategory } from '../lib/pageNavigation'

export type ProjectDetailType = 'gallery' | 'video-showcase' | 'dev-suite' | 'art-suite'
export type ThumbnailType = 'image' | 'video'

export type PortfolioProjectMeta = {
  id: string
  category: ExpertiseCategory
  title: string
  titleMark?: string
  subtitle: string
  description?: string
  techStack?: string[]
  parentSuiteId?: string
  thumbnailType?: ThumbnailType
  thumbnailPosition?: string
  detailType?: ProjectDetailType
  galleryMaxColumns?: number
  /** Pack pieces at a shared row height, no crop, wrap when they do not fit. */
  galleryLayout?: 'pack'
  /** Opens this URL instead of an in-site project view. */
  externalUrl?: string
  ctaLabel?: string
}

export type PortfolioProject = PortfolioProjectMeta & {
  thumbnail: string
  gallery: string[]
}

/**
 * Portfolio metadata — assets are loaded on demand via projectAssets/.
 */
export const PORTFOLIO_PROJECTS: PortfolioProjectMeta[] = [
  {
    id: 'somewhere-else',
    category: 'art',
    title: 'SOMEWHERE ELSE',
    subtitle: 'NARRATIVE ILLUSTRATIONS',
    detailType: 'gallery',
    galleryLayout: 'pack',
  },
  {
    id: 'after-hours',
    category: 'art',
    title: 'After Hours',
    subtitle: 'Portraits',
    detailType: 'gallery',
  },
  {
    id: 'second-skin',
    category: 'art',
    title: 'Second Skin',
    subtitle: 'Character Concepts',
    detailType: 'gallery',
  },
  {
    id: 'archive',
    category: 'art',
    title: 'Archive',
    subtitle: 'Illustrations',
    detailType: 'gallery',
  },
  {
    id: 'toy-box',
    category: 'art',
    title: 'TOY BOX',
    subtitle: 'Mirvé Kids',
    detailType: 'art-suite',
  },
  {
    id: 'character-designs',
    category: 'art',
    parentSuiteId: 'toy-box',
    title: 'Character Designs',
    subtitle: 'TOY BOX',
    detailType: 'gallery',
  },
  {
    id: 'childrens-book-illustrations',
    category: 'art',
    parentSuiteId: 'toy-box',
    title: "Children's Book Illustrations",
    subtitle: 'TOY BOX',
    detailType: 'gallery',
    galleryMaxColumns: 3,
  },
  {
    id: 'frames',
    category: 'art',
    title: 'Frames',
    subtitle: 'Animations',
    thumbnailType: 'video',
    detailType: 'gallery',
  },
  {
    id: 'kael',
    category: 'development',
    title: 'KAEL',
    titleMark: 'TOP 3 · CAPSTONE PROJECT',
    subtitle: 'Autonomous portfolio engine',
    description:
      'KAEL is an autonomous career intelligence layer that runs silently on your machine. You create; it orchestrates everything else, turning raw work into living portfolios, case studies and applications in real time. A single verified talent graph links creators, recruiters and institutions, collapsing hiring, screening and coursework into one intelligent flow. Engineered to eliminate up to 80% of manual professional overhead.',
    techStack: ['Flutter / Dart'],
    detailType: 'dev-suite',
  },
  {
    id: 'kael-bot',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Bot',
    subtitle: 'Concept · your personal agent, trained on you',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-autopilot',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Autopilot',
    subtitle: 'Concept · keeps your career updated while you sleep',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-portfolio',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Portfolio',
    subtitle: 'AI-generated portfolios from your niche & taste',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-case-study',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Case Study',
    subtitle: 'Automated case study builder',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-talent',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Talent View',
    subtitle: 'Concept · verified profiles for recruiters & universities',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-notes',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Notes',
    subtitle: 'Concept · iPad notes synced with desktop',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-profile',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Profile',
    subtitle: 'AI profile generation',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-job-match',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL Job Match',
    subtitle: 'AI job description matching',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'kael-ats-cv',
    category: 'development',
    parentSuiteId: 'kael',
    title: 'KAEL ATS CV',
    subtitle: 'ATS-compatible resume export',
    thumbnailType: 'video',
    detailType: 'video-showcase',
  },
  {
    id: 'dosis',
    category: 'development',
    title: 'DOSIS',
    subtitle: 'Online dermatology clinic',
    description:
      'An end-to-end build for an online dermatology clinic: brand design, product design, branding, the logo, the website and the CRM behind it. Patients see a dermatologist online, and if they need treatment it is prescribed, prepared with their name and dose, and delivered to their door.',
    detailType: 'dev-suite',
    externalUrl: 'https://dosis-kappa.vercel.app/',
    ctaLabel: 'DOSIS',
  },
  {
    id: 'mable',
    category: 'development',
    title: 'MABLE STUDIO',
    subtitle: 'a design x code studio',
    description:
      'An independent creative studio exploring the intersection of expressive branding, unconventional web design and development. MABLE builds distinctive digital worlds for businesses that dare to be different.',
    detailType: 'dev-suite',
    externalUrl: 'https://mable.cc',
    ctaLabel: 'MABLE',
  },
  {
    id: 'flip-n-grill',
    category: 'development',
    title: 'FLIP & GRILL',
    subtitle: 'Smash burger website',
    description:
      'A website bringing Flip N Grill’s personality, story, and menu to life.',
    detailType: 'dev-suite',
    externalUrl: 'https://flip-n-grill.vercel.app/',
    ctaLabel: 'FLIP & GRILL',
  },
  {
    id: 'tethr',
    category: 'development',
    title: 'TETHR',
    subtitle: 'Tethered Together',
    description:
      'A premium chat and community platform for creative professionals, artists, architects, designers, and business-minded people who care about aesthetics and privacy. Tethr elevates messaging with a sleek interface and features built for people who want more than just conversation.',
    detailType: 'dev-suite',
    externalUrl: 'https://www.behance.net/gallery/244113065/TETHR',
    ctaLabel: 'TETHR',
  },
  {
    id: 'blvck',
    category: 'ui-ux',
    title: 'BLVCK',
    subtitle: 'Online Jewellery Store',
    detailType: 'gallery',
    galleryMaxColumns: 1,
  },
  {
    id: 'doubleu',
    category: 'ui-ux',
    title: 'DOUBLEU',
    subtitle: 'Clothing Brand Website',
    detailType: 'gallery',
    galleryMaxColumns: 1,
  },
  {
    id: 'molly',
    category: 'ui-ux',
    title: 'MOLLY',
    subtitle: 'Product Design',
    detailType: 'gallery',
    galleryMaxColumns: 1,
  },
]

export function getProjectsMetaForCategory(
  category: ExpertiseCategory,
): PortfolioProjectMeta[] {
  return PORTFOLIO_PROJECTS.filter((project) => project.category === category)
}

/** Top-level cards for an expertise tab (excludes nested suite children). */
export function getCategoryGridProjects(
  category: ExpertiseCategory,
): PortfolioProjectMeta[] {
  return getProjectsMetaForCategory(category).filter((project) => !project.parentSuiteId)
}

export function getDevTabProjects(): PortfolioProjectMeta[] {
  return PORTFOLIO_PROJECTS.filter(
    (project) => project.category === 'development' && project.detailType === 'dev-suite',
  )
}

export function getDevSuiteShowcaseProjects(suiteId: string): PortfolioProjectMeta[] {
  return PORTFOLIO_PROJECTS.filter(
    (project) => project.parentSuiteId === suiteId && project.detailType === 'video-showcase',
  )
}

export function getArtSuiteProjects(suiteId: string): PortfolioProjectMeta[] {
  return PORTFOLIO_PROJECTS.filter(
    (project) => project.parentSuiteId === suiteId && project.detailType === 'gallery',
  )
}

export function getProjectMetaById(projectId: string): PortfolioProjectMeta | undefined {
  return PORTFOLIO_PROJECTS.find((project) => project.id === projectId)
}

export function isProjectOpenable(project: PortfolioProjectMeta): boolean {
  if (project.externalUrl) return false
  return (
    project.detailType === 'gallery' ||
    project.detailType === 'dev-suite' ||
    project.detailType === 'art-suite'
  )
}
