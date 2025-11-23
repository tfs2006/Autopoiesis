import React, { useRef, useEffect, useCallback } from 'react';
import { EntityType, Particle, UniverseConfig, ArchitectDecision, SimulationStats, VisualMode, InteractionRule } from '../types';
import { consultArchitect } from '../services/architect';

interface UniverseCanvasProps {
  onStatsUpdate: (stats: SimulationStats) => void;
  onDecisionUpdate: (decision: ArchitectDecision) => void;
  onProcessingChange: (isProcessing: boolean) => void;
}

// Initial "Genesis" Configuration
const INITIAL_CONFIG: UniverseConfig = {
  friction: 0.95,
  connectionDistance: 120,
  chaosLevel: 0.2,
  colorPalette: ['#00ffcc', '#0099ff', '#3300ff'],
  spawnRate: 1,
  visualMode: VisualMode.NEON,
  zoom: 1,
  decayRate: 0.002, // Default decay
  interactionMatrix: [
    { source: EntityType.SEEKER, target: EntityType.WANDERER, action: 'ATTRACT', strength: 0.05 },
    { source: EntityType.WANDERER, target: EntityType.WANDERER, action: 'REPEL', strength: 0.01 },
    { source: EntityType.ORBITER, target: EntityType.SEEKER, action: 'ORBIT', strength: 0.08 }
  ]
};

const UniverseCanvas: React.FC<UniverseCanvasProps> = ({ 
  onStatsUpdate, 
  onDecisionUpdate,
  onProcessingChange 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Simulation State
  const particles = useRef<Particle[]>([]);
  const config = useRef<UniverseConfig>(INITIAL_CONFIG);
  const animationFrameId = useRef<number>(0);
  const lastEvolveTime = useRef<number>(Date.now());
  const currentEraName = useRef<string>("Genesis");
  const aiCursor = useRef<{x: number, y: number}>({ x: window.innerWidth/2, y: window.innerHeight/2 });
  const timeRef = useRef<number>(0);

  const uuid = () => Math.random().toString(36).substring(2, 9);

  // --- Spawning Logic ---
  const spawnParticle = useCallback((w: number, h: number, type?: EntityType) => {
    const types = Object.values(EntityType).filter(t => t !== EntityType.ARCHITECT_NODE);
    const selectedType = type || types[Math.floor(Math.random() * types.length)];
    const pConfig = config.current;
    
    // Spawn from center or edges based on chaos
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * (Math.min(w,h) / 2);
    
    particles.current.push({
      id: uuid(),
      x: w/2 + Math.cos(angle) * dist,
      y: h/2 + Math.sin(angle) * dist,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      radius: Math.random() * 3 + 1,
      color: pConfig.colorPalette[Math.floor(Math.random() * pConfig.colorPalette.length)],
      type: selectedType,
      life: 1.0,
      maxSpeed: 4,
      connections: []
    });
  }, []);

  // --- Evolution Logic ---
  const evolveUniverse = useCallback(async () => {
    onProcessingChange(true);
    
    const totalEnergy = particles.current.reduce((acc, p) => acc + (Math.abs(p.vx) + Math.abs(p.vy)), 0);
    // Estimate structures by counting connections
    const totalConnections = particles.current.reduce((acc, p) => acc + p.connections.length, 0);
    
    const stats: SimulationStats = {
      particleCount: particles.current.length,
      structureCount: Math.floor(totalConnections / 3), // Rough estimation of triangles
      energy: totalEnergy,
      elapsedTime: Math.floor(performance.now() / 1000)
    };

    const decision = await consultArchitect(stats, currentEraName.current);
    
    currentEraName.current = decision.eraName;
    
    // Merge updates
    config.current = {
      ...config.current,
      ...decision.configUpdates
    };

    // Handle AI Cursor Intent
    if (decision.aiCursorTarget) {
      // normalize coordinates to 0-1 then map to screen in render
      aiCursor.current = { 
        x: decision.aiCursorTarget.x * window.innerWidth, 
        y: decision.aiCursorTarget.y * window.innerHeight 
      };
    }

    // Immediate Events
    const w = canvasRef.current?.width || 800;
    const h = canvasRef.current?.height || 600;

    switch (decision.event) {
      case 'BIG_BANG':
        particles.current = [];
        // Spawn highly concentrated cluster at center
        for(let i=0; i<150; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * 10; // Singularity
            const speed = Math.random() * 20 + 5; // Explosion
            particles.current.push({
                id: uuid(),
                x: w/2 + Math.cos(angle) * dist,
                y: h/2 + Math.sin(angle) * dist,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: Math.random() * 3 + 1,
                color: config.current.colorPalette[Math.floor(Math.random() * config.current.colorPalette.length)],
                type: Object.values(EntityType)[Math.floor(Math.random() * 4)] as EntityType,
                life: 1.0,
                maxSpeed: 10,
                connections: []
            });
        }
        config.current.decayRate = 0.002; // Reset entropy
        config.current.friction = 0.98; // Low friction for expansion
        break;
      case 'CRYSTALLIZE':
        particles.current.forEach(p => {
          p.vx *= 0.01;
          p.vy *= 0.01;
        });
        config.current.friction = 0.8;
        break;
      case 'HEAT_DEATH':
        particles.current.forEach(p => { p.vx *= 0.5; p.vy *= 0.5; });
        config.current.spawnRate = 0;
        config.current.decayRate = 0.05; // Accelerate death
        break;
      case 'SCRAMBLE_PHYSICS':
        particles.current.forEach(p => {
            p.type = Object.values(EntityType)[Math.floor(Math.random() * 4)] as EntityType;
        });
        break;
    }

    onDecisionUpdate(decision);
    onProcessingChange(false);
  }, [onDecisionUpdate, onProcessingChange]);


  // --- Render Loop ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);
    handleResize();

    // Initial Population
    for(let i=0; i<60; i++) spawnParticle(canvas.width, canvas.height);

    const render = () => {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const c = config.current;
      timeRef.current += 0.01;

      // Stats Update (Throttled ~1 sec)
      if (Math.floor(timeRef.current * 100) % 100 === 0) {
        const stats = {
            particleCount: particles.current.length,
            structureCount: Math.floor(particles.current.reduce((acc, p) => acc + p.connections.length, 0) / 3),
            energy: particles.current.reduce((acc, p) => acc + Math.abs(p.vx) + Math.abs(p.vy), 0),
            elapsedTime: Math.floor(timeRef.current)
        };
        onStatsUpdate(stats);
      }

      // Auto-Evolve Check
      const now = Date.now();
      if (now - lastEvolveTime.current > 15000) {
        lastEvolveTime.current = now;
        evolveUniverse();
      }

      // --- 1. Background & Effects ---
      if (c.visualMode === VisualMode.NEON) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(5, 5, 10, 0.2)'; // Heavy trails
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'lighter'; // Additive blending
      } else if (c.visualMode === VisualMode.ORGANIC) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(20, 30, 20, 0.1)';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
      }

      // --- 2. Population Control ---
      if (particles.current.length < 50 || (Math.random() < 0.05 * c.spawnRate && particles.current.length < 300)) {
         spawnParticle(w, h);
      }
      
      // Cleanup dead
      for (let i = particles.current.length - 1; i >= 0; i--) {
        if (particles.current[i].life <= 0) particles.current.splice(i, 1);
      }


      // --- 3. Physics & Calculation Step ---
      // Reset connections map for this frame
      const connectionMap = new Map<string, Particle[]>();

      for (let i = 0; i < particles.current.length; i++) {
        const p1 = particles.current[i];
        p1.connections = []; // Reset visual connections

        // Life Decay
        // Base decay + penalty for high movement energy
        const energyBurn = (Math.abs(p1.vx) + Math.abs(p1.vy)) * 0.0005;
        p1.life -= (c.decayRate + energyBurn);

        // Apply Friction & Gravity
        p1.vx *= c.friction;
        p1.vy *= c.friction;
        p1.x += p1.vx;
        p1.y += p1.vy;

        // Apply AI Cursor Influence
        const dxCursor = aiCursor.current.x - p1.x;
        const dyCursor = aiCursor.current.y - p1.y;
        const distCursor = Math.sqrt(dxCursor*dxCursor + dyCursor*dyCursor);
        if (distCursor < 300) {
            // Gentle steering towards AI focus
            p1.vx += dxCursor * 0.0002;
            p1.vy += dyCursor * 0.0002;
            // Being near the architect restores a bit of life
            p1.life = Math.min(1.0, p1.life + 0.005);
        }

        // Screen Wrap
        if (p1.x < 0) p1.x = w;
        if (p1.x > w) p1.x = 0;
        if (p1.y < 0) p1.y = h;
        if (p1.y > h) p1.y = 0;

        // --- Interaction Matrix (The Core "Code") ---
        for (let j = 0; j < particles.current.length; j++) {
            if (i === j) continue;
            const p2 = particles.current[j];
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const distSq = dx*dx + dy*dy;
            const dist = Math.sqrt(distSq);

            // Matrix Logic
            if (c.interactionMatrix && dist < 300) {
                const rule = c.interactionMatrix.find(r => r.source === p1.type && r.target === p2.type);
                if (rule) {
                    const force = rule.strength * (1 - dist/300);
                    if (rule.action === 'ATTRACT') {
                        p1.vx += dx * 0.001 * force;
                        p1.vy += dy * 0.001 * force;
                    } else if (rule.action === 'REPEL') {
                        p1.vx -= dx * 0.005 * force;
                        p1.vy -= dy * 0.005 * force;
                    } else if (rule.action === 'ORBIT') {
                        p1.vx += -dy * 0.01 * force;
                        p1.vy += dx * 0.01 * force;
                    }
                }
            }

            // Connectivity Logic (Geometry Building)
            if (dist < c.connectionDistance) {
                p1.connections.push(p2.id);
                
                // Register connection in map for triangle detection
                if (!connectionMap.has(p1.id)) connectionMap.set(p1.id, []);
                connectionMap.get(p1.id)?.push(p2);

                // Draw Line
                // Check if life is low, fade connection
                const minLife = Math.min(p1.life, p2.life);
                if (minLife > 0.1) {
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    const alpha = (1 - (dist / c.connectionDistance)) * minLife;
                    ctx.strokeStyle = c.visualMode === VisualMode.NEON 
                        ? `rgba(255,255,255,${alpha * 0.5})` 
                        : `rgba(100,100,100,${alpha * 0.2})`;
                    ctx.lineWidth = c.visualMode === VisualMode.WIREFRAME ? 0.5 : 1;
                    ctx.stroke();
                }
            }
        }
      }

      // --- 4. Geometric Structure "Crystallization" (Triangle Filling) ---
      // If A connects to B, and B connects to C, and C connects to A -> Fill Triangle
      // Optimization: Only check a subset or use the adjacency list
      if (c.visualMode !== VisualMode.GLYPH) {
          ctx.lineWidth = 0;
          particles.current.forEach(p1 => {
              if (p1.life < 0.2) return; // Dying particles don't form strong structures
              const neighbors = connectionMap.get(p1.id);
              if (!neighbors) return;
              
              neighbors.forEach(p2 => {
                  const p2Neighbors = connectionMap.get(p2.id);
                  if (!p2Neighbors) return;
                  
                  p2Neighbors.forEach(p3 => {
                      if (p3 === p1) return;
                      // Check if p3 connects back to p1
                      if (connectionMap.get(p3.id)?.some(n => n.id === p1.id)) {
                          // Triangle Found
                          ctx.beginPath();
                          ctx.moveTo(p1.x, p1.y);
                          ctx.lineTo(p2.x, p2.y);
                          ctx.lineTo(p3.x, p3.y);
                          ctx.closePath();
                          
                          // Average life for opacity
                          const avgLife = (p1.life + p2.life + p3.life) / 3;

                          if (c.visualMode === VisualMode.ORGANIC) {
                              ctx.fillStyle = `${p1.color}${Math.floor(avgLife * 30).toString(16).padStart(2, '0')}`; 
                          } else if (c.visualMode === VisualMode.NEON) {
                              ctx.fillStyle = `${p1.color}${Math.floor(avgLife * 20).toString(16).padStart(2, '0')}`;
                          } else if (c.visualMode === VisualMode.WIREFRAME) {
                             ctx.fillStyle = `rgba(0,0,0,${avgLife * 0.5})`;
                          }
                          ctx.fill();
                      }
                  });
              });
          });
      }


      // --- 5. Draw Particles ---
      particles.current.forEach(p => {
        if (p.life <= 0) return;
        ctx.globalAlpha = Math.max(0, p.life); // Fading effect
        
        ctx.beginPath();
        if (c.visualMode === VisualMode.GLYPH) {
            ctx.fillStyle = p.color;
            ctx.font = '10px monospace';
            ctx.fillText(p.type[0], p.x, p.y);
        } else {
            ctx.arc(p.x, p.y, c.visualMode === VisualMode.WIREFRAME ? 1 : p.radius, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            
            // Glow for neon
            if (c.visualMode === VisualMode.NEON) {
                ctx.shadowBlur = 10 * p.life;
                ctx.shadowColor = p.color;
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        }
        ctx.globalAlpha = 1.0; // Reset
      });

      // Draw AI Cursor
      if (c.visualMode !== VisualMode.ORGANIC) {
        ctx.beginPath();
        ctx.arc(aiCursor.current.x, aiCursor.current.y, 20 + Math.sin(timeRef.current * 5) * 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.stroke();
      }

      animationFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId.current);
    };
  }, [spawnParticle, evolveUniverse, onStatsUpdate]);

  return <canvas ref={canvasRef} className="absolute inset-0 z-0 bg-black" />;
};

export default UniverseCanvas;