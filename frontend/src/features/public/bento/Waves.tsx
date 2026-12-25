import { useEffect, useRef } from "react";

const FRAME_MS = 1000 / 30;
const LEVELS = 5;

/**
 * L'épicentre : une onde sismique en pixels, tracée dans la tuile qui la contient.
 * Un clic ou un survol déclenche une secousse à cet endroit. Image fixe si la
 * personne a demandé moins d'animations, et pause dès que la tuile sort de l'écran.
 */
export function Waves({ x = 0.86, y = 0.22 }: { x?: number; y?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const tile = canvas.parentElement!;
    const ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, cell = 0, frame = 0, last = 0, lastShock = 0, isVisible = true;
    let shocks: { x: number; y: number; at: number }[] = [];

    function draw(now: number) {
      const time = now / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#fff";
      shocks = shocks.filter((s) => now - s.at < 2200);
      const reach = Math.hypot(width, height) * 0.8;
      for (let cy = cell / 2; cy < height + cell; cy += cell) {
        for (let cx = cell / 2; cx < width + cell; cx += cell) {
          const distance = Math.hypot(cx - width * x, cy - height * y);
          const wave = 0.5 + 0.5 * Math.sin(distance / (cell * 1.35) - time * 1.6);
          let force = wave ** 2 * Math.max(0, 1 - distance / reach) ** 1.7;
          for (const shock of shocks) {
            const age = (now - shock.at) / 2200;
            const gap = Math.abs(Math.hypot(cx - shock.x, cy - shock.y) - age * reach * 0.6) / (cell * 1.6);
            if (gap < 1) force += (1 - gap) * (1 - age) ** 2 * 0.7;
          }
          const level = Math.min(LEVELS, Math.round(force * LEVELS)) / LEVELS;
          if (level === 0) continue;
          const size = cell * (0.25 + level * 0.6);
          ctx.globalAlpha = 0.1 + level * 0.32;
          ctx.fillRect(cx - size / 2, cy - size / 2, size, size);
        }
      }
    }
    function loop(now: number) {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(now);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (still.matches) draw(0);
      else if (isVisible) frame = requestAnimationFrame(loop);
    }
    function shake(event: PointerEvent) {
      const now = performance.now();
      if (event.type === "pointermove" && now - lastShock < 420) return;
      lastShock = now;
      const box = canvas.getBoundingClientRect();
      shocks.push({ x: event.clientX - box.left, y: event.clientY - box.top, at: now });
    }

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      cell = Math.min(30, Math.max(15, Math.round(Math.sqrt(width * height) / 34)));
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(still.matches ? 0 : performance.now());
    });
    const visibility = new IntersectionObserver(([entry]) => { isVisible = entry!.isIntersecting; sync(); });
    resize.observe(canvas);
    visibility.observe(canvas);
    still.addEventListener("change", sync);
    tile.addEventListener("pointermove", shake);
    tile.addEventListener("pointerdown", shake);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      still.removeEventListener("change", sync);
      tile.removeEventListener("pointermove", shake);
      tile.removeEventListener("pointerdown", shake);
    };
  }, [x, y]);

  return <canvas ref={ref} aria-hidden className="waves" />;
}
