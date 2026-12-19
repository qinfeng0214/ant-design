import { useEffect, useMemo, useState } from 'react';

/**
 * 液态玻璃折射滤镜（以 Chrome 为准）。
 *
 * 原理：canvas 按圆角矩形 SDF（有向距离场）生成位移贴图——中心中性灰
 * （不位移），越靠近边缘位移越强、方向沿边缘法线；贴图喂给 SVG
 * feDisplacementMap，再通过 backdrop-filter: url(#lg-refraction) 作用到
 * 元素背后的内容上，形成边缘弯折的透镜折射。红/蓝两通道用略不同的位移
 * 强度分别采样再合成，得到克制的边缘色散。
 *
 * 贴图按「设计宽高比」生成，再以 preserveAspectRatio="none" 拉伸到元素尺寸。
 * 拉伸会连带缩放贴图里的法线：正方形贴图铺到 8:1 的横条上，两端弯折被
 * 拉平、上下边缘被压扁，看上去像一片横向抹开的色带。因此按三档比例出图，
 * 短边归一化、梯度在各向同性坐标里求：
 * - lg-refraction       常规（约 1:1）：Modal / Dropdown / Popover
 * - lg-refraction-bar   紧凑横条（8:1）：顶栏、导航条
 * - lg-refraction-side  竖向侧栏（1:8）：.sidebar.lg-glass / .lg-glass-vertical
 * 只有元素比例与档位接近时法线才不失真；三档贴图与三个滤镜共用一份模块级
 * 缓存，挂载-卸载-再挂载不重复生成。
 */
export const LG_REFRACTION_FILTER_ID = 'lg-refraction';
export const LG_REFRACTION_BAR_FILTER_ID = 'lg-refraction-bar';
export const LG_REFRACTION_SIDE_FILTER_ID = 'lg-refraction-side';

interface RefractionProfileSpec {
  /** 滤镜 id，glass.css 通过 url(#id) 引用 */
  id: string;
  /** 设计宽高比（width / height），贴图按此比例生成 */
  aspect: number;
  width: number;
  height: number;
  /** 圆角半径（以短边半高为 1） */
  corner: number;
  /** 折射带宽度（以短边半高为 1） */
  band: number;
  /** 相对强度：大面积条带用全强度会拉出色带 */
  scale: number;
}

/**
 * 合成区相对元素外扩比例。位移只向内采样，外扩只为给后续 blur 留背景余量，
 * 顺带保证贴图边缘是中性区；旧版 140% 区域把合成面积放大了近一倍。
 */
const OVERSCAN = 1.2;
/** 元素边缘在贴图坐标里的位置（1 / OVERSCAN） */
const HALF = 1 / OVERSCAN;
/** 色散：红/蓝通道的位移比例差，越小越克制 */
const DISPERSION = 0.94;

/** band / corner 均以「短边半长 = 1」为单位；corner 不要超过 1，否则条带被吃成胶囊 */
const PROFILES: RefractionProfileSpec[] = [
  { id: LG_REFRACTION_FILTER_ID, aspect: 1, width: 192, height: 192, corner: 0.22, band: 0.24, scale: 0.6 },
  { id: LG_REFRACTION_BAR_FILTER_ID, aspect: 8, width: 640, height: 80, corner: 0.28, band: 0.26, scale: 0.38 },
  {
    id: LG_REFRACTION_SIDE_FILTER_ID,
    aspect: 1 / 8,
    width: 80,
    height: 640,
    corner: 0.16,
    band: 0.26,
    scale: 0.34,
  },
];

function roundedBoxSdf(x: number, y: number, halfX: number, halfY: number, radius: number): number {
  const qx = Math.abs(x) - halfX + radius;
  const qy = Math.abs(y) - halfY + radius;
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - radius;
}

function createTexture(spec: RefractionProfileSpec): string | null {
  if (typeof document === 'undefined') return null;
  const { width, height } = spec;
  // 短边半长 = 1 个世界单位，长边按宽高比展开，各向同性（梯度不失真）
  const wide = spec.aspect >= 1;
  const scaleX = wide ? spec.aspect : 1;
  const scaleY = wide ? 1 : 1 / spec.aspect;
  const halfX = scaleX;
  const halfY = scaleY;
  const radius = Math.min(spec.corner, halfX, halfY);
  const eps = 0.01;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(width, height);

  for (let j = 0; j < height; j += 1) {
    const y = (((j / (height - 1)) * 2 - 1) / HALF) * scaleY;
    for (let i = 0; i < width; i += 1) {
      const x = (((i / (width - 1)) * 2 - 1) / HALF) * scaleX;
      const sdf = roundedBoxSdf(x, y, halfX, halfY, radius);
      const gx =
        roundedBoxSdf(x + eps, y, halfX, halfY, radius) -
        roundedBoxSdf(x - eps, y, halfX, halfY, radius);
      const gy =
        roundedBoxSdf(x, y + eps, halfX, halfY, radius) -
        roundedBoxSdf(x, y - eps, halfX, halfY, radius);
      const len = Math.hypot(gx, gy) || 1;
      const nx = gx / len;
      const ny = gy / len;
      // 强度：边缘处最强，向内指数衰减到 0（中心不位移、整体保持清晰）
      const inside = -sdf;
      let m = 0;
      if (inside >= 0) {
        m = Math.exp(-inside / (spec.band * 0.42));
      } else {
        m = Math.exp(inside / 0.03);
      }
      m = Math.min(1, m * 1.15);
      const idx = (j * width + i) * 4;
      // 向内采样：边缘背景被拉向中心放大（Apple 式透镜），而非鱼眼外推
      image.data[idx] = Math.round(128 - nx * m * 127);
      image.data[idx + 1] = Math.round(128 - ny * m * 127);
      image.data[idx + 2] = 128;
      image.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

/** 模块级缓存：三档贴图只生成一次，且任何一档失败则整体回退 */
let cachedTextures: Record<string, string> | null = null;
/** 无 canvas / 取不到 2d 上下文 / toDataURL 抛错：记下来，后续挂载直接回退 */
let textureUnavailable = false;

function readTextures(): Record<string, string> | null {
  if (cachedTextures) return cachedTextures;
  if (textureUnavailable) return null;
  // 服务端没有 canvas：不记失败，留给客户端首帧生成
  if (typeof document === 'undefined') return null;
  const next: Record<string, string> = {};
  for (const spec of PROFILES) {
    const url = createTexture(spec);
    if (!url) {
      textureUnavailable = true;
      return null;
    }
    next[spec.id] = url;
  }
  cachedTextures = next;
  return next;
}

export interface LiquidGlassFilterProps {
  /** 是否启用折射；关闭后浮层退回普通毛玻璃 */
  enabled?: boolean;
  /** 位移强度（像素量级），越大边缘弯折越明显，默认 72；<= 0 视为关闭 */
  strength?: number;
}

export function LiquidGlassFilter({ enabled = true, strength = 72 }: LiquidGlassFilterProps) {
  const amount = Number.isFinite(strength) ? Math.max(0, strength) : 0;
  // 服务端与首次客户端渲染都为 null，避免 SSR 水合不一致
  const [textures, setTextures] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    // 禁用或强度为 0 时不生成贴图：CSS 拿不到 url()，退回普通毛玻璃
    if (!enabled || amount <= 0) return;
    const ready = readTextures();
    if (ready) setTextures(ready);
  }, [enabled, amount]);

  const active = enabled && amount > 0 && Boolean(textures);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    if (!active) {
      root.classList.remove('lg-refraction');
      return undefined;
    }
    root.classList.add('lg-refraction');
    // 卸载或关闭折射时移除，避免滤镜类名与 SVG 定义残留在页面上
    return () => root.classList.remove('lg-refraction');
  }, [active]);

  const defs = useMemo(() => {
    if (!textures) return null;

    return (
      <>
        {PROFILES.map((profile) => {
          const map = `${profile.id}-map`;
          const scale = amount * profile.scale;
          return (
            <filter
              key={profile.id}
              id={profile.id}
              /* 合成区只外扩 10%：位移向内采样，留一点背景余量给 blur 即可，
                 旧版 140% 区域把合成面积放大了近一倍 */
              x="-10%"
              y="-10%"
              width="120%"
              height="120%"
              colorInterpolationFilters="sRGB"
            >
              {/*
                feImage 不写 x/y/width/height：让贴图走滤镜图元的默认区域，
                即铺满上面这个 -10%/120% 的滤镜区域。Chromium 给 feImage
                写百分比尺寸时会按零尺寸的 SVG 视口（本 SVG 是 0×0 的隐藏
                容器）去解析百分比，贴图被算成 0 或错位尺寸，整面折射随之
                错位。默认区域不经过百分比解析，因此稳定铺满滤镜区域。
              */}
              <feImage href={textures[profile.id]} preserveAspectRatio="none" result={map} />
              {/* 红 + 绿：主位移 */}
              <feDisplacementMap
                in="SourceGraphic"
                in2={map}
                scale={scale}
                xChannelSelector="R"
                yChannelSelector="G"
                result={`${profile.id}-rg-disp`}
              />
              <feColorMatrix
                in={`${profile.id}-rg-disp`}
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result={`${profile.id}-rg`}
              />
              {/* 蓝：略弱位移，两路 screen 合成即是色散（少一遍位移 + 少一次 blend） */}
              <feDisplacementMap
                in="SourceGraphic"
                in2={map}
                scale={scale * DISPERSION}
                xChannelSelector="R"
                yChannelSelector="G"
                result={`${profile.id}-b-disp`}
              />
              <feColorMatrix
                in={`${profile.id}-b-disp`}
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result={`${profile.id}-b`}
              />
              <feBlend in={`${profile.id}-rg`} in2={`${profile.id}-b`} mode="screen" />
            </filter>
          );
        })}
      </>
    );
  }, [textures, amount]);

  if (!active || !defs) return null;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
    >
      <defs>{defs}</defs>
    </svg>
  );
}
