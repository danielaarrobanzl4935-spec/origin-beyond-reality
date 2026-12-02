'use client';

import { useEffect, useState } from 'react';
import { Canvas, extend } from '@react-three/fiber';
import { EffectComposer, Bloom, SMAA } from '@react-three/postprocessing';
import { SMAAPreset, EdgeDetectionMode } from 'postprocessing';
import { useStore } from '@/store';
import { EntryScene } from '@/components/scenes/EntryScene';
import { AwakeningScene } from '@/components/scenes/AwakeningScene';
import { AscensionScene } from '@/components/scenes/AscensionScene';
import { UniverseScene } from '@/components/scenes/UniverseScene';
import { BlackHoleScene } from '@/components/scenes/BlackHoleScene';
import { BeyondScene } from '@/components/scenes/BeyondScene';
import { CreationScene } from '@/components/scenes/CreationScene';
import { PortalScene } from '@/components/scenes/PortalScene';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { ChapterIndicator } from '@/components/ui/ChapterIndicator';
import { QualitySelector } from '@/components/ui/QualitySelector';
import { AudioController } from '@/components/ui/AudioController';
import { ChapterMenu } from '@/components/ui/ChapterMenu';
import { LoadingScreen } from '@/components/ui/LoadingScreen';

extend({ EffectComposer, Bloom, SMAA });

const QUALITY_SETTINGS = {
  low: { pixelRatio: 1, bloomStrength: 0.5, particleCount: 5000, enablePostProcessing: false },
  medium: { pixelRatio: 1.5, bloomStrength: 0.8, particleCount: 15000, enablePostProcessing: true },
  high: { pixelRatio: 2, bloomStrength: 1.2, particleCount: 30000, enablePostProcessing: true },
  ultra: { pixelRatio: Math.min(window.devicePixelRatio, 2), bloomStrength: 1.5, particleCount: 50000, enablePostProcessing: true },
};

function SceneRenderer() {
  const { currentChapter, quality } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const settings = QUALITY_SETTINGS[quality];

  const sceneMap: Record<string, React.ReactNode> = {
    entry: <EntryScene />,
    awakening: <AwakeningScene />,
    ascension: <AscensionScene />,
    universe: <UniverseScene />,
    blackhole: <BlackHoleScene />,
    beyond: <BeyondScene />,
    creation: <CreationScene />,
    portal: <PortalScene />,
    complete: <PortalScene />,
  };

  return (
    <Canvas
      camera={{ position: [0, 0, 50], fov: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
        stencil: false,
        depth: true,
        logarithmicDepthBuffer: true,
      }}
      shadows={quality !== 'low'}
      dpr={[settings.pixelRatio, settings.pixelRatio]}
    >
      <color attach="background" args={['#000000']} />
      <fog attach="fog" args={['#000000', 100, 1000]} />

      <ambientLight intensity={0.3} color="#ffffff" />
      <directionalLight
        position={[100, 200, 100]}
        intensity={2}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={500}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
      />

      {sceneMap[currentChapter] || null}

      {settings.enablePostProcessing && (
        <EffectComposer multisampling={quality === 'ultra' ? 4 : 2}>
          <Bloom
            intensity={settings.bloomStrength}
            radius={0.8}
            luminanceThreshold={0.1}
          />
          <SMAA
            preset={quality === 'ultra' ? SMAAPreset.ULTRA : SMAAPreset.HIGH}
            edgeDetectionMode={quality === 'ultra' ? EdgeDetectionMode.COLOR : EdgeDetectionMode.LUMA}
          />
        </EffectComposer>
      )}
    </Canvas>
  );
}

export function SceneManager() {
  const { isLoading, loadingProgress } = useStore();
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  if (!hasHydrated) {
    return (
      <div style={{ width: '100vw', height: '100vh', background: '#000' }}>
        <LoadingScreen progress={loadingProgress} />
      </div>
    );
  }

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <SceneRenderer />
      <CustomCursor />
      <ChapterIndicator />
      <QualitySelector />
      <AudioController />
      <ChapterMenu />
      {isLoading && <LoadingScreen progress={loadingProgress} />}
    </div>
  );
}