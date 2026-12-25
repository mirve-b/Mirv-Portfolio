import { createProjectAssetLoader } from './types'

const loadThumbnail = () =>
  import('../../assets/DEV/KAEL/posters/Talent.webp').then((m) => m.default)

const loadVideo = () =>
  import('../../assets/DEV/KAEL/Talent.mp4').then((m) => m.default)

export default createProjectAssetLoader(loadThumbnail, async () => [await loadVideo()])
