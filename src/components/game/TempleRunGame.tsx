import React from 'react';
import { QuestGameConfig } from '../../types';
import { IframeGameHost } from './IframeGameHost';

export interface TempleRunGameProps {
  gameConfig: QuestGameConfig;
  onComplete: (score: number) => void;
  courseCode?: string;
  courseTitle?: string;
}

export const TempleRunGame: React.FC<TempleRunGameProps> = ({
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
      gameMode="temple-run"
      iframePath="/games/temple_run/index.html"
      readyMessageType="TEMPLE_RUN_READY"
      versionParam="temple_run_v6"
      bootLabel="Entering Lost Ruins..."
      iframeTitle="SYLLABORN RUN: Lost Kingdom - Temple Run Edition"
    />
  );
};
