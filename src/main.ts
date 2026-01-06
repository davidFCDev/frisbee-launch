import GameSettings from "./config/GameSettings";
import { FrisbeeGame } from "./game/FrisbeeGame";

// Create container for the game
const container = document.createElement("div");
container.id = "game-container";
container.style.cssText = `
  position: relative;
  width: 100%;
  height: 100%;
  margin: 0 auto;
`;
document.body.appendChild(container);

// Initialize the game
const game = new FrisbeeGame(container);

// Handle window resize
const handleResize = () => {
  const aspectRatio = GameSettings.canvas.width / GameSettings.canvas.height;
  let width = window.innerWidth;
  let height = window.innerHeight;

  if (width / height > aspectRatio) {
    width = height * aspectRatio;
  } else {
    height = width / aspectRatio;
  }

  container.style.width = `${width}px`;
  container.style.height = `${height}px`;

  // Resize the Three.js renderer
  game.resize(width, height);
};

window.addEventListener("resize", handleResize);

// Trigger initial resize
handleResize();

// Store globally for debugging
(window as any).game = game;
