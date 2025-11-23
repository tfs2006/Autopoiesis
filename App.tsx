import React, { useState } from 'react';
import UniverseCanvas from './components/UniverseCanvas';
import Overlay from './components/Overlay';
import { ArchitectDecision, SimulationStats } from './types';

const App: React.FC = () => {
  const [currentDecision, setCurrentDecision] = useState<ArchitectDecision | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [stats, setStats] = useState<SimulationStats>({
    particleCount: 0,
    structureCount: 0,
    energy: 0,
    elapsedTime: 0
  });

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black font-sans">
      <UniverseCanvas 
        onStatsUpdate={setStats}
        onDecisionUpdate={setCurrentDecision}
        onProcessingChange={setIsProcessing}
      />
      <Overlay 
        decision={currentDecision} 
        stats={stats}
        isProcessing={isProcessing}
      />
    </div>
  );
};

export default App;