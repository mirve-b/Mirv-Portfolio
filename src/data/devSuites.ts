import kaelThumbnailVideo from '../assets/DEV/KAEL/kael_thumbnail.mp4'
import mableThumbnailVideo from '../assets/DEV/MABLE/thumbnail.mp4'
import tethrThumbnail from '../assets/DEV/TETHR/thumbnail.webp'
// a motion graphic built from the site's own gradient, wordmark and packs (scripts/video/dosis)
import dosisThumbnailVideo from '../assets/DEV/DOSIS/thumbnail.mp4'
// a real recording of the live site: the hero, the story and the menu
import flipNGrillThumbnailVideo from '../assets/DEV/FLIP N GRILL/thumbnail.mp4'

export type DevSuiteMedia = {
  previewVideoSrc?: string
  previewImageSrc?: string
  previewOnly?: boolean
}

const DEV_SUITE_MEDIA: Record<string, DevSuiteMedia> = {
  kael: {
    previewVideoSrc: kaelThumbnailVideo,
  },
  dosis: {
    previewVideoSrc: dosisThumbnailVideo,
    previewOnly: true,
  },
  mable: {
    previewVideoSrc: mableThumbnailVideo,
    previewOnly: true,
  },
  'flip-n-grill': {
    previewVideoSrc: flipNGrillThumbnailVideo,
    previewOnly: true,
  },
  tethr: {
    previewImageSrc: tethrThumbnail,
  },
}

export function getDevSuiteMedia(suiteId: string): DevSuiteMedia | undefined {
  return DEV_SUITE_MEDIA[suiteId]
}
