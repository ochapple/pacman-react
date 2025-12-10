import React, { useState, useEffect, useRef } from 'react';

const PacmanGame = () => {
  // Canvas reference
  const canvasRef = useRef(null);

  // Audio references
  const audioRefs = useRef({
    wakaSounds: [],
    deathSound: null,
    powerUpSound: null,
    eatGhostSound: null,
    gameStartSound: null,
    fruitSound: null,
    levelCompleteSound: null
  });

  // Grid dimensions
  const GRID_WIDTH = 28;
  const GRID_HEIGHT = 31;
  const CELL_SIZE = 16;

  // Game constants
  const GHOST_VULNERABLE_DURATION = 8000; // 8 seconds
  const GHOST_VULNERABLE_INTERVAL = 30000; // 30 seconds
  const FRUIT_INTERVAL = 15000; // 15 seconds (more frequent like arcade)
  const TOTAL_LIVES = 5;
  const GHOST_PEN_RELEASE_TIME = 5000; // 5 seconds

  // Game state
  const [pacman, setPacman] = useState({
    x: 14,
    y: 23,
    direction: 'right',
    nextDirection: 'right',
    mouthOpen: true,
    moving: false
  });

  const [ghosts, setGhosts] = useState([
    { id: 1, x: 13, y: 14, color: '#FF0000', direction: 'up', inPen: true, releaseTimer: 5000, vulnerable: false, eaten: false }, // Red (Blinky)
    { id: 2, x: 14, y: 14, color: '#00FFFF', direction: 'up', inPen: true, releaseTimer: 8000, vulnerable: false, eaten: false }, // Cyan (Inky)
    { id: 3, x: 13, y: 15, color: '#FFA500', direction: 'up', inPen: true, releaseTimer: 11000, vulnerable: false, eaten: false }, // Orange (Clyde)
    { id: 4, x: 14, y: 15, color: '#FFB8FF', direction: 'up', inPen: true, releaseTimer: 14000, vulnerable: false, eaten: false }  // Pink (Pinky)
  ]);

  const [dots, setDots] = useState([]);
  const [powerPellets, setPowerPellets] = useState([]);
  const [fruits, setFruits] = useState([]);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameActive, setGameActive] = useState(true);
  const [gameStatus, setGameStatus] = useState('');
  const [gameStarted, setGameStarted] = useState(false);
  const [maze, setMaze] = useState([]);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(TOTAL_LIVES);
  const [collectedFruits, setCollectedFruits] = useState([]);
  const [ghostsVulnerable, setGhostsVulnerable] = useState(false);
  const [ghostFlashState, setGhostFlashState] = useState(false);
  const [ghostsEaten, setGhostsEaten] = useState(0);
  const [lastWakaTime, setLastWakaTime] = useState(0);
  const [wakaIndex, setWakaIndex] = useState(0);
  const [floatingScores, setFloatingScores] = useState([]);

  // Refs to access latest state without triggering re-renders
  const dotsRef = useRef(dots);
  const powerPelletsRef = useRef(powerPellets);
  const fruitsRef = useRef(fruits);
  const mazeRef = useRef(maze);

  // Update refs when state changes
  useEffect(() => {
    dotsRef.current = dots;
  }, [dots]);

  useEffect(() => {
    powerPelletsRef.current = powerPellets;
  }, [powerPellets]);

  useEffect(() => {
    fruitsRef.current = fruits;
  }, [fruits]);

  useEffect(() => {
    mazeRef.current = maze;
  }, [maze]);

  // Fruit types by level (with emoji icons)
  const fruitTypes = [
    { type: 'cherry', points: 100, color: '#FF0000', emoji: '🍒' },
    { type: 'strawberry', points: 300, color: '#FF0000', emoji: '🍓' },
    { type: 'orange', points: 500, color: '#FFA500', emoji: '🍊' },
    { type: 'apple', points: 700, color: '#FF0000', emoji: '🍎' },
    { type: 'melon', points: 1000, color: '#00FF00', emoji: '🍉' },
    { type: 'galaxian', points: 2000, color: '#0000FF', emoji: '👾' },
    { type: 'bell', points: 3000, color: '#FFFF00', emoji: '🔔' },
    { type: 'key', points: 5000, color: '#00FFFF', emoji: '🔑' }
  ];

  // Load sound effects
  useEffect(() => {
    // Create Audio objects for all sounds
    audioRefs.current.wakaSounds = [
      new Audio('/pacman-waka1.mp3'),
      new Audio('/pacman-waka2.mp3')
    ];

    audioRefs.current.deathSound = new Audio('/pacman-death.mp3');
    audioRefs.current.powerUpSound = new Audio('/pacman-power-pellet.mp3');
    audioRefs.current.eatGhostSound = new Audio('/pacman-eat-ghost.mp3');
    audioRefs.current.gameStartSound = new Audio('/pacman-beginning.mp3');
    audioRefs.current.fruitSound = new Audio('/pacman-eat-fruit.mp3');
    audioRefs.current.levelCompleteSound = new Audio('/pacman-level-complete.mp3');

    // Set all audio objects to low volume
    const setVolume = (audio, volume) => {
      if (audio) audio.volume = volume;
    };

    audioRefs.current.wakaSounds.forEach(sound => setVolume(sound, 0.3));
    setVolume(audioRefs.current.deathSound, 0.5);
    setVolume(audioRefs.current.powerUpSound, 0.5);
    setVolume(audioRefs.current.eatGhostSound, 0.5);
    setVolume(audioRefs.current.gameStartSound, 0.5);
    setVolume(audioRefs.current.fruitSound, 0.5);
    setVolume(audioRefs.current.levelCompleteSound, 0.5);

    // Preload sounds
    const preloadSound = (audio) => {
      if (audio) {
        audio.load();
        // Make sure sound can be played
        audio.play().then(() => {
          audio.pause();
          audio.currentTime = 0;
        }).catch(error => {
          console.log("Audio preload failed (this is normal if user hasn't interacted with page yet):", error);
        });
      }
    };

    audioRefs.current.wakaSounds.forEach(preloadSound);
    preloadSound(audioRefs.current.deathSound);
    preloadSound(audioRefs.current.powerUpSound);
    preloadSound(audioRefs.current.eatGhostSound);
    preloadSound(audioRefs.current.gameStartSound);
    preloadSound(audioRefs.current.fruitSound);
    preloadSound(audioRefs.current.levelCompleteSound);

  }, []);

  // Play waka sound
  const playWakaSound = () => {
    const now = Date.now();
    // Only play if previous sound has completed or enough time has passed
    if (now - lastWakaTime > 100) {
      if (audioRefs.current.wakaSounds[wakaIndex]) {
        // Check if the audio is playing
        if (audioRefs.current.wakaSounds[wakaIndex].paused) {
          audioRefs.current.wakaSounds[wakaIndex].currentTime = 0;
          audioRefs.current.wakaSounds[wakaIndex].play().catch(e => console.log("Could not play sound:", e));
          setLastWakaTime(now);
          setWakaIndex((wakaIndex + 1) % 2);  // Alternate between the two waka sounds
        }
      }
    }
  };

  // Play other game sounds
  const playSound = (soundType) => {
    const sound = audioRefs.current[soundType];
    if (sound && sound.paused) {
      sound.currentTime = 0;
      sound.play().catch(e => console.log("Could not play sound:", e));
    }
  };

  // Original Pac-Man arcade maze layouts
  // Legend: 1=wall, 0=dot, P=power pellet, -=ghost pen gate, (space)=empty (no dot)
  const arcadeMazes = {
    // Levels 1-2: Classic maze
    1: `
    1111111111111111111111111111
    1000000000000110000000000001
    1011110111110110111110111101
    1P11110111110110111110111P01
    1011110111110110111110111101
    1000000000000000000000000001
    1011110110111111110110111101
    1011110110111111110110111101
    1000000110000110000110000001
    1111110111110110111110111111
    1111110111110110111110111111
    1111110110000000000110111111
    1111110110111--1110110111111
    1111110110          110111111
    0000000000100000010000000000
    1111110110          110111111
    1111110110111111110110111111
    1111110110000000000110111111
    1111110110111111110110111111
    1111110110111111110110111111
    1000000000000110000000000001
    1011110111110110111110111101
    1011110111110110111110111101
    1P00110000000000000000110P01
    1110110110111111110110110111
    1110110110111111110110110111
    1000000110000110000110000001
    1011111111110110111111111101
    1011111111110110111111111101
    1000000000000000000000000001
    1111111111111111111111111111
  `,
    // Levels 3-5: Pin maze (more challenging)
    3: `
    1111111111111111111111111111
    1000000000000110000000000001
    1011110111110110111110111101
    1P00000000000000000000000P01
    1011110110111111110110111101
    1000000110000110000110000001
    1111110111110110111110111111
    1111110111110110111110111111
    1111110110000000000110111111
    1111110110111111110110111111
    1111110110111--1110110111111
    1111110110          110111111
    1111110000          000111111
    0000000110          110000000
    1111110000          000111111
    1111110110          110111111
    1111110110111111110110111111
    1111110110000000000110111111
    1111110110111111110110111111
    1111110110111111110110111111
    1000000000000110000000000001
    1011110111110110111110111101
    1P00110000000  000000110P01
    1110110110111111110110110111
    1000000110111111110110000001
    1011111111110110111111111101
    1000000000000000000000000001
    1011110110111111110110111101
    1011110110111111110110111101
    1000000000000000000000000001
    1111111111111111111111111111
  `,
    // Levels 6-9: Open maze (faster gameplay)
    6: `
    1111111111111111111111111111
    1000000000000110000000000001
    1011110111110110111110111101
    1P11110111110110111110111P01
    1000000000000000000000000001
    1011110110111111110110111101
    1000000110000110000110000001
    1111110111110110111110111111
    1111110111110110111110111111
    1111110000000000000000111111
    1111110110111111110110111111
    1111110110111--1110110111111
    1111110110          110111111
    0000000000          000000000
    1111110110          110111111
    1111110110          110111111
    1111110110111111110110111111
    1111110000000000000000111111
    1111110110111111110110111111
    1111110110111111110110111111
    1000000000000110000000000001
    1011110111110110111110111101
    1P00000000000000000000000P01
    1110110110111111110110110111
    1000000110000110000110000001
    1011111111110110111111111101
    1011111111110110111111111101
    1000000000000000000000000001
    1011110111110110111110111101
    1011110111110110111110111101
    1111111111111111111111111111
  `,
    // Levels 10+: Expert maze (maximum difficulty)
    10: `
    1111111111111111111111111111
    1000000000000000000000000001
    1011110110111111110110111101
    1P11110110111111110110111P01
    1011110110000110000110111101
    1000000111110110111110000001
    1011110000000000000000111101
    1011110110111111110110111101
    1000000110000110000110000001
    1111110111110110111110111111
    1111110111110110111110111111
    1111110110000000000110111111
    1111110110111--1110110111111
    1111110110          110111111
    0000000000          000000000
    1111110110          110111111
    1111110110111111110110111111
    1111110000000110000000111111
    1111110110111111110110111111
    1111110110111111110110111111
    1000000000000000000000000001
    1011110111110110111110111101
    1P11110000000000000000111P01
    1011110110111111110110111101
    1000000110000110000110000001
    1111110111110110111110111111
    1000000000000000000000000001
    1011110110111111110110111101
    1011110110111111110110111101
    1000000000000110000000000001
    1111111111111111111111111111
  `
  };

  // Get the appropriate maze for the current level
  const getMazeForLevel = (level) => {
    if (level <= 2) return arcadeMazes[1];
    if (level <= 5) return arcadeMazes[3];
    if (level <= 9) return arcadeMazes[6];
    return arcadeMazes[10];
  };

  const classicMazeLayout = getMazeForLevel(level);

  // Generate maze from layout
  useEffect(() => {
    const generateMazeFromLayout = () => {
      const rows = classicMazeLayout.trim().split('\n');
      const mazeArray = rows.map(row => row.trim().split(''));

      const mazeGrid = [];
      const newDots = [];
      const newPowerPellets = [];

      for (let y = 0; y < mazeArray.length; y++) {
        const row = [];
        for (let x = 0; x < mazeArray[y].length; x++) {
          const cell = mazeArray[y][x];

          if (cell === '1') {
            // Wall
            row.push(1);
          } else if (cell === '0') {
            // Empty space with dot
            row.push(0);
            newDots.push({ x, y });
          } else if (cell === 'P') {
            // Power pellet
            row.push(0);
            newPowerPellets.push({ x, y });
          } else if (cell === '-') {
            // Ghost pen horizontal gate
            row.push(2); // Special value for ghost pen gate
          } else {
            // Empty space (no dot)
            row.push(0);
          }
        }
        mazeGrid.push(row);
      }

      return { mazeGrid, newDots, newPowerPellets };
    };

    const { mazeGrid, newDots, newPowerPellets } = generateMazeFromLayout();
    setMaze(mazeGrid);
    setDots(newDots);
    setPowerPellets(newPowerPellets);
  }, [level]);

  // Initialize game with start sound
  useEffect(() => {
    if (gameStarted && gameActive) {
      playSound('gameStartSound');
    }
  }, [gameStarted]);

  // Add mouth animation
  useEffect(() => {
    if (!gameStarted) return;

    // Animate Pacman's mouth
    const mouthInterval = setInterval(() => {
      setPacman(prev => ({
        ...prev,
        mouthOpen: !prev.mouthOpen
      }));
    }, 200);

    return () => clearInterval(mouthInterval);
  }, [gameStarted]);

  // Ghost vulnerability timer
  useEffect(() => {
    if (!gameStarted || !gameActive) return;

    // Make ghosts vulnerable periodically
    const vulnerableInterval = setInterval(() => {
      if (!ghostsVulnerable) {
        setGhostsVulnerable(true);
        setGhostFlashState(false);
        setGhostsEaten(0);
        playSound('powerUpSound');

        // Reset ghosts to normal after vulnerability period
        setTimeout(() => {
          // Flash during the last 3 seconds
          const flashInterval = setInterval(() => {
            setGhostFlashState(prev => !prev);
          }, 250);

          // End vulnerability after time is up
          setTimeout(() => {
            setGhostsVulnerable(false);
            setGhostFlashState(false);
            clearInterval(flashInterval);

            // Reset eaten ghosts
            setGhosts(prev => prev.map(ghost => ({
              ...ghost,
              vulnerable: false,
              eaten: false
            })));
          }, 3000);
        }, GHOST_VULNERABLE_DURATION - 3000);
      }
    }, GHOST_VULNERABLE_INTERVAL);

    return () => clearInterval(vulnerableInterval);
  }, [gameStarted, gameActive, ghostsVulnerable]);

  // Update ghosts' vulnerability state
  useEffect(() => {
    if (ghostsVulnerable) {
      setGhosts(prev => prev.map(ghost => ({
        ...ghost,
        vulnerable: !ghost.eaten
      })));
    } else {
      setGhosts(prev => prev.map(ghost => ({
        ...ghost,
        vulnerable: false
      })));
    }
  }, [ghostsVulnerable]);

  // Add fruit to maze periodically
  useEffect(() => {
    if (!gameStarted || !gameActive) return;

    const fruitInterval = setInterval(() => {
      // Use refs to access latest state without causing effect to re-run
      const currentFruits = fruitsRef.current;
      const currentDots = dotsRef.current;
      const currentPowerPellets = powerPelletsRef.current;
      const currentMaze = mazeRef.current;

      // Only add fruit if there are fewer than 2 on the board
      if (currentFruits.length < 2) {
        // Find spots where there are dots (amongst the food)
        const availableSpots = [];
        for (let y = 0; y < GRID_HEIGHT; y++) {
          for (let x = 0; x < GRID_WIDTH; x++) {
            if (currentMaze[y] && currentMaze[y][x] === 0 &&
                currentDots.some(dot => dot.x === x && dot.y === y) &&
                !currentFruits.some(fruit => fruit.x === x && fruit.y === y)) {
              availableSpots.push({ x, y });
            }
          }
        }

        // If no dots available, use any empty space
        if (availableSpots.length === 0) {
          for (let y = 0; y < GRID_HEIGHT; y++) {
            for (let x = 0; x < GRID_WIDTH; x++) {
              if (currentMaze[y] && currentMaze[y][x] === 0 &&
                  !currentPowerPellets.some(pellet => pellet.x === x && pellet.y === y) &&
                  !currentFruits.some(fruit => fruit.x === x && fruit.y === y)) {
                availableSpots.push({ x, y });
              }
            }
          }
        }

        if (availableSpots.length > 0) {
          const randomSpot = availableSpots[Math.floor(Math.random() * availableSpots.length)];
          const fruitIndex = Math.min(level - 1, fruitTypes.length - 1);
          const newFruit = {
            ...randomSpot,
            ...fruitTypes[fruitIndex],
            createdAt: Date.now()
          };

          setFruits(prev => [...prev, newFruit]);

          // Remove fruit after 10 seconds if not eaten
          const fruitId = newFruit.createdAt;
          setTimeout(() => {
            setFruits(prev => prev.filter(f => f.createdAt !== fruitId));
          }, 10000);
        }
      }
    }, FRUIT_INTERVAL);

    return () => clearInterval(fruitInterval);
  }, [gameStarted, gameActive, level]);

  // Release ghosts from pen one by one
  useEffect(() => {
    if (!gameStarted || !gameActive) return;

    const releaseInterval = setInterval(() => {
      setGhosts(prev => {
        const newGhosts = [...prev];
        for (let i = 0; i < newGhosts.length; i++) {
          if (newGhosts[i].inPen) {
            newGhosts[i].releaseTimer -= 100;
            if (newGhosts[i].releaseTimer <= 0) {
              newGhosts[i].inPen = false;
              newGhosts[i].x = 14;
              newGhosts[i].y = 11;  // Position just outside of pen
              break; // Only release one ghost at a time
            }
          }
        }
        return newGhosts;
      });
    }, 100);

    return () => clearInterval(releaseInterval);
  }, [gameStarted, gameActive]);

  // Safe check for wall collisions
  const isMazeWall = (x, y) => {
    // Check if coordinates are within bounds
    if (x < 0 || x >= GRID_WIDTH || y < 0 || y >= GRID_HEIGHT) {
      // Handle wrap-around for tunnels
      if ((y === 14 || y === 15) && (x < 0 || x >= GRID_WIDTH)) {
        return false;
      }
      return true;
    }

    // Make sure maze and maze[y] are defined
    return maze.length > 0 && maze[y] && maze[y][x] === 1;
  };

  // Check if position is a ghost pen gate (ghosts can pass, pacman cannot)
  const isGhostPenGate = (x, y) => {
    if (x < 0 || x >= GRID_WIDTH || y < 0 || y >= GRID_HEIGHT) {
      return false;
    }
    return maze.length > 0 && maze[y] && maze[y][x] === 2;
  };

  // Get the next position based on current position and direction
  const getNextPosition = (x, y, direction) => {
    let newX = x;
    let newY = y;

    switch (direction) {
      case 'up':
        newY = y - 1;
        break;
      case 'down':
        newY = y + 1;
        break;
      case 'left':
        newX = x - 1;
        break;
      case 'right':
        newX = x + 1;
        break;
      default:
        break;
    }

    // Handle wrap-around for tunnels
    if (newX < 0 && (newY === 14 || newY === 15)) {
      newX = GRID_WIDTH - 1;
    } else if (newX >= GRID_WIDTH && (newY === 14 || newY === 15)) {
      newX = 0;
    }

    return { x: newX, y: newY };
  };

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!gameActive) return;

      if (!gameStarted) {
        setGameStarted(true);
      }

      let newDirection;

      switch (e.key) {
        case 'ArrowUp':
          newDirection = 'up';
          break;
        case 'ArrowDown':
          newDirection = 'down';
          break;
        case 'ArrowLeft':
          newDirection = 'left';
          break;
        case 'ArrowRight':
          newDirection = 'right';
          break;
        default:
          return;
      }

      setPacman(prev => {
        return { ...prev, nextDirection: newDirection };
      });

      e.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gameActive, gameStarted]);

  // Authentic arcade speed settings based on level
  const getArcadeSpeed = (level) => {
    // Pac-Man speed (ms per move)
    let pacmanSpeed;
    if (level === 1) pacmanSpeed = 160;
    else if (level <= 4) pacmanSpeed = 150;
    else if (level <= 20) pacmanSpeed = 140;
    else pacmanSpeed = 130;

    // Ghost speed (ms per move) - normal mode
    let ghostSpeed;
    if (level === 1) ghostSpeed = 180;
    else if (level <= 4) pacmanSpeed = 170;
    else if (level <= 20) ghostSpeed = 160;
    else ghostSpeed = 150;

    // Ghost speed when frightened (slower than normal)
    const frightenedSpeed = ghostSpeed * 1.5;

    // Power pellet duration decreases with level
    let powerDuration;
    if (level === 1) powerDuration = 6000;
    else if (level <= 3) powerDuration = 5000;
    else if (level <= 5) powerDuration = 4000;
    else if (level <= 7) powerDuration = 3000;
    else if (level <= 10) powerDuration = 2000;
    else if (level <= 13) powerDuration = 1000;
    else powerDuration = 0; // No power pellet effect!

    return { pacmanSpeed, ghostSpeed, frightenedSpeed, powerDuration };
  };

  // Pacman continuous movement
  useEffect(() => {
    if (!gameStarted || !gameActive) return;

    // Get authentic arcade speeds for current level
    const { pacmanSpeed } = getArcadeSpeed(level);
    const movementSpeed = pacmanSpeed;

    const pacmanMovementInterval = setInterval(() => {
      setPacman(prev => {
        // Try to change direction if we have a pending direction change
        let currentDirection = prev.direction;
        let isMoving = prev.moving;

        // First check if we can change to the next direction
        if (prev.nextDirection !== prev.direction) {
          const nextPos = getNextPosition(prev.x, prev.y, prev.nextDirection);
          if (!isMazeWall(nextPos.x, nextPos.y) && !isGhostPenGate(nextPos.x, nextPos.y)) {
            currentDirection = prev.nextDirection;
            isMoving = true;
          }
        }

        // Then move in the current direction
        const nextPos = getNextPosition(prev.x, prev.y, currentDirection);
        if (isMazeWall(nextPos.x, nextPos.y) || isGhostPenGate(nextPos.x, nextPos.y)) {
          return { ...prev, direction: currentDirection, moving: false };
        }

        // Move Pacman
        return {
          ...prev,
          x: nextPos.x,
          y: nextPos.y,
          direction: currentDirection,
          moving: true
        };
      });
    }, movementSpeed);

    return () => clearInterval(pacmanMovementInterval);
  }, [gameStarted, gameActive, level]);

  // Ghost movement
  useEffect(() => {
    if (!gameStarted || !gameActive) return;

    // Get authentic arcade speeds for current level
    const { ghostSpeed, frightenedSpeed } = getArcadeSpeed(level);
    const vulnerableGhostSpeed = frightenedSpeed; // Frightened ghosts are slower

    const ghostInterval = setInterval(() => {
      setGhosts(prevGhosts => {
        return prevGhosts.map(ghost => {
          if (ghost.inPen) return ghost; // Ghosts in pen don't move yet
          if (ghost.eaten) return ghost; // Eaten ghosts return to pen

          const speed = ghost.vulnerable ? vulnerableGhostSpeed : ghostSpeed;
          const now = Date.now();

          // Check if it's time for this ghost to move
          if (!ghost.lastMoveTime || now - ghost.lastMoveTime >= speed) {
            const directions = ['up', 'down', 'left', 'right'];
            let possibleDirections = [];

            // Don't allow ghosts to reverse direction unless necessary
            const oppositeDirections = {
              'up': 'down',
              'down': 'up',
              'left': 'right',
              'right': 'left'
            };

            // Ghost AI behavior depends on vulnerability
            if (ghost.vulnerable) {
              // When vulnerable, ghosts move randomly, avoiding walls
              for (const dir of directions) {
                if (dir === oppositeDirections[ghost.direction]) continue;

                const nextPos = getNextPosition(ghost.x, ghost.y, dir);
                if (!isMazeWall(nextPos.x, nextPos.y)) {
                  possibleDirections.push(dir);
                }
              }

              // If no valid directions, allow reverse direction
              if (possibleDirections.length === 0) {
                for (const dir of directions) {
                  const nextPos = getNextPosition(ghost.x, ghost.y, dir);
                  if (!isMazeWall(nextPos.x, nextPos.y)) {
                    possibleDirections.push(dir);
                  }
                }
              }
            } else {
              // Normal ghost AI: try to move toward Pacman with some randomness
              const dx = pacman.x - ghost.x;
              const dy = pacman.y - ghost.y;

              // Determine target based on ghost type
              let targetX = pacman.x;
              let targetY = pacman.y;

              // Ghost personalities (similar to original game)
              if (ghost.id === 1) {
                // Blinky (Red): Chase directly
                // Target is pacman's position
              } else if (ghost.id === 2) {
                // Inky (Cyan): Ambush
                // Target is 2 grid spaces ahead of Pacman
                const aheadX = pacman.x + (pacman.direction === 'right' ? 2 : pacman.direction === 'left' ? -2 : 0);
                const aheadY = pacman.y + (pacman.direction === 'down' ? 2 : pacman.direction === 'up' ? -2 : 0);
                targetX = aheadX;
                targetY = aheadY;
              } else if (ghost.id === 3) {
                // Clyde (Orange): Shy
                // If close to Pacman, move away; if far, chase
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < 8) {
                  // Move away from Pacman
                  targetX = pacman.x > GRID_WIDTH / 2 ? 0 : GRID_WIDTH - 1;
                  targetY = pacman.y > GRID_HEIGHT / 2 ? 0 : GRID_HEIGHT - 1;
                }
              } else if (ghost.id === 4) {
                // Pinky (Pink): Ambush from front
                // Target is 4 grid spaces ahead of Pacman
                const aheadX = pacman.x + (pacman.direction === 'right' ? 4 : pacman.direction === 'left' ? -4 : 0);
                const aheadY = pacman.y + (pacman.direction === 'down' ? 4 : pacman.direction === 'up' ? -4 : 0);
                targetX = aheadX;
                targetY = aheadY;
              }

              // Calculate direction to target
              const dxTarget = targetX - ghost.x;
              const dyTarget = targetY - ghost.y;

              // Create a priority list based on the target direction
              let priorityDirections = [];

              if (Math.abs(dxTarget) > Math.abs(dyTarget)) {
                // Horizontal distance is greater
                if (dxTarget > 0) {
                  priorityDirections = ['right', 'down', 'up', 'left'];
                } else {
                  priorityDirections = ['left', 'down', 'up', 'right'];
                }
              } else {
                // Vertical distance is greater
                if (dyTarget > 0) {
                  priorityDirections = ['down', 'right', 'left', 'up'];
                } else {
                  priorityDirections = ['up', 'right', 'left', 'down'];
                }
              }

              // Add some randomness
              if (Math.random() < 0.2) {
                // 20% chance to shuffle the priority
                priorityDirections.sort(() => Math.random() - 0.5);
              }

              // Check each direction in priority order
              for (const dir of priorityDirections) {
                if (dir === oppositeDirections[ghost.direction]) continue;

                const nextPos = getNextPosition(ghost.x, ghost.y, dir);
                // Ghosts can pass through the pen gate but not walls
                if (!isMazeWall(nextPos.x, nextPos.y)) {
                  possibleDirections.push(dir);
                  break; // Take the first valid direction in our priority list
                }
              }

              // If no valid directions found, allow reverse direction
              if (possibleDirections.length === 0) {
                for (const dir of directions) {
                  const nextPos = getNextPosition(ghost.x, ghost.y, dir);
                  if (!isMazeWall(nextPos.x, nextPos.y)) {
                    possibleDirections.push(dir);
                  }
                }
              }
            }

            // Choose a direction
            let newDirection = ghost.direction;
            if (possibleDirections.length > 0) {
              newDirection = possibleDirections[Math.floor(Math.random() * possibleDirections.length)];
            }

            // Get next position
            const nextPos = getNextPosition(ghost.x, ghost.y, newDirection);

            return {
              ...ghost,
              x: nextPos.x,
              y: nextPos.y,
              direction: newDirection,
              lastMoveTime: now
            };
          }

          return ghost;
        });
      });
    }, 50); // Check more frequently for smoother movement

    return () => clearInterval(ghostInterval);
  }, [gameStarted, gameActive, pacman.x, pacman.y, pacman.direction, level]);

  // Send eaten ghosts back to pen
  useEffect(() => {
    const interval = setInterval(() => {
      setGhosts(prev => {
        return prev.map(ghost => {
          if (ghost.eaten) {
            // Check if ghost has reached the pen
            if (ghost.x === 13 && ghost.y === 14) {
              return {
                ...ghost,
                eaten: false,
                vulnerable: false,
                inPen: true,
                releaseTimer: 5000 // Release after 5 seconds
              };
            }

            // Move ghost back to pen
            const penX = 13;
            const penY = 14;

            // Simple pathfinding to pen
            let dx = 0;
            let dy = 0;

            if (ghost.x < penX) dx = 1;
            else if (ghost.x > penX) dx = -1;
            else if (ghost.y < penY) dy = 1;
            else if (ghost.y > penY) dy = -1;

            let direction = ghost.direction;
            if (dx === 1) direction = 'right';
            else if (dx === -1) direction = 'left';
            else if (dy === 1) direction = 'down';
            else if (dy === -1) direction = 'up';

            return {
              ...ghost,
              x: ghost.x + dx,
              y: ghost.y + dy,
              direction
            };
          }
          return ghost;
        });
      });
    }, 50);

    return () => clearInterval(interval);
  }, []);

  // Collision detection
  useEffect(() => {
    if (!gameStarted || !gameActive) return;

    // Check for ghost collisions
    let ghostCollision = false;
    let ghostEaten = false;
    let ghostId = null;

    ghosts.forEach(ghost => {
      if (ghost.x === pacman.x && ghost.y === pacman.y) {
        if (ghost.vulnerable && !ghost.eaten) {
          ghostEaten = true;
          ghostId = ghost.id;
        } else if (!ghost.eaten) {
          ghostCollision = true;
        }
      }
    });

    if (ghostEaten) {
      // Increase score based on how many ghosts eaten in sequence
      const points = [200, 400, 800, 1600][ghostsEaten] || 200;
      setScore(prevScore => prevScore + points);

      playSound('eatGhostSound');

      setGhostsEaten(prev => prev + 1);

      setGhosts(prev =>
        prev.map(ghost =>
          ghost.id === ghostId ? { ...ghost, eaten: true } : ghost
        )
      );
    }

    if (ghostCollision) {
      playSound('deathSound');
      setGameActive(false);
      setLives(prev => prev - 1);

      setTimeout(() => {
        if (lives > 1) {
          // Reset pacman position
          setPacman({
            x: 14,
            y: 23,
            direction: 'right',
            nextDirection: 'right',
            mouthOpen: true,
            moving: false
          });

          // Reset ghosts to starting positions
          setGhosts([
            { id: 1, x: 13, y: 14, color: '#FF0000', direction: 'up', inPen: true, releaseTimer: 5000, vulnerable: false, eaten: false },
            { id: 2, x: 14, y: 14, color: '#00FFFF', direction: 'up', inPen: true, releaseTimer: 8000, vulnerable: false, eaten: false },
            { id: 3, x: 13, y: 15, color: '#FFA500', direction: 'up', inPen: true, releaseTimer: 11000, vulnerable: false, eaten: false },
            { id: 4, x: 14, y: 15, color: '#FFB8FF', direction: 'up', inPen: true, releaseTimer: 14000, vulnerable: false, eaten: false }
          ]);

          setGhostsVulnerable(false);
          setGameActive(true);
        } else {
          setGameStatus('Game Over');
        }
      }, 2000);

      return;
    }

    // Check for power pellet collection
    setPowerPellets(prevPellets => {
      const newPellets = prevPellets.filter(pellet => !(pellet.x === pacman.x && pellet.y === pacman.y));

      if (newPellets.length < prevPellets.length) {
        // Collected a power pellet
        setScore(prevScore => prevScore + 50);

        // Get arcade power pellet duration for current level
        const { powerDuration } = getArcadeSpeed(level);

        // Only make ghosts vulnerable if power duration > 0
        if (powerDuration > 0) {
          setGhostsVulnerable(true);
          setGhostFlashState(false);
          setGhostsEaten(0);
          playSound('powerUpSound');

          // Calculate flash duration (last 20% of power duration or 2 seconds, whichever is less)
          const flashDuration = Math.min(powerDuration * 0.2, 2000);

          // Reset ghosts to normal after vulnerability period
          setTimeout(() => {
            // Flash during the last portion
            const flashInterval = setInterval(() => {
              setGhostFlashState(prev => !prev);
            }, 250);

            // End vulnerability after time is up
            setTimeout(() => {
              setGhostsVulnerable(false);
              setGhostFlashState(false);
              clearInterval(flashInterval);

              // Reset eaten ghosts
              setGhosts(prev => prev.map(ghost => ({
                ...ghost,
                vulnerable: false,
                eaten: false
              })));
            }, flashDuration);
          }, powerDuration - flashDuration);
        } else {
          // No power pellet effect on high levels - just score points
          playSound('powerUpSound');
        }
      }

      return newPellets;
    });

    // Check for dot collection
    setDots(prevDots => {
      const newDots = prevDots.filter(dot => !(dot.x === pacman.x && dot.y === pacman.y));

      if (newDots.length < prevDots.length) {
        // Play waka sound
        playWakaSound();
        setScore(prevScore => prevScore + 10);
      }

      // Check win condition
      if (newDots.length === 0 && powerPellets.length === 0 && prevDots.length > 0) {
        // Level completed
        playSound('levelCompleteSound');
        setGameActive(false);
        setGameStatus(`Level ${level} Completed!`);
        setCollectedFruits(prev => {
          const fruitIndex = Math.min(level - 1, fruitTypes.length - 1);
          const newFruits = [...prev, fruitTypes[fruitIndex].type];
          return newFruits;
        });

        // Start next level after a delay
        setTimeout(() => {
          setLevel(prevLevel => prevLevel + 1);
          resetForNextLevel();
        }, 3000);
      }

      return newDots;
    });

    // Check for fruit collection
    setFruits(prevFruits => {
      const newFruits = prevFruits.filter(fruit => !(fruit.x === pacman.x && fruit.y === pacman.y));

      if (newFruits.length < prevFruits.length) {
        // Collected a fruit
        const eatenFruit = prevFruits.find(fruit => fruit.x === pacman.x && fruit.y === pacman.y);
        setScore(prevScore => prevScore + eatenFruit.points);
        playSound('fruitSound');

        // Add floating score display
        const scoreId = Date.now();
        setFloatingScores(prev => [...prev, {
          id: scoreId,
          points: eatenFruit.points,
          x: pacman.x,
          y: pacman.y
        }]);

        // Remove floating score after 2 seconds
        setTimeout(() => {
          setFloatingScores(prev => prev.filter(s => s.id !== scoreId));
        }, 2000);
      }

      return newFruits;
    });

  }, [pacman.x, pacman.y, ghosts, gameStarted, gameActive, level, lives, ghostsEaten, powerPellets.length]);

  // Update high score
  useEffect(() => {
    setHighScore(prev => Math.max(prev, score));
  }, [score]);

  // Helper functions for canvas drawing
  const drawPacmanOnCanvas = (ctx) => {
    const centerX = pacman.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = pacman.y * CELL_SIZE + CELL_SIZE / 2;
    const radius = CELL_SIZE / 2 - 1;

    ctx.fillStyle = 'yellow';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 1;

    if (!pacman.mouthOpen) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    let startAngle, endAngle;

    switch (pacman.direction) {
      case 'right':
        startAngle = 0.25;
        endAngle = 1.75;
        break;
      case 'down':
        startAngle = 0.75;
        endAngle = 2.25;
        break;
      case 'left':
        startAngle = 1.25;
        endAngle = 2.75;
        break;
      case 'up':
        startAngle = 1.75;
        endAngle = 3.25;
        break;
      default:
        startAngle = 0.25;
        endAngle = 1.75;
    }

    startAngle = startAngle * Math.PI;
    endAngle = endAngle * Math.PI;

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.lineTo(centerX, centerY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  const drawGhostOnCanvas = (ctx, ghost) => {
    const ghostX = ghost.x * CELL_SIZE;
    const ghostY = ghost.y * CELL_SIZE;
    const ghostWidth = CELL_SIZE;
    const ghostHeight = CELL_SIZE;

    // Determine ghost color based on state
    let ghostColor = ghost.color;
    if (ghost.eaten) {
      ghostColor = 'transparent';
    } else if (ghost.vulnerable) {
      ghostColor = ghostFlashState ? 'white' : 'blue';
    }

    // Draw ghost body (not visible when eaten)
    if (!ghost.eaten) {
      ctx.fillStyle = ghostColor;
      ctx.strokeStyle = ghost.vulnerable ? 'blue' : 'black';
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(ghostX + 2, ghostY + ghostHeight - 2);

      // Wavy bottom
      ctx.quadraticCurveTo(ghostX + ghostWidth * 0.2, ghostY + ghostHeight + 2, ghostX + ghostWidth * 0.3, ghostY + ghostHeight - 2);
      ctx.quadraticCurveTo(ghostX + ghostWidth * 0.4, ghostY + ghostHeight + 2, ghostX + ghostWidth * 0.5, ghostY + ghostHeight - 2);
      ctx.quadraticCurveTo(ghostX + ghostWidth * 0.6, ghostY + ghostHeight + 2, ghostX + ghostWidth * 0.7, ghostY + ghostHeight - 2);
      ctx.quadraticCurveTo(ghostX + ghostWidth * 0.8, ghostY + ghostHeight + 2, ghostX + ghostWidth - 2, ghostY + ghostHeight - 2);

      // Right side
      ctx.lineTo(ghostX + ghostWidth - 2, ghostY + ghostHeight * 0.5);
      ctx.quadraticCurveTo(ghostX + ghostWidth - 2, ghostY + 2, ghostX + ghostWidth * 0.5, ghostY + 2);

      // Top and left side
      ctx.quadraticCurveTo(ghostX + 2, ghostY + 2, ghostX + 2, ghostY + ghostHeight * 0.5);
      ctx.closePath();

      ctx.fill();
      ctx.stroke();
    }

    // Draw eyes (always visible)
    ctx.fillStyle = 'white';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 0.5;

    // Left eye
    ctx.beginPath();
    ctx.arc(ghostX + ghostWidth * 0.3, ghostY + ghostHeight * 0.4, ghostWidth * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right eye
    ctx.beginPath();
    ctx.arc(ghostX + ghostWidth * 0.7, ghostY + ghostHeight * 0.4, ghostWidth * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw pupils (looking in direction of movement)
    ctx.fillStyle = 'blue';

    const pupilOffsetX = ghost.direction === 'right' ? 2 : ghost.direction === 'left' ? -2 : 0;
    const pupilOffsetY = ghost.direction === 'down' ? 2 : ghost.direction === 'up' ? -2 : 0;

    // Left pupil
    ctx.beginPath();
    ctx.arc(ghostX + ghostWidth * 0.3 + pupilOffsetX, ghostY + ghostHeight * 0.4 + pupilOffsetY, ghostWidth * 0.07, 0, Math.PI * 2);
    ctx.fill();

    // Right pupil
    ctx.beginPath();
    ctx.arc(ghostX + ghostWidth * 0.7 + pupilOffsetX, ghostY + ghostHeight * 0.4 + pupilOffsetY, ghostWidth * 0.07, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawFruitOnCanvas = (ctx, fruitType, x, y, size = 16) => {
    const fruit = fruitTypes.find(f => f.type === fruitType) || fruitTypes[0];

    ctx.save();

    // Draw a background circle to make fruit more visible
    ctx.fillStyle = 'rgba(40, 40, 40, 0.8)';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 + 2, 0, Math.PI * 2);
    ctx.fill();

    // Use a larger font size for better visibility on small canvas
    const fontSize = Math.max(size + 4, 20);
    ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Segoe UI Symbol", Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Draw emoji at the center of the cell
    ctx.fillText(fruit.emoji, x + size / 2, y + size / 2);

    ctx.restore();
  };

  // Canvas rendering effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw maze
    ctx.fillStyle = 'blue';
    ctx.strokeStyle = 'blue';
    ctx.lineWidth = 1;
    maze.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell === 1) {
          ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
      });
    });

    // Draw dots
    ctx.fillStyle = 'white';
    dots.forEach(dot => {
      ctx.beginPath();
      ctx.arc(
        dot.x * CELL_SIZE + CELL_SIZE / 2,
        dot.y * CELL_SIZE + CELL_SIZE / 2,
        1.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    });

    // Draw power pellets
    powerPellets.forEach(pellet => {
      ctx.beginPath();
      ctx.arc(
        pellet.x * CELL_SIZE + CELL_SIZE / 2,
        pellet.y * CELL_SIZE + CELL_SIZE / 2,
        4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    });

    // Draw fruits
    fruits.forEach(fruit => {
      drawFruitOnCanvas(ctx, fruit.type, fruit.x * CELL_SIZE, fruit.y * CELL_SIZE, CELL_SIZE);
    });

    // Draw Pacman
    drawPacmanOnCanvas(ctx);

    // Draw ghosts
    ghosts.forEach(ghost => {
      drawGhostOnCanvas(ctx, ghost);
    });

    // Draw floating scores
    floatingScores.forEach(score => {
      ctx.save();
      ctx.font = 'bold 14px Arial';
      ctx.fillStyle = '#FFD700'; // Gold color like arcade
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const x = score.x * CELL_SIZE + CELL_SIZE / 2;
      const y = score.y * CELL_SIZE + CELL_SIZE / 2;

      // Draw outline for better visibility
      ctx.strokeText(score.points.toString(), x, y);
      ctx.fillText(score.points.toString(), x, y);

      ctx.restore();
    });
  }, [pacman, ghosts, dots, powerPellets, fruits, maze, ghostFlashState, floatingScores]);

  // Reset for next level
  const resetForNextLevel = () => {
    setPacman({
      x: 14,
      y: 23,
      direction: 'right',
      nextDirection: 'right',
      mouthOpen: true,
      moving: false
    });

    setGhosts([
      { id: 1, x: 13, y: 14, color: '#FF0000', direction: 'up', inPen: true, releaseTimer: 5000, vulnerable: false, eaten: false },
      { id: 2, x: 14, y: 14, color: '#00FFFF', direction: 'up', inPen: true, releaseTimer: 8000, vulnerable: false, eaten: false },
      { id: 3, x: 13, y: 15, color: '#FFA500', direction: 'up', inPen: true, releaseTimer: 11000, vulnerable: false, eaten: false },
      { id: 4, x: 14, y: 15, color: '#FFB8FF', direction: 'up', inPen: true, releaseTimer: 14000, vulnerable: false, eaten: false }
    ]);

    setFruits([]);
    setGhostsVulnerable(false);
    setGameActive(true);
    setGameStatus('');
  };

  // Restart game
  const restartGame = () => {
    setPacman({
      x: 14,
      y: 23,
      direction: 'right',
      nextDirection: 'right',
      mouthOpen: true,
      moving: false
    });

    setGhosts([
      { id: 1, x: 13, y: 14, color: '#FF0000', direction: 'up', inPen: true, releaseTimer: 5000, vulnerable: false, eaten: false },
      { id: 2, x: 14, y: 14, color: '#00FFFF', direction: 'up', inPen: true, releaseTimer: 8000, vulnerable: false, eaten: false },
      { id: 3, x: 13, y: 15, color: '#FFA500', direction: 'up', inPen: true, releaseTimer: 11000, vulnerable: false, eaten: false },
      { id: 4, x: 14, y: 15, color: '#FFB8FF', direction: 'up', inPen: true, releaseTimer: 14000, vulnerable: false, eaten: false }
    ]);

    setLevel(1);
    setScore(0);
    setLives(TOTAL_LIVES);
    setCollectedFruits([]);
    setFruits([]);
    setGhostsVulnerable(false);
    setGameActive(true);
    setGameStatus('');
    setGameStarted(false);
  };

  // Draw a fruit icon for the UI (SVG for display outside canvas)
  const drawFruitIcon = (fruitType, x, y, size = 16) => {
    const fruit = fruitTypes.find(f => f.type === fruitType) || fruitTypes[0];
    const halfSize = size / 2;

    switch (fruitType) {
      case 'cherry':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <circle cx={halfSize - 3} cy={halfSize + 3} r={halfSize - 2} fill={fruit.color} />
            <circle cx={halfSize + 3} cy={halfSize - 1} r={halfSize - 2} fill={fruit.color} />
            <path d={`M${halfSize - 2},${halfSize + 2} Q${halfSize},${0} ${halfSize + 4},${halfSize - 1}`}
                  stroke="green" strokeWidth="1.5" fill="none" />
          </g>
        );
      case 'strawberry':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <path d={`M${halfSize},${2} L${halfSize - 3},${5} L${halfSize},${size - 2} L${halfSize + 3},${5} Z`}
                  fill={fruit.color} />
            <circle cx={halfSize} cy={halfSize + 3} r={halfSize - 1} fill={fruit.color} />
            <circle cx={halfSize - 2} cy={3} r={1} fill="yellow" />
            <circle cx={halfSize + 2} cy={3} r={1} fill="yellow" />
          </g>
        );
      case 'orange':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <circle cx={halfSize} cy={halfSize} r={halfSize - 1} fill={fruit.color} />
            <circle cx={halfSize} cy={3} r={1} fill="green" />
            <path d={`M${halfSize - 2},${3} Q${halfSize},${1} ${halfSize + 2},${3}`}
                  stroke="green" strokeWidth="1" fill="none" />
          </g>
        );
      case 'apple':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <circle cx={halfSize} cy={halfSize + 2} r={halfSize - 1} fill={fruit.color} />
            <path d={`M${halfSize},${4} L${halfSize},${2}`} stroke="brown" strokeWidth="1.5" />
            <path d={`M${halfSize - 3},${3} Q${halfSize},${0} ${halfSize + 3},${3}`}
                  stroke="green" strokeWidth="1.5" fill="green" />
          </g>
        );
      case 'melon':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <circle cx={halfSize} cy={halfSize} r={halfSize - 1} fill={fruit.color} />
            <path d={`M${3},${halfSize} L${size - 3},${halfSize}`} stroke="darkgreen" strokeWidth="1" />
            <path d={`M${halfSize},${3} L${halfSize},${size - 3}`} stroke="darkgreen" strokeWidth="1" />
          </g>
        );
      case 'galaxian':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <path d={`M${halfSize},${2} L${2},${size - 2} L${size - 2},${size - 2} Z`} fill={fruit.color} />
            <circle cx={halfSize} cy={halfSize + 1} r={halfSize - 4} fill="purple" />
          </g>
        );
      case 'bell':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <path d={`M${halfSize - 5},${size - 3} L${halfSize + 5},${size - 3}
                      Q${halfSize + 6},${size - 5} ${halfSize + 6},${halfSize}
                      Q${halfSize + 6},${3} ${halfSize},${3}
                      Q${halfSize - 6},${3} ${halfSize - 6},${halfSize}
                      Q${halfSize - 6},${size - 5} ${halfSize - 5},${size - 3}`}
                  fill={fruit.color} stroke="brown" strokeWidth="0.5" />
            <circle cx={halfSize} cy={size - 1} r={1.5} fill="brown" />
          </g>
        );
      case 'key':
        return (
          <g transform={`translate(${x}, ${y})`}>
            <circle cx={halfSize - 2} cy={5} r={3} fill={fruit.color} />
            <rect x={halfSize - 4} y={5} width={4} height={2} fill={fruit.color} />
            <rect x={halfSize - 1} y={5} width={3} height={size - 7} fill={fruit.color} />
            <path d={`M${halfSize + 2},${size - 4} L${halfSize},${size - 2} L${halfSize + 2},${size - 2}`}
                  fill={fruit.color} stroke={fruit.color} strokeWidth="1" />
          </g>
        );
      default:
        return (
          <circle cx={x + halfSize} cy={y + halfSize} r={halfSize - 1} fill={fruit.color} />
        );
    }
  };

  return (
    <div className="flex flex-col items-center justify-center bg-black text-white p-4">
      <div className="mb-4 w-full flex flex-col items-center">
        <div className="text-xl font-bold text-yellow-400">High Score: {highScore.toLocaleString()}</div>
        <div className="text-lg font-bold">Score: {score.toLocaleString()}</div>
        <div className="text-md">Level: {level}</div>
        {!gameStarted && <div className="text-sm mt-2">Press any arrow key to start</div>}
        {gameStatus && <div className="text-xl font-bold mt-2 text-center">{gameStatus}</div>}
      </div>

      <div className="border-2 border-blue-500 relative">
        <canvas
          ref={canvasRef}
          width={GRID_WIDTH * CELL_SIZE}
          height={GRID_HEIGHT * CELL_SIZE}
          className="bg-black"
        />
      </div>

      {/* Lives and Fruits display */}
      <div className="mt-2 flex justify-between w-full max-w-md">
        <div className="flex">
          {/* Lives display */}
          {Array.from({ length: lives }).map((_, i) => (
            <svg key={`life-${i}`} width="20" height="20" className="mr-1">
              <path
                d="M10,3 L16,10 A6,6 0 1,1 4,10 Z"
                fill="yellow"
              />
            </svg>
          ))}
        </div>

        <div className="flex">
          {/* Fruits collected display */}
          {collectedFruits.map((fruitType, i) => {
            const fruit = fruitTypes.find(f => f.type === fruitType) || fruitTypes[0];
            return (
              <span key={`collected-fruit-${i}`} className="text-2xl mr-1">
                {fruit.emoji}
              </span>
            );
          })}
        </div>
      </div>

      {!gameActive && lives <= 0 && (
        <button
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          onClick={restartGame}
        >
          Play Again
        </button>
      )}

      <div className="mt-4 text-sm text-center">
        <p>Use arrow keys to control Pacman</p>
        <p>Eat all dots to win, avoid ghosts!</p>
        <p>Ghosts turn blue every 30 seconds - eat them for bonus points!</p>
      </div>
    </div>
  );
};

export default PacmanGame;
