import { spawn } from 'child_process';

console.log("Starting backend Express server on port 5000...");
const backend = spawn('node', ['api/index.js'], { stdio: 'inherit', shell: true });

console.log("Starting frontend Vite server on port 3000...");
const frontend = spawn('npx', ['vite', '--port=3000', '--host=0.0.0.0'], { stdio: 'inherit', shell: true });

backend.on('error', (err) => {
  console.error("Backend process error:", err);
});

frontend.on('error', (err) => {
  console.error("Frontend process error:", err);
});

process.on('SIGINT', () => {
  backend.kill();
  frontend.kill();
  process.exit();
});

process.on('exit', () => {
  backend.kill();
  frontend.kill();
});
