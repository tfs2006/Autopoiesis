import React from 'react';
import { ArchitectDecision, SimulationStats } from '../types';

interface OverlayProps {
  decision: ArchitectDecision | null;
  stats: SimulationStats;
  isProcessing: boolean;
}

const Overlay: React.FC<OverlayProps> = ({ decision, stats, isProcessing }) => {
  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none p-6 flex flex-col justify-between z-10 font-mono">
      
      {/* Header / Stats */}
      <div className="flex justify-between items-start">
        <div className="bg-black/20 backdrop-blur-md p-4 rounded-br-2xl border-l-4 border-white/20">
          <h1 className="text-3xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 uppercase">
            Autopoiesis <span className="text-xs text-white/50 align-top">v2.0</span>
          </h1>
          <div className="mt-4 grid grid-cols-2 gap-4 text-xs text-gray-300">
            <div>
                <p className="text-gray-500 uppercase">Entities</p>
                <p className="text-xl font-light">{stats.particleCount}</p>
            </div>
            <div>
                <p className="text-gray-500 uppercase">Structures</p>
                <p className="text-xl font-light text-blue-300">{stats.structureCount}</p>
            </div>
            <div>
                <p className="text-gray-500 uppercase">Sys Energy</p>
                <p className="text-xl font-light">{stats.energy.toFixed(0)}J</p>
            </div>
            <div>
                <p className="text-gray-500 uppercase">Runtime</p>
                <p className="text-xl font-light">{stats.elapsedTime}s</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end space-y-2">
           <div className={`px-4 py-2 border ${isProcessing ? 'border-purple-500 text-purple-400 animate-pulse bg-purple-900/20' : 'border-emerald-500 text-emerald-400 bg-emerald-900/20'} text-xs font-bold uppercase tracking-widest rounded`}>
              {isProcessing ? 'Architect Rewriting Physics...' : 'Simulation Active'}
           </div>
           
           {/* Visual Mode Indicator */}
           {decision?.configUpdates?.visualMode && (
             <div className="text-right">
                <span className="text-[10px] text-gray-500 uppercase block">Render Mode</span>
                <span className="text-lg text-white font-light tracking-widest">{decision.configUpdates.visualMode}</span>
             </div>
           )}
        </div>
      </div>

      {/* Footer / Architect Log */}
      <div className="max-w-3xl self-center w-full mb-8">
        {decision ? (
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
            <div className="relative bg-black/80 backdrop-blur-xl border border-white/10 p-6 rounded-lg overflow-hidden">
                <div className="flex items-baseline justify-between mb-2 border-b border-white/10 pb-2">
                    <h2 className="text-sm text-purple-400 font-bold uppercase tracking-widest">
                    ERA: <span className="text-white">{decision.eraName}</span>
                    </h2>
                    {decision.event !== 'NONE' && (
                        <span className="text-xs text-red-400 animate-pulse font-bold">
                            ⚠ EVENT: {decision.event}
                        </span>
                    )}
                </div>
                
                <p className="text-lg font-light text-gray-200 italic leading-relaxed font-serif">
                "{decision.thoughtProcess}"
                </p>

                {/* Display Interaction Rules if available */}
                {decision.configUpdates?.interactionMatrix && (
                    <div className="mt-4 pt-4 border-t border-white/5">
                        <p className="text-[10px] text-gray-500 uppercase mb-2">New Physics Laws Discovered:</p>
                        <div className="flex flex-wrap gap-2">
                            {decision.configUpdates.interactionMatrix.slice(0, 3).map((rule, idx) => (
                                <span key={idx} className="text-[10px] border border-white/20 px-2 py-1 rounded text-gray-400">
                                    {rule.source} <span className="text-purple-400">{rule.action}</span> {rule.target}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
            </div>
          </div>
        ) : (
            <div className="text-center text-gray-600 animate-pulse text-sm uppercase tracking-widest">
                Connecting to Neural Architect...
            </div>
        )}
      </div>
    </div>
  );
};

export default Overlay;