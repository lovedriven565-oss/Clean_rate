"use client";

import { useEffect, useRef } from "react";
import styles from "./hero-snowfall.module.css";

const vertexShaderSource = `
attribute vec4 a_seed;
attribute vec4 a_motion;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_pixel_ratio;
uniform vec2 u_pointer;
uniform vec2 u_pointer_pos;
uniform float u_pointer_active;
uniform float u_gust;
varying float v_alpha;
varying float v_layer;
varying float v_twinkle;
varying float v_shape;

void main() {
  float layer = a_seed.w;
  float depth = mix(0.42, 1.5, layer);
  float margin = 92.0 * u_pixel_ratio;
  float fall_speed = mix(22.0, 92.0, a_motion.x) * depth * u_pixel_ratio;
  float sway_amount = mix(5.0, 34.0, a_motion.y) * depth * u_pixel_ratio;
  float gust = (sin(u_time * 0.29 + a_seed.x * 6.28318) * 0.5 + 0.5) * u_gust;
  float wind = (gust * 118.0 + sin(u_time * 0.11 + a_seed.y * 6.28318) * 24.0) * depth * u_pixel_ratio;
  float x = mod(
    a_seed.x * u_resolution.x + wind + sin(u_time * (0.52 + a_motion.y) + a_motion.z) * sway_amount + u_pointer.x * 42.0 * layer * u_pixel_ratio,
    u_resolution.x + margin * 2.0
  ) - margin;
  float y = mod(
    a_seed.y * u_resolution.y + u_time * fall_speed + u_pointer.y * 24.0 * layer * u_pixel_ratio,
    u_resolution.y + margin * 2.0
  ) - margin;
  vec2 position = vec2(x, y);
  vec2 away = position - u_pointer_pos;
  float pointer_distance = length(away);
  vec2 away_direction = away / max(pointer_distance, 1.0);
  float influence = (1.0 - smoothstep(0.0, 170.0 * u_pixel_ratio, pointer_distance)) * u_pointer_active * layer;
  position += (away_direction * 24.0 + vec2(-away_direction.y, away_direction.x) * 44.0) * influence * u_pixel_ratio;
  vec2 clip = (position / u_resolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

  float crystal = mix(1.8, 8.4, a_seed.z) * mix(0.68, 2.55, layer);
  gl_PointSize = crystal * u_pixel_ratio;
  float foreground_softness = smoothstep(0.72, 1.0, a_seed.z);
  v_alpha = mix(0.24, 0.82, layer) * mix(0.68, 1.0, a_seed.z) * (1.0 - foreground_softness * 0.28);
  v_twinkle = 0.78 + 0.22 * sin(u_time * (1.1 + a_motion.w * 2.6) + a_motion.z);
  v_layer = layer;
  v_shape = step(0.78, a_motion.w);
}
`;

const fragmentShaderSource = `
precision mediump float;
varying float v_alpha;
varying float v_layer;
varying float v_twinkle;
varying float v_shape;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float dist = length(uv) * 2.0;
  float core = 1.0 - smoothstep(0.0, 0.42, dist);
  float soft_disk = max(core, (1.0 - smoothstep(0.18, 1.0, dist)) * 0.58);
  float halo = (1.0 - smoothstep(0.0, 1.0, dist)) * 0.28;
  float horizontal = (1.0 - smoothstep(0.0, 0.075, abs(uv.y))) * (1.0 - smoothstep(0.0, 0.48, abs(uv.x)));
  float vertical = (1.0 - smoothstep(0.0, 0.075, abs(uv.x))) * (1.0 - smoothstep(0.0, 0.48, abs(uv.y)));
  float sparkle = max(horizontal, vertical) * (1.0 - smoothstep(0.0, 0.86, dist));
  float crystal = mix(max(soft_disk, halo), max(soft_disk * 0.62, sparkle), v_shape);
  float alpha = crystal * v_alpha * v_twinkle * 0.78;

  vec3 teal_edge = vec3(0.05, 0.43, 0.46);
  vec3 ice_blue = vec3(0.62, 0.86, 0.96);
  vec3 snow_white = vec3(1.0, 1.0, 1.0);
  vec3 body = mix(ice_blue, snow_white, 0.42 + v_layer * 0.58);
  vec3 color = mix(teal_edge, body, clamp(core * 1.25 + sparkle * 0.55, 0.0, 1.0));
  gl_FragColor = vec4(color, alpha);
}
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Desktop snow layer главной: один WebGL-canvas, без DOM-частиц и React re-render на pointermove.
 * Видимость на светлой карточке обеспечивает холодный teal-ободок частиц, на тёмном видео — белое ядро.
 */
export function HeroSnowfall() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: coarsePointer ? "low-power" : "high-performance",
      premultipliedAlpha: false,
      stencil: false,
    });
    if (!gl) {
      root.classList.add(styles.noWebgl);
      return;
    }

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    const program = gl.createProgram();
    if (!vertexShader || !fragmentShader || !program) {
      root.classList.add(styles.noWebgl);
      return;
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      root.classList.add(styles.noWebgl);
      return;
    }

    const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
    const particleCount = connection?.saveData ? 90 : lowPower ? 170 : 280;
    const seeds = new Float32Array(particleCount * 4);
    const motion = new Float32Array(particleCount * 4);

    for (let index = 0; index < particleCount; index += 1) {
      const seedOffset = index * 4;
      const layerRandom = Math.random();
      const foreground = index % 11 === 0;
      seeds[seedOffset] = Math.random();
      seeds[seedOffset + 1] = Math.random();
      seeds[seedOffset + 2] = foreground ? 0.82 + Math.random() * 0.18 : Math.random();
      seeds[seedOffset + 3] = foreground ? 0.86 + Math.random() * 0.14 : Math.pow(layerRandom, 0.58);
      motion[seedOffset] = Math.random();
      motion[seedOffset + 1] = Math.random();
      motion[seedOffset + 2] = Math.random() * Math.PI * 2;
      motion[seedOffset + 3] = Math.random();
    }

    const seedBuffer = gl.createBuffer();
    const motionBuffer = gl.createBuffer();
    const seedLocation = gl.getAttribLocation(program, "a_seed");
    const motionLocation = gl.getAttribLocation(program, "a_motion");
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
    const timeLocation = gl.getUniformLocation(program, "u_time");
    const pixelRatioLocation = gl.getUniformLocation(program, "u_pixel_ratio");
    const pointerLocation = gl.getUniformLocation(program, "u_pointer");
    const pointerPosLocation = gl.getUniformLocation(program, "u_pointer_pos");
    const pointerActiveLocation = gl.getUniformLocation(program, "u_pointer_active");
    const gustLocation = gl.getUniformLocation(program, "u_gust");

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(seedLocation);
    gl.vertexAttribPointer(seedLocation, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, motionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, motion, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(motionLocation);
    gl.vertexAttribPointer(motionLocation, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let pixelRatio = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.25 : 1.5);
    let qualityScale = lowPower ? 0.82 : 1;
    let animationFrame: number | null = null;
    let inView = true;
    let targetX = 0;
    let targetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let pointerPosX = 0;
    let pointerPosY = 0;
    let targetPosX = 0;
    let targetPosY = 0;
    let pointerActive = 0;
    let targetActive = 0;
    let lastFrame = 0;
    let slowFrames = 0;
    const startedAt = performance.now();

    const resize = () => {
      const width = Math.max(1, root.clientWidth);
      const height = Math.max(1, root.clientHeight);
      const ratio = pixelRatio * qualityScale;
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (resolutionLocation) gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      if (pixelRatioLocation) gl.uniform1f(pixelRatioLocation, ratio);
    };

    const render = (now: number) => {
      const time = (now - startedAt) / 1000;
      const delta = now - lastFrame;
      lastFrame = now;

      if (!reducedMotion && delta > 26 && now - startedAt > 2200) {
        slowFrames += 1;
        if (slowFrames > 72 && qualityScale > 0.68) {
          qualityScale *= 0.82;
          slowFrames = 0;
          resize();
        }
      } else if (delta < 24) {
        slowFrames = Math.max(0, slowFrames - 2);
      }

      pointerX += (targetX - pointerX) * 0.055;
      pointerY += (targetY - pointerY) * 0.055;
      pointerPosX += (targetPosX - pointerPosX) * 0.11;
      pointerPosY += (targetPosY - pointerPosY) * 0.11;
      pointerActive += (targetActive - pointerActive) * 0.08;
      const gust = Math.max(0, 0.42 + Math.sin(time * 0.43) * 0.28 + Math.sin(time * 0.91 + 1.7) * 0.2);

      gl.clear(gl.COLOR_BUFFER_BIT);
      if (timeLocation) gl.uniform1f(timeLocation, time);
      if (pointerLocation) gl.uniform2f(pointerLocation, pointerX, pointerY);
      if (pointerPosLocation) gl.uniform2f(pointerPosLocation, pointerPosX * pixelRatio * qualityScale, pointerPosY * pixelRatio * qualityScale);
      if (pointerActiveLocation) gl.uniform1f(pointerActiveLocation, pointerActive);
      if (gustLocation) gl.uniform1f(gustLocation, gust);
      gl.drawArrays(gl.POINTS, 0, particleCount);
    };

    const frame = (now: number) => {
      animationFrame = null;
      if (!inView || document.hidden) return;
      render(now);
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (animationFrame === null) animationFrame = window.requestAnimationFrame(frame);
    };

    const handlePointerMove = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      targetPosX = event.clientX - rect.left;
      targetPosY = event.clientY - rect.top;
      targetActive = 1;
      root.style.setProperty("--hero-snow-x", `${targetPosX}px`);
      root.style.setProperty("--hero-snow-y", `${targetPosY}px`);
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
      targetActive = 0;
      root.style.setProperty("--hero-snow-x", "50%");
      root.style.setProperty("--hero-snow-y", "38%");
    };

    const handlePointerEnd = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") targetActive = 0;
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion) render(performance.now());
    });
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true;
      if (inView && !reducedMotion) start();
    }, { rootMargin: "120px" });
    const handleVisibility = () => {
      if (!document.hidden && inView && !reducedMotion) start();
    };

    resize();
    resizeObserver.observe(root);
    intersectionObserver.observe(root);
    document.addEventListener("visibilitychange", handleVisibility);
    const host = root.parentElement ?? root;
    host.addEventListener("pointermove", handlePointerMove, { passive: true });
    host.addEventListener("pointerleave", handlePointerLeave);
    host.addEventListener("pointerup", handlePointerEnd, { passive: true });
    host.addEventListener("pointercancel", handlePointerEnd, { passive: true });
    handlePointerLeave();

    if (reducedMotion) render(performance.now());
    else start();

    return () => {
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      host.removeEventListener("pointermove", handlePointerMove);
      host.removeEventListener("pointerleave", handlePointerLeave);
      host.removeEventListener("pointerup", handlePointerEnd);
      host.removeEventListener("pointercancel", handlePointerEnd);
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      gl.deleteBuffer(seedBuffer);
      gl.deleteBuffer(motionBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.root} aria-hidden="true">
      <div className={styles.frost} />
      <div className={styles.beam} />
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
