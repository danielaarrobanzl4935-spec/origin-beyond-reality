import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Chapter =
  | 'entry'
  | 'awakening'
  | 'ascension'
  | 'universe'
  | 'blackhole'
  | 'beyond'
  | 'creation'
  | 'portal'
  | 'complete';

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

interface AudioState {
  enabled: boolean;
  volume: number;
  muted: boolean;
  play: () => void;
  pause: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleEnabled: () => void;
}

interface AppState {
  currentChapter: Chapter;
  previousChapter: Chapter | null;
  progress: number;
  isLoading: boolean;
  loadingProgress: number;
  quality: QualityLevel;
  reducedMotion: boolean;
  fullscreen: boolean;
  freeExploration: boolean;
  showChapterMenu: boolean;
  scrollProgress: number;
  audio: AudioState;

  setChapter: (chapter: Chapter) => void;
  setProgress: (progress: number) => void;
  setLoading: (loading: boolean) => void;
  setLoadingProgress: (progress: number) => void;
  setQuality: (quality: QualityLevel) => void;
  setReducedMotion: (reduced: boolean) => void;
  toggleFullscreen: () => void;
  toggleFreeExploration: () => void;
  toggleChapterMenu: () => void;
  reset: () => void;
}

const initialAudioState: AudioState = {
  enabled: false,
  volume: 0.5,
  muted: false,
  play: () => {},
  pause: () => {},
  setVolume: () => {},
  toggleMute: () => {},
  toggleEnabled: () => {},
};

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentChapter: 'entry',
      previousChapter: null,
      progress: 0,
      isLoading: true,
      loadingProgress: 0,
      quality: 'high',
      reducedMotion: false,
      fullscreen: false,
      freeExploration: false,
      showChapterMenu: false,
      scrollProgress: 0,
      audio: initialAudioState,

      setChapter: (chapter: Chapter) => set((state) => ({
        previousChapter: state.currentChapter,
        currentChapter: chapter,
      })),

      setProgress: (progress) => set({ progress, scrollProgress: progress }),

      setLoading: (isLoading) => set({ isLoading }),

      setLoadingProgress: (loadingProgress) => set({ loadingProgress }),

      setQuality: (quality) => set({ quality }),

      setReducedMotion: (reducedMotion: boolean) => set({ reducedMotion }),

      toggleFullscreen: () => set((state) => ({ fullscreen: !state.fullscreen })),

      toggleFreeExploration: () => set((state) => ({ freeExploration: !state.freeExploration })),

      toggleChapterMenu: () => set((state) => ({ showChapterMenu: !state.showChapterMenu })),

      reset: () => set({
        currentChapter: 'entry',
        previousChapter: null,
        progress: 0,
        scrollProgress: 0,
        freeExploration: false,
      }),
    }),
    {
      name: 'origin-settings',
      partialize: (state) => ({
        quality: state.quality,
        reducedMotion: state.reducedMotion,
        audio: {
          volume: state.audio.volume,
          muted: state.audio.muted,
        },
      }),
    }
  )
);

export const useAudioStore = create<AudioState>()(
  persist(
    (set, get) => ({
      enabled: false,
      volume: 0.5,
      muted: false,
      play: () => set({ enabled: true }),
      pause: () => set({ enabled: false }),
      setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
      toggleMute: () => set((state) => ({ muted: !state.muted })),
      toggleEnabled: () => set((state) => ({ enabled: !state.enabled })),
    }),
    {
      name: 'origin-audio',
    }
  )
);

export const chapterOrder: Chapter[] = [
  'entry',
  'awakening',
  'ascension',
  'universe',
  'blackhole',
  'beyond',
  'creation',
  'portal',
  'complete',
];

export const chapterLabels: Record<Chapter, string> = {
  entry: 'Abertura',
  awakening: 'I. O Despertar',
  ascension: 'II. A Ascensão',
  universe: 'III. O Universo',
  blackhole: 'IV. O Buraco Negro',
  beyond: 'V. Além da Realidade',
  creation: 'VI. A Criação',
  portal: 'VII. O Portal',
  complete: 'Fim',
};