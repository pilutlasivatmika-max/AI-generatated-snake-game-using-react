import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, Volume2, VolumeX, Terminal } from 'lucide-react';

// --- MUSIC DATA ---
const TRACKS = [
  { id: 1, title: 'SYNTH_PULSE_v1.0', url: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_7ce11e8693.mp3?filename=cyberpunk-2099-10701.mp3' },
  { id: 2, title: 'NULL_POINTER_EXCEPTION', url: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=cyberpunk-street-111451.mp3' },
  { id: 3, title: 'NEURAL_LINK_ESTABLISHED', url: 'https://cdn.pixabay.com/download/audio/2022/10/14/audio_9939f792cb.mp3?filename=cyberpunk-city-112344.mp3' },
];

// --- SNAKE CONSTANTS ---
const GRID_SIZE = 20;
const INITIAL_SPEED = 150;
const SPEED_INCREMENT = 2; // How much faster it gets per food

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Direction = 'UP';

export default function App() {
  // System State
  const [systemOnline, setSystemOnline] = useState(false);
  
  // Music State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Snake State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);
  
  // Input Ref to prevent rapid reverse direction suicide
  const directionRef = useRef(INITIAL_DIRECTION);

  // -- BOOT SEQUENCE --
  useEffect(() => {
    const timer = setTimeout(() => setSystemOnline(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  // -- AUDIO CONTROLS --
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback failed:", e));
      } else {
        audioRef.current.pause();
      }
      audioRef.current.muted = isMuted;
    }
  }, [isPlaying, isMuted, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const toggleMute = () => setIsMuted(!isMuted);
  const skipTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  const handleTrackEnd = () => {
    skipTrack();
  };

  // -- SNAKE LOGIC --
  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      isOccupied = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    return newFood!;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameActive(true);
    if (!isPlaying) setIsPlaying(true); // Start pumping tunes on game start
  };

  // Engine Tick
  useEffect(() => {
    if (!isGameActive || gameOver) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = { ...head };

        switch (directionRef.current) {
          case 'UP': newHead.y -= 1; break;
          case 'DOWN': newHead.y += 1; break;
          case 'LEFT': newHead.x -= 1; break;
          case 'RIGHT': newHead.x += 1; break;
        }

        // Wall Collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          return prevSnake;
        }

        // Self Collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail
        }

        return newSnake;
      });
    };

    const speed = Math.max(50, INITIAL_SPEED - (score / 10) * SPEED_INCREMENT);
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [isGameActive, gameOver, food, score, generateFood]);

  // Key Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const currentDir = directionRef.current;
      
      if (e.key === ' ' && (!isGameActive || gameOver)) {
        resetGame();
        return;
      }

      if (!isGameActive) return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (currentDir !== 'DOWN') setDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
          if (currentDir !== 'UP') setDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
          if (currentDir !== 'RIGHT') setDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
          if (currentDir !== 'LEFT') setDirection('RIGHT');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameActive, gameOver]);

  // Sync state direction to ref so loop doesn't double-back
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  if (!systemOnline) {
    return (
      <div className="min-h-screen bg-[#050505] text-[#00ffff] flex flex-col items-center justify-center p-4">
        <Terminal className="w-16 h-16 mb-4 animate-pulse text-[#ff00ff]" />
        <h1 className="text-4xl text-glitch mb-2">INITIALIZING...</h1>
        <p className="text-xl">LOADING NEURAL PROTOCOLS</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-[#00ffff] flex flex-col lg:flex-row p-4 gap-6 z-10 relative">
      
      {/* BACKGROUND AUDIO PLAYER */}
      <audio 
        ref={audioRef} 
        src={TRACKS[currentTrackIndex].url} 
        onEnded={handleTrackEnd}
        loop={false}
      />

      {/* LEFT PANEL: AUDIO & TELEMETRY */}
      <aside className="w-full lg:w-80 flex flex-col gap-6 order-2 lg:order-1">
        {/* PLAYER MODULE */}
        <div className="border border-[#00ffff] bg-black/50 p-4 inset-glow-cyan flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-[#00ffff] text-black text-xs font-bold px-2">AUDIO_SYS_v2.0</div>
          
          <h2 className="text-2xl font-bold text-[#ff00ff] text-glitch flex items-center gap-2 mt-4">
            <Volume2 className="w-6 h-6" /> NEURAL_BEATS
          </h2>
          
          <div className="bg-[#111] border border-[#ff00ff] p-3">
            <div className="text-xs text-[#00ffff] opacity-70 mb-1">NOW_PLAYING:</div>
            <div className="text-xl truncate text-white">{TRACKS[currentTrackIndex].title}</div>
            
            {/* FAKE VISUALIZER */}
            <div className="flex gap-1 h-8 items-end mt-4">
              {[...Array(16)].map((_, i) => (
                <div 
                  key={i} 
                  className="w-full bg-[#00ffff] transition-all duration-75"
                  style={{ 
                    height: isPlaying ? `${Math.random() * 100}%` : '10%',
                    opacity: isPlaying ? 0.8 : 0.3
                  }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <button 
              onClick={togglePlay}
              className="flex-1 border border-[#00ffff] hover:bg-[#00ffff] hover:text-black py-2 flex justify-center items-center transition-colors"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button 
              onClick={skipTrack}
              className="flex-1 border-t border-b border-r border-[#00ffff] hover:bg-[#00ffff] hover:text-black py-2 flex justify-center items-center transition-colors"
            >
              <SkipForward className="w-5 h-5" />
            </button>
            <button 
              onClick={toggleMute}
              className="flex-1 border-t border-b border-r border-[#00ffff] hover:bg-[#00ffff] hover:text-black py-2 flex justify-center items-center transition-colors"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
          
          {/* TRACK LIST */}
          <div className="mt-2 flex flex-col gap-1 text-sm">
            {TRACKS.map((track, idx) => (
              <div 
                key={track.id} 
                className={`truncate px-2 py-1 ${idx === currentTrackIndex ? 'bg-[#ff00ff]/20 text-[#ff00ff] border-l-2 border-[#ff00ff]' : 'text-[#00ffff]/60'}`}
              >
                [{idx}]: {track.title}
              </div>
            ))}
          </div>
        </div>

        {/* TELEMETRY READOUT */}
        <div className="border border-[#ff00ff] p-4 flex flex-col gap-2 font-mono text-sm opacity-80 glow-magenta hidden lg:flex">
          <div className="text-[#ff00ff] border-b border-[#ff00ff] pb-1 mb-2">SYS_TELEMETRY</div>
          <div>CPU_LOAD: {Math.floor(Math.random() * 20 + 70)}%</div>
          <div>MEM_ALLOC: 0x{Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase()}</div>
          <div>GRID_SYNC: OK</div>
          <div className="text-red-500 animate-pulse mt-4">WARNING: UNAUTHORIZED ENTITY DETECTED</div>
        </div>
      </aside>

      {/* MAIN PANEL: SNAKE GAME */}
      <main className="flex-1 flex flex-col items-center justify-center order-1 lg:order-2">
        <div className="w-full max-w-2xl">
          
          {/* GAME HEADER */}
          <div className="flex justify-between items-end mb-2 px-2">
            <h1 className="text-4xl md:text-5xl font-bold text-glitch text-[#ff00ff]">VIPER_PROTOCOL</h1>
            <div className="text-2xl border-b-2 border-[#00ffff]">SCORE: {score.toString().padStart(4, '0')}</div>
          </div>

          {/* GAME BOARD */}
          <div className="aspect-square w-full bg-[#111] border-4 border-[#00ffff] relative overflow-hidden glow-cyan group">
            
            {/* GRID BACKGROUND (glitchy) */}
            <div 
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage: 'linear-gradient(#00ffff 1px, transparent 1px), linear-gradient(90deg, #00ffff 1px, transparent 1px)',
                backgroundSize: `${100 / GRID_SIZE}% ${100 / GRID_SIZE}%`
              }}
            />

            {!isGameActive && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
                <button 
                  onClick={resetGame}
                  className="text-3xl border-2 border-[#ff00ff] text-[#ff00ff] px-6 py-4 hover:bg-[#ff00ff] hover:text-black transition-colors animate-pulse"
                >
                  PRESS INITIALIZE
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-20 text-center border-4 border-red-500 inset-glow-cyan">
                <h2 className="text-6xl text-red-500 text-glitch mb-2">SYSTEM FAILURE</h2>
                <p className="text-2xl mb-8">FINAL SCORE: {score}</p>
                <button 
                  onClick={resetGame}
                  className="text-xl border-2 border-[#00ffff] px-6 py-2 hover:bg-[#00ffff] hover:text-black transition-colors"
                >
                  REBOOT PROTOCOL
                </button>
              </div>
            )}

            {/* SNAKE & FOOD RENDERING */}
            <div className="relative w-full h-full p-[2px]">
               {snake.map((segment, i) => {
                 const isHead = i === 0;
                 return (
                   <div
                     key={i}
                     className="absolute bg-[#00ffff]"
                     style={{
                       left: `${(segment.x / GRID_SIZE) * 100}%`,
                       top: `${(segment.y / GRID_SIZE) * 100}%`,
                       width: `${100 / GRID_SIZE}%`,
                       height: `${100 / GRID_SIZE}%`,
                       border: isHead ? '2px solid white' : '1px solid #111',
                       boxShadow: isHead ? '0 0 10px #00ffff' : 'none',
                       zIndex: isHead ? 10 : 1
                     }}
                   />
                 );
               })}
               <div
                 className="absolute bg-[#ff00ff] animate-pulse"
                 style={{
                   left: `${(food.x / GRID_SIZE) * 100}%`,
                   top: `${(food.y / GRID_SIZE) * 100}%`,
                   width: `${100 / GRID_SIZE}%`,
                   height: `${100 / GRID_SIZE}%`,
                   boxShadow: '0 0 15px #ff00ff',
                   borderRadius: '50%'
                 }}
               />
            </div>
          </div>
          
          <div className="mt-4 text-center text-[#00ffff]/60 text-sm hidden md:block">
            USE [W][A][S][D] OR ARROW KEYS TO NAVIGATE. AVOID CORRUPTION (WALLS).
          </div>
          <div className="mt-4 flex gap-4 justify-center md:hidden">
              <div className="grid grid-cols-3 gap-2 w-48">
                 <div />
                 <button className="bg-[#00ffff]/20 border border-[#00ffff] p-4 flex justify-center hover:bg-[#00ffff] hover:text-black" onClick={() => setDirection(d => d !== 'DOWN' ? 'UP' : d)}>▲</button>
                 <div />
                 <button className="bg-[#00ffff]/20 border border-[#00ffff] p-4 flex justify-center hover:bg-[#00ffff] hover:text-black" onClick={() => setDirection(d => d !== 'RIGHT' ? 'LEFT' : d)}>◀</button>
                 <button className="bg-[#00ffff]/20 border border-[#00ffff] p-4 flex justify-center hover:bg-[#00ffff] hover:text-black" onClick={() => setDirection(d => d !== 'UP' ? 'DOWN' : d)}>▼</button>
                 <button className="bg-[#00ffff]/20 border border-[#00ffff] p-4 flex justify-center hover:bg-[#00ffff] hover:text-black" onClick={() => setDirection(d => d !== 'LEFT' ? 'RIGHT' : d)}>▶</button>
              </div>
          </div>

        </div>
      </main>
      
      {/* DECORATIVE TAPE */}
      <div className="fixed bottom-0 left-0 w-full bg-[#ff00ff] text-black text-xs font-bold overflow-hidden h-6 flex items-center z-50">
        <div className="whitespace-nowrap animate-marquee">
          ████ ERROR 404: HUMANITY NOT FOUND ██ SYSTEM_OVERDRIVE: TRUE ██ TEMPORAL_SHIFT: DETECTED ██ ENJOY_THE_MUSIC ██ VIPER_SYS_ONLINE ████ 
        </div>
      </div>
    </div>
  );
}
