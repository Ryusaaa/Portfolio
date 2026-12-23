"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";

export interface LiquidDragItem {
  title: string;
  image?: string;
  background?: string;
  color?: string;
  imageScale?: number;
  alt?: string;
  subtitle?: string;
  badge?: string;
}

export interface LiquidDragProps {
  items: LiquidDragItem[];
  activeIndex?: number;
  showArrows?: boolean;
  loop?: boolean;
  duration?: number;
  dragSensitivity?: number;
  distortion?: number;
  dispersion?: number;
  shine?: number;
  titleSize?: number;
  imageSize?: number;
  rotateImages?: boolean;
  fontFamily?: string;
  fontWeight?: number;
  maxDpr?: number;
  onIndexChange?: (index: number) => void;
  onSettledChange?: (settled: boolean) => void;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

const MAX_TEX_WIDTH = 1280;
const MAX_TEX_HEIGHT = 720;

const VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision mediump float;

uniform sampler2D uCurrent;
uniform sampler2D uTarget;
uniform float uProgress;
uniform float uDirection;
uniform vec2 uPointer;
uniform float uVelocity;
uniform float uDistortion;
uniform float uDispersion;
uniform float uShine;
uniform vec2 uResolution;

in vec2 vUv;
out vec4 outColor;

const float PI = 3.14159265359;

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float p = clamp(uProgress, 0.0, 1.0);

  if (p <= 0.0001) {
    outColor = texture(uCurrent, uv);
    return;
  }
  if (p >= 0.9999) {
    outColor = texture(uTarget, uv);
    return;
  }

  float intensity = sin(p * PI);
  float dir = uDirection >= 0.0 ? 1.0 : -1.0;

  // Meniscus sweep across X according to direction
  float sweep = dir > 0.0 ? (1.0 - p) : p;
  float py = clamp(uPointer.y, 0.0, 1.0);
  float dy = uv.y - py;
  float bulge = exp(-dy * dy * 7.0) * 0.09 * intensity * dir;
  float wave =
    sin(uv.y * 7.5 + p * 6.28318) * 0.032 * intensity +
    cos(uv.y * 13.0 - p * 9.0) * 0.014 * intensity;

  float boundary = mix(-0.18, 1.18, sweep) + bulge + wave;
  float signedDist = dir > 0.0 ? (uv.x - boundary) : (boundary - uv.x);

  // Fast-path outside liquid meniscus: single texture lookup
  if (abs(signedDist) > 0.15) {
    outColor = signedDist > 0.0 ? texture(uTarget, uv) : texture(uCurrent, uv);
    return;
  }

  float band = exp(-abs(signedDist) * 7.5) * intensity;
  float velBoost = 1.0 + min(abs(uVelocity) * 0.25, 0.8);

  // Glass-like UV refraction
  vec2 refractVec = vec2(
    -dir * band * 0.085 * uDistortion * velBoost,
    sin(uv.y * 10.0 + p * 5.0) * band * 0.028 * uDistortion
  );

  vec2 uvCurr = clamp(uv + refractVec * (1.0 - p * 0.35), 0.001, 0.999);
  vec2 uvTarg = clamp(uv - refractVec * (0.35 + p * 0.65), 0.001, 0.999);

  // Chromatic dispersion along moving liquid edge
  float disp = band * 0.016 * uDispersion * velBoost;
  vec2 dispOffset = vec2(disp * dir, disp * 0.35);

  vec4 currCol = vec4(
    texture(uCurrent, clamp(uvCurr + dispOffset, 0.001, 0.999)).r,
    texture(uCurrent, uvCurr).g,
    texture(uCurrent, clamp(uvCurr - dispOffset, 0.001, 0.999)).b,
    1.0
  );

  vec4 targCol = vec4(
    texture(uTarget, clamp(uvTarg + dispOffset, 0.001, 0.999)).r,
    texture(uTarget, uvTarg).g,
    texture(uTarget, clamp(uvTarg - dispOffset, 0.001, 0.999)).b,
    1.0
  );

  float mask = smoothstep(-0.045, 0.045, signedDist);
  vec3 color = mix(currCol.rgb, targCol.rgb, mask);

  // Specular rim shine along meniscus crest
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float crest = exp(-abs(signedDist) * 28.0) * intensity;
  float sheen = crest * (0.32 + 0.18 * sin(uv.y * 8.0 * aspect + p * 4.0)) * uShine;
  color = clamp(color + vec3(0.88, 0.95, 0.72) * sheen, 0.0, 1.0);

  outColor = vec4(color, 1.0);
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function linkProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  gl.deleteProgram(program);
  return null;
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6 && clean.length !== 3) return true;
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luma < 0.5;
}

function wrapIndex(index: number, length: number, loop: boolean): number {
  if (length <= 0) return 0;
  if (loop) return ((index % length) + length) % length;
  return Math.max(0, Math.min(length - 1, index));
}

function bakeSlideCanvas(
  canvas: HTMLCanvasElement,
  item: LiquidDragItem,
  loadedImage: HTMLImageElement | undefined,
  width: number,
  height: number,
  texDpr: number,
  options: {
    titleSize: number;
    imageSize: number;
    rotateImages: boolean;
    fontFamily: string;
    fontWeight: number;
    slideProgressAngle: number;
  }
) {
  const pxW = Math.max(2, Math.round(width * texDpr));
  const pxH = Math.max(2, Math.round(height * texDpr));
  if (canvas.width !== pxW || canvas.height !== pxH) {
    canvas.width = pxW;
    canvas.height = pxH;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.scale(texDpr, texDpr);

  const bg = item.background ?? "#050505";
  const fg = item.color ?? "#d9d3c4";
  const dark = isDarkHex(bg);

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural archive grid lines
  ctx.strokeStyle = dark ? "rgba(255, 255, 255, 0.035)" : "rgba(20, 24, 19, 0.055)";
  ctx.lineWidth = 1;
  const cols = 7;
  for (let i = 1; i < cols; i++) {
    const x = Math.round((width / cols) * i) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // Title rendered near top/center-upper band
  const titleText = item.title.toUpperCase();
  const maxTitleWidth = width * 0.86;
  let fontSize = Math.max(24, Math.min(72, width * 0.068)) * options.titleSize;
  ctx.font = `${options.fontWeight} ${fontSize}px ${options.fontFamily}`;
  const measured = ctx.measureText(titleText).width;
  if (measured > maxTitleWidth && measured > 0) {
    fontSize = fontSize * (maxTitleWidth / measured);
    ctx.font = `${options.fontWeight} ${Math.max(18, fontSize)}px ${options.fontFamily}`;
  }

  const titleY = Math.max(36, height * 0.13);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(titleText, width / 2, titleY, maxTitleWidth);

  if (item.subtitle) {
    ctx.font = `500 11px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = dark ? "rgba(183, 209, 46, 0.85)" : "rgba(76, 102, 32, 0.9)";
    ctx.fillText(item.subtitle.toUpperCase(), width / 2, titleY + fontSize * 0.65 + 10);
  }

  // Framed project preview area
  const scaleFactor = options.imageSize * (item.imageScale ?? 1);
  const frameW = Math.min(width * 0.72, width * 0.64 * scaleFactor);
  const frameH = Math.min(height * 0.6, height * 0.56 * scaleFactor);
  const frameX = -frameW / 2;
  const frameY = -frameH / 2;
  const centerY = height * 0.54;

  ctx.save();
  ctx.translate(width / 2, centerY);
  if (options.rotateImages) {
    ctx.rotate(options.slideProgressAngle);
  }

  // Frame surface
  ctx.fillStyle = dark ? "#0e130f" : "#dcd6c9";
  ctx.fillRect(frameX, frameY, frameW, frameH);

  if (loadedImage && loadedImage.naturalWidth > 0 && loadedImage.naturalHeight > 0) {
    const imgAspect = loadedImage.naturalWidth / loadedImage.naturalHeight;
    const boxAspect = frameW / frameH;
    let drawW = frameW;
    let drawH = frameH;
    let drawX = frameX;
    let drawY = frameY;

    if (imgAspect > boxAspect) {
      drawH = frameH;
      drawW = frameH * imgAspect;
      drawX = frameX - (drawW - frameW) / 2;
    } else {
      drawW = frameW;
      drawH = frameW / imgAspect;
      drawY = frameY - (drawH - frameH) / 2;
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(frameX, frameY, frameW, frameH);
    ctx.clip();
    ctx.drawImage(loadedImage, drawX, drawY, drawW, drawH);

    // Subtle bottom vignette for frame edge contrast
    const grad = ctx.createLinearGradient(0, frameY + frameH * 0.6, 0, frameY + frameH);
    grad.addColorStop(0, "rgba(5, 5, 5, 0)");
    grad.addColorStop(1, "rgba(5, 5, 5, 0.35)");
    ctx.fillStyle = grad;
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.restore();
  } else {
    ctx.fillStyle = dark ? "rgba(183, 209, 46, 0.08)" : "rgba(76, 102, 32, 0.08)";
    ctx.fillRect(frameX, frameY, frameW, frameH);
    if (item.badge) {
      ctx.font = `700 ${Math.round(frameH * 0.24)}px ${options.fontFamily}`;
      ctx.fillStyle = dark ? "rgba(183, 209, 46, 0.16)" : "rgba(76, 102, 32, 0.16)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.badge, 0, 0);
    }
  }

  ctx.strokeStyle = dark ? "rgba(183, 209, 46, 0.55)" : "rgba(76, 102, 32, 0.55)";
  ctx.lineWidth = 1.25;
  ctx.strokeRect(frameX + 0.5, frameY + 0.5, frameW - 1, frameH - 1);

  ctx.restore();
  ctx.restore();
}

export function LiquidDrag({
  items,
  activeIndex: externalIndex,
  showArrows = true,
  loop = true,
  duration = 1.15,
  dragSensitivity = 1,
  distortion = 1,
  dispersion = 1,
  shine = 1,
  titleSize = 1,
  imageSize = 1,
  rotateImages = false,
  fontFamily = "Clash Display, Helvetica Neue, Arial, sans-serif",
  fontWeight = 700,
  maxDpr = 1.5,
  onIndexChange,
  onSettledChange,
  ariaLabel = "Project carousel",
  className = "",
  style,
}: LiquidDragProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [displayIndex, setDisplayIndex] = useState(() =>
    wrapIndex(externalIndex ?? 0, items.length, loop)
  );
  const [useFallback, setUseFallback] = useState(false);

  const onIndexChangeRef = useRef(onIndexChange);
  onIndexChangeRef.current = onIndexChange;
  const onSettledChangeRef = useRef(onSettledChange);
  onSettledChangeRef.current = onSettledChange;

  const propsRef = useRef({
    items,
    loop,
    duration,
    dragSensitivity,
    distortion,
    dispersion,
    shine,
    titleSize,
    imageSize,
    rotateImages,
    fontFamily,
    fontWeight,
    maxDpr,
  });
  propsRef.current = {
    items,
    loop,
    duration,
    dragSensitivity,
    distortion,
    dispersion,
    shine,
    titleSize,
    imageSize,
    rotateImages,
    fontFamily,
    fontWeight,
    maxDpr,
  };

  const animRef = useRef({
    currentIndex: wrapIndex(externalIndex ?? 0, items.length, loop),
    targetIndex: wrapIndex(externalIndex ?? 0, items.length, loop),
    progress: 0,
    dragTargetProgress: 0,
    direction: 1,
    isDragging: false,
    isAnimating: false,
    animFromDrag: false,
    pointerId: -1,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    lastFrameTime: 0,
    pointerY: 0.5,
    dragTargetPointerY: 0.5,
    velocity: 0,
    animStartTime: 0,
    animFromProgress: 0,
    animToProgress: 0,
    commitOnEnd: false,
    settled: true,
    width: 800,
    height: 500,
    dpr: 1,
  });

  const glStateRef = useRef<{
    ensureSlideBaked: (idx: number) => void;
    invalidateAndWarm: () => void;
    warmNeighbors: () => void;
    requestRender: () => void;
  } | null>(null);

  const emitSettled = useCallback((settled: boolean) => {
    if (animRef.current.settled !== settled) {
      animRef.current.settled = settled;
      onSettledChangeRef.current?.(settled);
    }
  }, []);

  const stepToIndex = useCallback(
    (nextRaw: number, dirHint?: number) => {
      const len = propsRef.current.items.length;
      if (len <= 1) return;
      const st = animRef.current;
      const next = wrapIndex(nextRaw, len, propsRef.current.loop);
      if (next === st.currentIndex && !st.isAnimating && !st.isDragging) return;

      if (st.isAnimating && st.commitOnEnd) {
        st.currentIndex = st.targetIndex;
        setDisplayIndex(st.currentIndex);
      }

      const dir =
        dirHint !== undefined
          ? dirHint
          : next > st.currentIndex
            ? 1
            : -1;

      if (useFallback) {
        st.currentIndex = next;
        st.targetIndex = next;
        st.progress = 0;
        st.isAnimating = false;
        setDisplayIndex(next);
        onIndexChangeRef.current?.(next);
        emitSettled(true);
        return;
      }

      st.targetIndex = next;
      st.direction = dir;
      st.progress = 0.001;
      st.dragTargetProgress = 0.001;
      st.isAnimating = true;
      st.animFromDrag = false;
      st.animStartTime = performance.now();
      st.animFromProgress = 0.001;
      st.animToProgress = 1;
      st.commitOnEnd = true;
      emitSettled(false);
      glStateRef.current?.ensureSlideBaked(next);
      glStateRef.current?.requestRender();
    },
    [emitSettled, useFallback]
  );

  // Sync external activeIndex changes
  useEffect(() => {
    if (externalIndex === undefined) return;
    const clamped = wrapIndex(externalIndex, items.length, loop);
    const st = animRef.current;
    if (st.isDragging) return;
    if (clamped !== st.currentIndex && !(st.isAnimating && st.targetIndex === clamped)) {
      stepToIndex(clamped);
    }
  }, [externalIndex, items.length, loop, stepToIndex]);

  // Reset if items array shrinks below current index & refresh stale textures
  useEffect(() => {
    const st = animRef.current;
    const safe = wrapIndex(st.currentIndex, items.length, loop);
    if (safe !== st.currentIndex) {
      st.currentIndex = safe;
      st.targetIndex = safe;
      st.progress = 0;
      st.isAnimating = false;
      setDisplayIndex(safe);
      emitSettled(true);
    }
    glStateRef.current?.invalidateAndWarm();
    glStateRef.current?.requestRender();
  }, [items, loop, emitSettled]);

  // WebGL2 setup & render loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

    const gl = reduceMotion
      ? null
      : canvas.getContext("webgl2", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          preserveDrawingBuffer: false,
        });

    if (!gl) {
      setUseFallback(true);
      return;
    }
    setUseFallback(false);

    const program = linkProgram(gl);
    if (!program) {
      setUseFallback(true);
      return;
    }

    const uniforms = {
      uCurrent: gl.getUniformLocation(program, "uCurrent"),
      uTarget: gl.getUniformLocation(program, "uTarget"),
      uProgress: gl.getUniformLocation(program, "uProgress"),
      uDirection: gl.getUniformLocation(program, "uDirection"),
      uPointer: gl.getUniformLocation(program, "uPointer"),
      uVelocity: gl.getUniformLocation(program, "uVelocity"),
      uDistortion: gl.getUniformLocation(program, "uDistortion"),
      uDispersion: gl.getUniformLocation(program, "uDispersion"),
      uShine: gl.getUniformLocation(program, "uShine"),
      uResolution: gl.getUniformLocation(program, "uResolution"),
    };

    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    let alive = true;
    let inView = true;
    let rafId = 0;
    let idleId: number | null = null;
    let idleFallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;

    // Single shared offscreen canvas for baking textures sequentially
    const sharedOffscreen = document.createElement("canvas");
    const loadedImages = new Map<string, HTMLImageElement>();
    const loadingSrcs = new Set<string>();
    const textures: (WebGLTexture | null)[] = [];
    const slideVersion = new Map<number, number>();
    let bakedVersion = 1;

    const ensureTextureCount = (count: number) => {
      while (textures.length < count) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([5, 5, 5, 255]));
        textures.push(tex);
      }
    };

    const requestImageLoad = (src: string) => {
      if (loadedImages.has(src) || loadingSrcs.has(src)) return;
      loadingSrcs.add(src);
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => {
        if (!alive) return;
        void (img.decode ? img.decode().catch(() => undefined) : Promise.resolve()).then(() => {
          if (!alive) return;
          loadingSrcs.delete(src);
          loadedImages.set(src, img);

          const p = propsRef.current;
          const st = animRef.current;
          let touchesVisible = false;

          for (let i = 0; i < p.items.length; i++) {
            if (p.items[i].image === src) {
              slideVersion.delete(i);
              if (i === st.currentIndex || i === st.targetIndex) {
                ensureSlideBaked(i);
                touchesVisible = true;
              }
            }
          }
          if (touchesVisible) {
            requestRender();
          }
        });
      };
      img.onerror = () => {
        loadingSrcs.delete(src);
      };
      img.src = src;
    };

    const ensureSlideBaked = (idx: number) => {
      const p = propsRef.current;
      const item = p.items[idx];
      if (!item) return;
      ensureTextureCount(p.items.length);

      if (item.image && !loadedImages.has(item.image)) {
        requestImageLoad(item.image);
      }

      if (slideVersion.get(idx) === bakedVersion) return;
      slideVersion.set(idx, bakedVersion);

      const st = animRef.current;
      const rawW = st.width * st.dpr;
      const rawH = st.height * st.dpr;
      const capScale = Math.min(1, MAX_TEX_WIDTH / Math.max(1, rawW), MAX_TEX_HEIGHT / Math.max(1, rawH));
      const texDpr = st.dpr * capScale;

      const angle = p.rotateImages ? ((idx % 2 === 0 ? -1 : 1) * 0.025) : 0;
      bakeSlideCanvas(
        sharedOffscreen,
        item,
        item.image ? loadedImages.get(item.image) : undefined,
        st.width,
        st.height,
        texDpr,
        {
          titleSize: p.titleSize,
          imageSize: p.imageSize,
          rotateImages: p.rotateImages,
          fontFamily: p.fontFamily,
          fontWeight: p.fontWeight,
          slideProgressAngle: angle,
        }
      );

      const tex = textures[idx];
      if (tex) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sharedOffscreen);
      }
    };

    const clearWarmSchedule = () => {
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (idleFallbackTimer !== null) {
        clearTimeout(idleFallbackTimer);
        idleFallbackTimer = null;
      }
    };

    const warmNeighbors = () => {
      clearWarmSchedule();
      const len = propsRef.current.items.length;
      if (len <= 1) return;

      const run = () => {
        if (!alive) return;
        const st = animRef.current;
        const lp = propsRef.current.loop;
        const nextIdx = wrapIndex(st.currentIndex + 1, len, lp);
        const prevIdx = wrapIndex(st.currentIndex - 1, len, lp);
        ensureSlideBaked(nextIdx);
        ensureSlideBaked(prevIdx);
      };

      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(run, { timeout: 250 });
      } else {
        idleFallbackTimer = setTimeout(run, 80);
      }
    };

    const invalidateAndWarm = () => {
      bakedVersion += 1;
      const st = animRef.current;
      ensureSlideBaked(st.currentIndex);
      if (st.targetIndex !== st.currentIndex) {
        ensureSlideBaked(st.targetIndex);
      }
      warmNeighbors();
    };

    const updateSize = (force = false) => {
      const st = animRef.current;
      const width = Math.max(2, Math.round(container.clientWidth));
      const height = Math.max(2, Math.round(container.clientHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, propsRef.current.maxDpr);

      if (!force && width === st.width && height === st.height && dpr === st.dpr) {
        return false;
      }

      st.width = width;
      st.height = height;
      st.dpr = dpr;
      canvas.width = Math.max(2, Math.round(width * dpr));
      canvas.height = Math.max(2, Math.round(height * dpr));
      invalidateAndWarm();
      return true;
    };

    const draw = (now: number) => {
      rafId = 0;
      if (!alive || !inView || document.hidden) return;

      const st = animRef.current;
      const p = propsRef.current;
      const dt = st.lastFrameTime > 0 ? Math.min(0.05, Math.max(0.001, (now - st.lastFrameTime) / 1000)) : 1 / 60;
      st.lastFrameTime = now;

      if (st.isDragging) {
        const damp = 1 - Math.exp(-dt * 12);
        st.progress += (st.dragTargetProgress - st.progress) * damp;
        st.pointerY += (st.dragTargetPointerY - st.pointerY) * damp;
        st.velocity *= Math.exp(-dt * 6);
      } else if (st.isAnimating) {
        const elapsed = (now - st.animStartTime) / 1000;
        const baseDur = Math.max(0.25, p.duration);
        const dur = st.animFromDrag
          ? Math.max(0.55, baseDur * Math.max(0.55, Math.abs(st.animToProgress - st.animFromProgress)))
          : baseDur;
        const t = Math.min(1, elapsed / dur);
        const eased = st.animFromDrag
          ? 1 - Math.pow(1 - t, 2.5)
          : t < 0.5
            ? 4 * t * t * t
            : 1 - Math.pow(-2 * t + 2, 3) / 2;
        st.progress = st.animFromProgress + (st.animToProgress - st.animFromProgress) * eased;

        if (t >= 1) {
          st.isAnimating = false;
          st.animFromDrag = false;
          if (st.commitOnEnd) {
            st.currentIndex = st.targetIndex;
            setDisplayIndex(st.currentIndex);
            onIndexChangeRef.current?.(st.currentIndex);
          }
          st.progress = 0;
          st.dragTargetProgress = 0;
          st.velocity = 0;
          st.commitOnEnd = false;
          emitSettled(true);
          warmNeighbors();
        }
      }

      if (p.items.length === 0) return;

      ensureSlideBaked(st.currentIndex);
      if (st.targetIndex !== st.currentIndex) {
        ensureSlideBaked(st.targetIndex);
      }

      const currTex = textures[st.currentIndex] ?? textures[0];
      const targTex = textures[st.targetIndex] ?? currTex;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, currTex);
      gl.uniform1i(uniforms.uCurrent, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, targTex);
      gl.uniform1i(uniforms.uTarget, 1);

      gl.uniform1f(uniforms.uProgress, st.progress);
      gl.uniform1f(uniforms.uDirection, st.direction);
      gl.uniform2f(uniforms.uPointer, 0.5, st.pointerY);
      gl.uniform1f(uniforms.uVelocity, st.velocity);
      gl.uniform1f(uniforms.uDistortion, p.distortion);
      gl.uniform1f(uniforms.uDispersion, p.dispersion);
      gl.uniform1f(uniforms.uShine, p.shine);
      gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);

      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);

      if (st.isAnimating || st.isDragging) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const requestRender = () => {
      if (!rafId && alive && inView && !document.hidden) {
        rafId = requestAnimationFrame(draw);
      }
    };

    glStateRef.current = { ensureSlideBaked, invalidateAndWarm, warmNeighbors, requestRender };

    updateSize(true);
    requestRender();

    const ro = new ResizeObserver(() => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = null;
        if (!alive) return;
        if (updateSize(false)) {
          requestRender();
        }
      }, 120);
    });
    ro.observe(container);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true;
          if (inView) requestRender();
        },
        { threshold: 0.01 }
      );
      io.observe(container);
    }

    const onVisibility = () => {
      if (!document.hidden && inView) requestRender();
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!alive) return;
        invalidateAndWarm();
        requestRender();
      });
    }

    return () => {
      alive = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeTimer) clearTimeout(resizeTimer);
      clearWarmSchedule();
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      glStateRef.current = null;
      textures.forEach((t) => t && gl.deleteTexture(t));
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [emitSettled]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (items.length <= 1) return;
    if ((e.target as HTMLElement | null)?.closest("button, a")) return;

    const st = animRef.current;
    const rect = e.currentTarget.getBoundingClientRect();
    if (st.isAnimating && st.commitOnEnd) {
      st.currentIndex = st.targetIndex;
      setDisplayIndex(st.currentIndex);
      onIndexChangeRef.current?.(st.currentIndex);
    }

    st.isAnimating = false;
    st.animFromDrag = false;
    st.isDragging = true;
    st.pointerId = e.pointerId;
    st.startX = e.clientX;
    st.lastX = e.clientX;
    st.lastTime = performance.now();
    st.lastFrameTime = st.lastTime;
    st.velocity = 0;
    st.progress = 0;
    st.dragTargetProgress = 0;
    const py = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;
    st.pointerY = py;
    st.dragTargetPointerY = py;

    e.currentTarget.setPointerCapture?.(e.pointerId);
    emitSettled(false);
    glStateRef.current?.requestRender();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = animRef.current;
    if (!st.isDragging || e.pointerId !== st.pointerId) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const now = performance.now();
    const dt = Math.max(1, now - st.lastTime);
    const dxStep = e.clientX - st.lastX;
    st.velocity = (dxStep / dt) * 1.4;
    st.lastX = e.clientX;
    st.lastTime = now;
    st.dragTargetPointerY = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;

    const totalDx = e.clientX - st.startX;
    const dir = totalDx <= 0 ? 1 : -1;
    const nextCandidate = st.currentIndex + dir;
    const canMove = loop || (nextCandidate >= 0 && nextCandidate < items.length);

    const width = Math.max(180, st.width);
    const rawProgress = (Math.abs(totalDx) / (width * 0.55)) * dragSensitivity;

    if (canMove) {
      const nextIdx = wrapIndex(nextCandidate, items.length, loop);
      if (st.targetIndex !== nextIdx) {
        st.targetIndex = nextIdx;
        glStateRef.current?.ensureSlideBaked(nextIdx);
      }
      st.direction = dir;
      st.dragTargetProgress = Math.min(0.98, rawProgress);
    } else {
      st.direction = dir;
      st.targetIndex = st.currentIndex;
      st.dragTargetProgress = Math.min(0.18, rawProgress * 0.25);
    }

    glStateRef.current?.requestRender();
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = animRef.current;
    if (!st.isDragging || e.pointerId !== st.pointerId) return;
    st.isDragging = false;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore if already released */
    }

    const canCommit =
      st.targetIndex !== st.currentIndex &&
      (st.dragTargetProgress > 0.22 || st.progress > 0.22 || Math.abs(st.velocity) > 0.55);

    if (useFallback) {
      if (canCommit) {
        st.currentIndex = st.targetIndex;
        setDisplayIndex(st.currentIndex);
        onIndexChangeRef.current?.(st.currentIndex);
      }
      st.progress = 0;
      st.dragTargetProgress = 0;
      emitSettled(true);
      return;
    }

    st.isAnimating = true;
    st.animFromDrag = true;
    st.animStartTime = performance.now();
    st.animFromProgress = st.progress;
    st.animToProgress = canCommit ? 1 : 0;
    st.commitOnEnd = canCommit;
    glStateRef.current?.requestRender();
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (items.length <= 1) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepToIndex(animRef.current.currentIndex + 1, 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepToIndex(animRef.current.currentIndex - 1, -1);
    }
  };

  const activeItem = items[displayIndex] ?? items[0];

  return (
    <div
      ref={containerRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      style={{ touchAction: "pan-y", ...style }}
      className={`relative select-none overflow-hidden cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-midnight-500 ${className}`}
    >
      {!useFallback ? (
        <canvas ref={canvasRef} className="block w-full h-full" />
      ) : (
        activeItem && (
          <div
            className="w-full h-full flex flex-col items-center justify-center px-6 py-8 relative"
            style={{
              backgroundColor: activeItem.background ?? "#050505",
              color: activeItem.color ?? "#d9d3c4",
            }}
          >
            <h2
              className="font-display uppercase tracking-tight text-2xl sm:text-3xl md:text-5xl text-center mb-4"
              style={{ fontWeight }}
            >
              {activeItem.title}
            </h2>
            {activeItem.subtitle && (
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-midnight-500 mb-5">
                {activeItem.subtitle}
              </p>
            )}
            <div className="relative w-full max-w-xl aspect-video border border-midnight-500/60 bg-midnight-900 overflow-hidden">
              {activeItem.image ? (
                <Image
                  src={activeItem.image}
                  alt={activeItem.alt ?? activeItem.title}
                  fill
                  quality={75}
                  sizes="(min-width: 768px) 60vw, 90vw"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-display text-4xl font-bold opacity-20">
                  {activeItem.badge ?? activeItem.title}
                </div>
              )}
            </div>
          </div>
        )
      )}

      {showArrows && items.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous project"
            onClick={() => stepToIndex(animRef.current.currentIndex - 1, -1)}
            className="cursor-target absolute left-3 md:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 flex items-center justify-center border border-midnight-700 bg-midnight-950/90 hover:border-midnight-500 hover:text-midnight-500 text-archive-paper font-mono text-base transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-midnight-500"
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next project"
            onClick={() => stepToIndex(animRef.current.currentIndex + 1, 1)}
            className="cursor-target absolute right-3 md:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 flex items-center justify-center border border-midnight-700 bg-midnight-950/90 hover:border-midnight-500 hover:text-midnight-500 text-archive-paper font-mono text-base transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-midnight-500"
          >
            →
          </button>
        </>
      )}
    </div>
  );
}

export default LiquidDrag;
