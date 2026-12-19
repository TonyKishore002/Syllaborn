import React from 'react';
import { QuestGameConfig } from '../../types';
import { IframeGameHost } from './IframeGameHost';

export interface CarGameProps {
  gameConfig: QuestGameConfig;
  onComplete: (score: number) => void;
  courseCode?: string;
  courseTitle?: string;
}

export const CarGame: React.FC<CarGameProps> = ({
  gameConfig,
  onComplete,
  courseCode,
  courseTitle,
}) => {
  return (
    <IframeGameHost
      gameConfig={gameConfig}
      onComplete={onComplete}
      courseCode={courseCode}
      courseTitle={courseTitle}
      gameMode="car-game"
      iframePath="/games/car_game/index.html"
      readyMessageType="CAR_GAME_READY"
      versionParam="neon_circuit_v18"
      bootLabel="Booting Neon Circuit..."
      iframeTitle="NEON RUN: Midnight Circuit - Syllaborn Portal Edition"
    />
  );
};
