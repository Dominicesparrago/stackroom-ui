import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

// Orthographic projection of three independently spring-damped, rounded slabs.
const colors = [
  ["#ff8954", "#f64517", "#bc2208", "#751907"],
  ["#ffdbac", "#ff9858", "#fe652c", "#c4360e"],
  ["#fff5d9", "#ffe1bd", "#efbc94", "#bd7750"],
];
function draw(c: CanvasRenderingContext2D, pose: number[]) {
  const size = c.canvas.width;
  c.setTransform(size / 500, 0, 0, size / 500, size / 2, size / 2);
  c.clearRect(-250, -250, 500, 500);
  for (let i = 0; i < 3; i++) {
    const [lift, x, y] = pose.slice(i * 3, i * 3 + 3);
    const a = ((-36 + x * (6 + i * 11)) * Math.PI) / 180;
    const tilt = 0.58 + y * 0.06 * i;
    const center = (1 - i) * 65 - 21 - lift * i * 17;
    const [light, face, edge, shade] = colors[i];
    c.save();
    c.translate(x * (6 + i * 16), center + y * (3 + i * 5));
    const side = c.createLinearGradient(-174, 0, 174, 0);
    [edge, light, edge, shade, light, edge].forEach((v, j) =>
      side.addColorStop([0, 0.09, 0.34, 0.69, 0.946, 1][j], v),
    );
    for (let j = 42; j >= 0; j -= 2) {
      const bevel = Math.max(0, Math.abs(j - 21) - 5);
      const half = 132 - 16 + Math.sqrt(256 - bevel * bevel);
      c.save();
      c.translate(0, j);
      c.scale(1, tilt);
      c.rotate(a);
      c.beginPath();
      c.roundRect(-half, -half, 2 * half, 2 * half, half - 78);
      c.restore();
      c.fillStyle = side;
      c.fill();
      if (j > 0) {
        c.fillStyle =
          "rgba(255,255,255," + 0.18 * Math.exp(-((j - 9) ** 2) / 24) + ")";
        c.fill();
      } else {
        const g = c.createLinearGradient(-104, -92, 96, 80);
        g.addColorStop(0, light);
        g.addColorStop(0.63, face);
        g.addColorStop(1, edge);
        c.fillStyle = g;
        c.fill();
        c.strokeStyle = "#fff7";
        c.lineWidth = 1.3;
        c.stroke();
        if (i < 2) {
          c.clip();
          const shadow = c.createRadialGradient(0, -47, 8, 0, -47, 147);
          shadow.addColorStop(0, "rgba(75,16,0," + (0.54 - 0.27 * lift) + ")");
          shadow.addColorStop(1, "transparent");
          c.fillStyle = shadow;
          c.fillRect(-190, -150, 380, 300);
        }
      }
    }
    c.restore();
  }
}

export function StackArt() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [paused, pause] = useState(false);
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d");
    if (!ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const pose = Array(9).fill(0),
      speed = pose.slice();
    let goal = [0, 0, 0],
      frame = 0,
      last = 0;
    function tick(now: number) {
      frame = 0;
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      let moving = false;
      for (let i = 0; i < 9; i++) {
        const k = 12 + Math.floor(i / 3) * 4;
        const delta = goal[i % 3] - pose[i];
        speed[i] += (k * k * delta - 1.72 * k * speed[i]) * dt;
        pose[i] += speed[i] * dt;
        if (Math.abs(delta) + Math.abs(speed[i]) > 0.0005) moving = true;
      }
      draw(ctx!, pose);
      if (moving) frame = requestAnimationFrame(tick);
    }
    function target(x = 0, y = 0) {
      const d = Math.hypot(x, y),
        v = Math.max(0, 1 - d);
      const lift = v * v * (3 - 2 * v),
        lean = lift / Math.hypot(d, 0.18);
      goal = [lift, x * lean, y * lean];
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function move(e: PointerEvent) {
      if (paused || reduce.matches) return;
      const r = el.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      const bounds = area.getBoundingClientRect();
      area.style.setProperty("--px", e.clientX - bounds.left + "px");
      area.style.setProperty("--py", e.clientY - bounds.top + "px");
      target(
        (x - r.width / 2) / (0.61 * r.width),
        (y - r.height / 2) / (0.61 * r.width),
      );
    }
    function reset() {
      target();
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      pose.fill(0);
      speed.fill(0);
      goal = [0, 0, 0];
      draw(ctx!, pose);
    }
    function up(e: PointerEvent) {
      if (e.pointerType !== "mouse") reset();
    }
    const area = el.parentElement!;
    const resize = new ResizeObserver(() => {
      el.width = el.height = Math.min(
        1000,
        Math.round(el.clientWidth * devicePixelRatio),
      );
      draw(ctx, pose);
    });
    resize.observe(el);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerdown", move);
    area.addEventListener("pointerleave", reset);
    area.addEventListener("pointerup", up);
    area.addEventListener("pointercancel", reset);
    reduce.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerdown", move);
      area.removeEventListener("pointerleave", reset);
      area.removeEventListener("pointerup", up);
      area.removeEventListener("pointercancel", reset);
      reduce.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [paused]);
  return (
    <div className="sculpture" data-paused={paused}>
      <canvas aria-hidden="true" ref={canvas} />
      <button
        type="button"
        className="secondary"
        onClick={() => pause(!paused)}
      >
        {paused ? <Play /> : <Pause />}
        {paused ? "Resume" : "Pause"} motion
      </button>
    </div>
  );
}
