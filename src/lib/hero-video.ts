export const HERO_VIDEO_SRC = '/videos/hero-bg.mp4';
export const HERO_POSTER_SRC = '/videos/hero-poster.webp';

declare global {
  interface Window {
    __syllabornHeroVideo?: HTMLVideoElement;
    __syllabornHeroHost?: HTMLDivElement;
  }
}

function configureHeroVideo(video: HTMLVideoElement): HTMLVideoElement {
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  video.autoplay = true;
  video.preload = 'auto';
  video.poster = HERO_POSTER_SRC;
  video.width = 1280;
  video.height = 720;
  video.tabIndex = -1;
  video.disablePictureInPicture = true;
  video.setAttribute('aria-hidden', 'true');
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.className = 'w-full h-full object-cover pointer-events-none select-none';

  const currentSrc = video.getAttribute('src');
  if (currentSrc !== HERO_VIDEO_SRC) {
    video.src = HERO_VIDEO_SRC;
    video.load();
  }
  return video;
}

/**
 * Returns a persistent, pre-warmed HTMLVideoElement so repeated navigations
 * or initial boot on `/` do not restart network fetch or decoder setup.
 */
export function getOrCreateHeroVideo(): HTMLVideoElement | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  if (window.__syllabornHeroVideo) {
    return configureHeroVideo(window.__syllabornHeroVideo);
  }

  const video = configureHeroVideo(document.createElement('video'));
  window.__syllabornHeroVideo = video;
  return video;
}

/**
 * Pre-warms and starts decoding the hero background video immediately
 * (e.g., on link pointerdown/touchstart/hover before route transition).
 */
export function prewarmHeroVideo(): void {
  const video = getOrCreateHeroVideo();
  if (!video) return;

  if (video.readyState === 0) {
    video.load();
  }
  void video.play().catch(() => {
    // Autoplay may still be settling; LandingPage attaches event listeners to resume immediately.
  });
}

/**
 * Removes any temporary early prewarm container from index.html once LandingPage mounts the video.
 */
export function cleanupEarlyHeroHost(): void {
  if (typeof window === 'undefined') return;
  if (window.__syllabornHeroHost && window.__syllabornHeroHost.parentNode) {
    window.__syllabornHeroHost.parentNode.removeChild(window.__syllabornHeroHost);
    window.__syllabornHeroHost = undefined;
  }
}
