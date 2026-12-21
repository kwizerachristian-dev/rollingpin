import { useEffect, useRef } from "react";
import * as THREE from "three";
import { prefersReducedMotion } from "@/lib/motion";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// GPU-accelerated subtle rising warm-steam wisps & pointer-reactive couverture glaze specular sheen
const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      v += amp * noise(p);
      p *= 2.04;
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    // Soft upward warm oven steam wisps
    vec2 steamUv = vec2(uv.x * 3.1 + sin(uv.y * 2.5 + uTime * 0.25) * 0.14, uv.y * 2.4 - uTime * 0.18);
    float wisp = fbm(steamUv);
    float wispMask = smoothstep(0.45, 0.92, wisp) * smoothstep(0.0, 0.4, uv.y) * smoothstep(1.0, 0.25, uv.y);

    // Specular crust-gold & couverture glaze highlight responding to pointer position
    vec2 lightPos = mix(vec2(0.68, 0.42), uPointer, 0.55);
    float dist = length((uv - lightPos) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0));
    float glazeSheen = exp(-dist * dist * 5.2) * 0.28;

    vec3 steamColor = vec3(0.98, 0.93, 0.85);   // #FAF6F0 warm flour steam
    vec3 goldGlaze = vec3(0.84, 0.58, 0.30);    // #C68343 cultured butter crust gold

    vec3 col = steamColor * (wispMask * 0.16) + goldGlaze * glazeSheen;
    float alpha = clamp(wispMask * 0.18 + glazeSheen * 0.72, 0.0, 0.42);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Lightweight Three.js GLSL overlay plane capped cleanly at 60fps.
 * Automatically pauses via IntersectionObserver and falls back on reduced-motion / low-power devices.
 */
export function SensoryHeroShader({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined" || prefersReducedMotion()) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
    } catch {
      return; // Clean graceful fallback if WebGL unavailable
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.68, 0.45) },
      uResolution: { value: new THREE.Vector2(el.clientWidth || 1, el.clientHeight || 1) },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const targetPointer = new THREE.Vector2(0.68, 0.45);
    const onResize = () => {
      if (!renderer || !el) return;
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h, false);
      uniforms.uResolution.value.set(w, h);
    };
    onResize();

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPointer.set(
        (e.clientX - rect.left) / rect.width,
        1.0 - (e.clientY - rect.top) / rect.height,
      );
    };

    let visible = true;
    const observer =
      typeof window.IntersectionObserver === "function"
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting);
            },
            { threshold: 0.05 },
          )
        : null;
    observer?.observe(el);

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    let lastFrame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!visible || !renderer || now - lastFrame < 16.2) return; // strict <= 60fps cap
      lastFrame = now;
      uniforms.uTime.value = (now - start) * 0.001;
      uniforms.uPointer.value.lerp(targetPointer, 0.04);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentElement === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[2] ${className}`}
    />
  );
}
