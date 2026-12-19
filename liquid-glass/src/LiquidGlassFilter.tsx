import { useEffect, useMemo, useState } from 'react';

/**
 * 液态玻璃折射滤镜（以 Chrome 为准）。
 *
 * 原理：canvas 按圆角矩形 SDF（有向距离场）生成位移贴图——中心中性灰
 * （不位移），越靠近边缘位移越强、方向沿边缘法线；贴图喂给 SVG
 * feDisplacementMap，再通过 backdrop-filter: url(#lg-refraction) 作用到
 * 元素背后的内容上，形成边缘弯折的透镜折射。红/绿/蓝三通道用略不同的
 * 位移强度分别采样再合成，得到边缘色散。
 *
 * 位移贴图只生成一次并以 preserveAspectRatio="none" 拉伸到任意元素尺寸，
 * 因此顶栏、侧边栏、弹窗等不同大小的浮层共用同一张贴图与同一个滤镜。
 */
export const LG_REFRACTION_FILTER_ID = 'lg-refraction';

const MAP_SIZE = 256;
/** 圆角矩形半宽/半高（归一化坐标，贴图边缘留一圈中性区） */
const HALF = 0.94;
const CORNER = 0.22;
/** 折射带宽度：距边缘多远开始弯折（归一化） */
const BAND = 0.22;

function roundedBoxSdf(x: number, y: number): number {
  const qx = Math.abs(x) - HALF + CORNER;
  const qy = Math.abs(y) - HALF + CORNER;
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - CORNER;
}

/** 模块级缓存：挂载-卸载-再挂载（路由切换、StrictMode）不重复生成贴图 */
let cachedMapUrl: string | null = null;

function generateDisplacementMap(): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = MAP_SIZE;
  canvas.height = MAP_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(MAP_SIZE, MAP_SIZE);
  const eps = 2 / MAP_SIZE;
  for (let j = 0; j < MAP_SIZE; j += 1) {
    for (let i = 0; i < MAP_SIZE; i += 1) {
      const x = (i / (MAP_SIZE - 1)) * 2 - 1;
      const y = (j / (MAP_SIZE - 1)) * 2 - 1;
      const sdf = roundedBoxSdf(x, y);
      // 边缘法线（SDF 梯度），指向外侧
      const gx = roundedBoxSdf(x + eps, y) - roundedBoxSdf(x - eps, y);
      const gy = roundedBoxSdf(x, y + eps) - roundedBoxSdf(x, y - eps);
      const len = Math.hypot(gx, gy) || 1;
      const nx = gx / len;
      const ny = gy / len;
      // 强度：边缘处最强，向内按指数衰减；形状外侧迅速归零
      const inside = -sdf;
      let m = 0;
      if (inside >= 0) {
        m = Math.exp(-inside / (BAND * 0.42));
      } else {
        m = Math.exp(inside / 0.03);
      }
      // 透镜剖面：边缘略深（iOS 27 调校），峰值贴在边缘内侧一点
      m = Math.min(1, m * 1.15);
      const idx = (j * MAP_SIZE + i) * 4;
      // 向内采样：边缘背景被拉向中心放大（Apple 式透镜），而非鱼眼外推
      image.data[idx] = Math.round(128 - nx * m * 127);
      image.data[idx + 1] = Math.round(128 - ny * m * 127);
      image.data[idx + 2] = 128;
      image.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export interface LiquidGlassFilterProps {
  /** 是否启用折射；关闭后浮层退回普通毛玻璃 */
  enabled?: boolean;
  /** 位移强度（像素量级），越大边缘弯折越明显，默认 72 */
  strength?: number;
}

export function LiquidGlassFilter({ enabled = true, strength = 72 }: LiquidGlassFilterProps) {
  // 服务端与首次客户端渲染都为 null，避免 SSR 水合不一致
  const [mapUrl, setMapUrl] = useState<string | null>(cachedMapUrl);

  useEffect(() => {
    if (!enabled) return;
    if (cachedMapUrl) {
      setMapUrl(cachedMapUrl);
      return;
    }
    const url = generateDisplacementMap();
    if (!url) return;
    cachedMapUrl = url;
    setMapUrl(url);
  }, [enabled]);

  const active = enabled && Boolean(mapUrl);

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
    if (!mapUrl) return null;

    const channel = (scale: number, matrix: string, result: string, map: string) => (
      <>
        <feDisplacementMap
          in="SourceGraphic"
          in2={map}
          scale={scale}
          xChannelSelector="R"
          yChannelSelector="G"
          result={`${result}-disp`}
        />
        <feColorMatrix in={`${result}-disp`} type="matrix" values={matrix} result={result} />
      </>
    );

    const filterDef = (id: string, scale: number, prefix: string) => (
      <filter
        id={id}
        x="-20%"
        y="-20%"
        width="140%"
        height="140%"
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={mapUrl}
          x="0"
          y="0"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result={`${prefix}-map`}
        />
        {channel(scale, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', `${prefix}-r`, `${prefix}-map`)}
        {channel(scale * 0.92, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', `${prefix}-g`, `${prefix}-map`)}
        {channel(scale * 0.84, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', `${prefix}-b`, `${prefix}-map`)}
        <feBlend in={`${prefix}-r`} in2={`${prefix}-g`} mode="screen" result={`${prefix}-rg`} />
        <feBlend in={`${prefix}-rg`} in2={`${prefix}-b`} mode="screen" />
      </filter>
    );

    return (
      <>
        {filterDef(LG_REFRACTION_FILTER_ID, strength, 'lg')}
        {/* 导航条专用弱折射：全宽/全高条带用全强度会拉出色带 */}
        {filterDef('lg-refraction-bar', strength * 0.38, 'lgb')}
      </>
    );
  }, [mapUrl, strength]);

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
