import React, { useState, useEffect, useRef } from 'react';

const PacmanGame = () => {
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
  const FRUIT_INTERVAL = 60000; // 1 minute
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

  // Fruit types by level
  const fruitTypes = [
    { type: 'cherry', points: 100, color: '#FF0000' },
    { type: 'strawberry', points: 300, color: '#FF0000' },
    { type: 'orange', points: 500, color: '#FFA500' },
    { type: 'apple', points: 700, color: '#FF0000' },
    { type: 'melon', points: 1000, color: '#00FF00' },
    { type: 'galaxian', points: 2000, color: '#0000FF' },
    { type: 'bell', points: 3000, color: '#FFFF00' },
    { type: 'key', points: 5000, color: '#00FFFF' }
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

  // Classic Pacman maze layout
  const classicMazeLayout = `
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
    1111110110100000010110111111
    0000000000100000010000000000
    1111110110100000010110111111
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
  `;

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
      // Only add fruit if there are fewer than 2 on the board
      if (fruits.length < 2) {
        // Find an empty spot for the fruit
        const emptySpots = [];
        for (let y = 0; y < GRID_HEIGHT; y++) {
          for (let x = 0; x < GRID_WIDTH; x++) {
            if (maze[y] && maze[y][x] === 0 &&
                !dots.some(dot => dot.x === x && dot.y === y) &&
                !powerPellets.some(pellet => pellet.x === x && pellet.y === y) &&
                !fruits.some(fruit => fruit.x === x && fruit.y === y)) {
              emptySpots.push({ x, y });
            }
          }
        }

        if (emptySpots.length > 0) {
          const randomSpot = emptySpots[Math.floor(Math.random() * emptySpots.length)];
          const fruitIndex = Math.min(level - 1, fruitTypes.length - 1);
          const newFruit = {
            ...randomSpot,
            ...fruitTypes[fruitIndex],
            createdAt: Date.now()
          };

          setFruits(prev => [...prev, newFruit]);

          // Remove fruit after 10 seconds if not eaten
          setTimeout(() => {
            setFruits(prev => prev.filter(f => f.createdAt !== newFruit.createdAt));
          }, 10000);
        }
      }
    }, FRUIT_INTERVAL);

    return () => clearInterval(fruitInterval);
  }, [gameStarted, gameActive, dots, powerPellets, fruits, level, maze]);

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

  // Pacman continuous movement
  useEffect(() => {
    if (!gameStarted || !gameActive) return;

    // Calculate movement speed based on level
    const movementSpeed = Math.max(150, 250 - (level - 1) * 15); // Gets faster with each level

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

    // Calculate ghost speed based on level and vulnerability
    const ghostSpeed = Math.max(200, 300 - (level - 1) * 20); // Base ghost speed
    const vulnerableGhostSpeed = ghostSpeed * 1.5; // Vulnerable ghosts are slower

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
      }

      return newFruits;
    });

  }, [pacman.x, pacman.y, ghosts, gameStarted, gameActive, level, lives, ghostsEaten, powerPellets.length]);

  // Update high score
  useEffect(() => {
    setHighScore(prev => Math.max(prev, score));
  }, [score]);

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

  // Draw pacman
  const drawPacman = () => {
    const centerX = pacman.x * CELL_SIZE + CELL_SIZE / 2;
    const centerY = pacman.y * CELL_SIZE + CELL_SIZE / 2;
    const radius = CELL_SIZE / 2 - 1;

    if (!pacman.mouthOpen) {
      return <circle cx={centerX} cy={centerY} r={radius} fill="yellow" stroke="black" strokeWidth="1" />;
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

    const largeArcFlag = Math.abs(endAngle - startAngle) > Math.PI ? 1 : 0;

    const x1 = centerX + radius * Math.cos(startAngle);
    const y1 = centerY + radius * Math.sin(startAngle);
    const x2 = centerX + radius * Math.cos(endAngle);
    const y2 = centerY + radius * Math.sin(endAngle);

    return (
      <path
        d={`M${centerX},${centerY} L${x1},${y1} A${radius},${radius} 0 ${largeArcFlag},1 ${x2},${y2} Z`}
        fill="yellow"
        stroke="black"
        strokeWidth="1"
      />
    );
  };

  // Draw a fruit icon for the UI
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
        <svg
          width={GRID_WIDTH * CELL_SIZE}
          height={GRID_HEIGHT * CELL_SIZE}
          className="bg-black"
        >
          {/* Draw maze */}
          {maze.map((row, y) =>
            row.map((cell, x) =>
              cell === 1 ? (
                <rect
                  key={`wall-${x}-${y}`}
                  x={x * CELL_SIZE}
                  y={y * CELL_SIZE}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  fill="blue"
                  stroke="blue"
                  strokeWidth="1"
                />
              ) : null
            )
          )}

          {/* Draw dots */}
          {dots.map((dot, index) => (
            <circle
              key={`dot-${index}`}
              cx={dot.x * CELL_SIZE + CELL_SIZE / 2}
              cy={dot.y * CELL_SIZE + CELL_SIZE / 2}
              r={1.5}
              fill="white"
            />
          ))}

          {/* Draw power pellets */}
          {powerPellets.map((pellet, index) => (
            <circle
              key={`pellet-${index}`}
              cx={pellet.x * CELL_SIZE + CELL_SIZE / 2}
              cy={pellet.y * CELL_SIZE + CELL_SIZE / 2}
              r={4}
              fill="white"
            />
          ))}

          {/* Draw fruits */}
          {fruits.map((fruit, index) => (
            <g key={`fruit-${index}`}>
              {drawFruitIcon(fruit.type, fruit.x * CELL_SIZE, fruit.y * CELL_SIZE, CELL_SIZE)}
            </g>
          ))}

          {/* Draw Pacman */}
          {drawPacman()}

          {/* Draw ghosts */}
          {ghosts.map((ghost, index) => {
            const ghostX = ghost.x * CELL_SIZE;
            const ghostY = ghost.y * CELL_SIZE;
            const ghostWidth = CELL_SIZE;
            const ghostHeight = CELL_SIZE;

            // Determine ghost color based on state
            let ghostColor = ghost.color;
            if (ghost.eaten) {
              ghostColor = "transparent"; // Eyes only for eaten ghosts
            } else if (ghost.vulnerable) {
              ghostColor = ghostFlashState ? "white" : "blue"; // Flash between blue and white
            }

            return (
              <g key={`ghost-${index}`}>
                {/* Ghost body (not visible when eaten) */}
                {!ghost.eaten && (
                  <path
                    d={`
                      M${ghostX + 2} ${ghostY + ghostHeight - 2}
                      Q${ghostX + ghostWidth * 0.2} ${ghostY + ghostHeight + 2} ${ghostX + ghostWidth * 0.3} ${ghostY + ghostHeight - 2}
                      Q${ghostX + ghostWidth * 0.4} ${ghostY + ghostHeight + 2} ${ghostX + ghostWidth * 0.5} ${ghostY + ghostHeight - 2}
                      Q${ghostX + ghostWidth * 0.6} ${ghostY + ghostHeight + 2} ${ghostX + ghostWidth * 0.7} ${ghostY + ghostHeight - 2}
                      Q${ghostX + ghostWidth * 0.8} ${ghostY + ghostHeight + 2} ${ghostX + ghostWidth - 2} ${ghostY + ghostHeight - 2}
                      L${ghostX + ghostWidth - 2} ${ghostY + ghostHeight * 0.5}
                      Q${ghostX + ghostWidth - 2} ${ghostY + 2} ${ghostX + ghostWidth * 0.5} ${ghostY + 2}
                      Q${ghostX + 2} ${ghostY + 2} ${ghostX + 2} ${ghostY + ghostHeight * 0.5}
                      Z
                    `}
                    fill={ghostColor}
                    stroke={ghost.vulnerable ? "blue" : "black"}
                    strokeWidth="1"
                  />
                )}

                {/* Eyes (always visible) */}
                <circle
                  cx={ghostX + ghostWidth * 0.3}
                  cy={ghostY + ghostHeight * 0.4}
                  r={ghostWidth * 0.15}
                  fill="white"
                  stroke="black"
                  strokeWidth="0.5"
                />
                <circle
                  cx={ghostX + ghostWidth * 0.7}
                  cy={ghostY + ghostHeight * 0.4}
                  r={ghostWidth * 0.15}
                  fill="white"
                  stroke="black"
                  strokeWidth="0.5"
                />

                {/* Pupils (looking in direction of movement) */}
                <circle
                  cx={ghostX + ghostWidth * 0.3 + (ghost.direction === 'right' ? 2 : ghost.direction === 'left' ? -2 : 0)}
                  cy={ghostY + ghostHeight * 0.4 + (ghost.direction === 'down' ? 2 : ghost.direction === 'up' ? -2 : 0)}
                  r={ghostWidth * 0.07}
                  fill="blue"
                />
                <circle
                  cx={ghostX + ghostWidth * 0.7 + (ghost.direction === 'right' ? 2 : ghost.direction === 'left' ? -2 : 0)}
                  cy={ghostY + ghostHeight * 0.4 + (ghost.direction === 'down' ? 2 : ghost.direction === 'up' ? -2 : 0)}
                  r={ghostWidth * 0.07}
                  fill="blue"
                />
              </g>
            );
          })}
        </svg>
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
          {collectedFruits.map((fruitType, i) => (
            <g key={`collected-fruit-${i}`}>
              {drawFruitIcon(fruitType, i * 18, 0, 16)}
            </g>
          ))}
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
