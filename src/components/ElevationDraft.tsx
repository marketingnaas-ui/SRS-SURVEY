/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Obstacles, WallMaterial } from '../types';
import { 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  ArrowUp, 
  ArrowDown, 
  RefreshCw, 
  Sparkles,
  MapPin,
  FlameKindling
} from 'lucide-react';

interface ElevationDraftProps {
  width: number; // in cm
  height: number; // in cm
  obstacles: Obstacles;
  obstaclePositions: Record<string, string>;
  wallMaterial: WallMaterial;
  installationPosition: 'left' | 'right';
  frameOffsetY: number;
  title?: string;
  isInteractive?: boolean;
  onToggleObstacle?: (key: keyof Obstacles) => void;
  onFrameOffsetChange?: (offset: number) => void;
  onPositionChange?: (pos: 'left' | 'right') => void;
}

export const ElevationDraft: React.FC<ElevationDraftProps> = ({
  width,
  height,
  obstacles,
  obstaclePositions,
  wallMaterial,
  installationPosition = 'left',
  frameOffsetY = 0,
  title = 'แบบจำลองสเกลติดตั้งเสาจริง',
  isInteractive = false,
  onToggleObstacle,
  onFrameOffsetChange,
  onPositionChange,
}) => {
  // Safe bounds handling
  const safeWidth = Math.max(50, isNaN(width) || width <= 0 ? 150 : width);
  const safeHeight = Math.max(100, isNaN(height) || height <= 0 ? 300 : height);

  const FRAME_WIDTH = 110; // Fixed frame width in cm
  const FRAME_HEIGHT = 60; // Fixed frame height in cm

  // Calculate vertical limits for frame (ensure it remains completely within the column)
  // Max offset up: (columnHeight - frameHeight)/2
  // Max offset down: -(columnHeight - frameHeight)/2
  const maxOffset = Math.max(0, (safeHeight - FRAME_HEIGHT) / 2);
  const minOffset = -maxOffset;
  const clampedOffsetY = Math.max(minOffset, Math.min(maxOffset, frameOffsetY));

  // Height calculations from floor (in cm)
  const centerHeightFromFloor = (safeHeight / 2) + clampedOffsetY;
  const bottomHeightFromFloor = centerHeightFromFloor - (FRAME_HEIGHT / 2);
  const topHeightToCeiling = safeHeight - (centerHeightFromFloor + (FRAME_HEIGHT / 2));

  // Horizontal spacing (centered)
  const marginLeftRight = (safeWidth - FRAME_WIDTH) / 2;

  // Scaling factor for rendering inside the container (max height/width of draft box is 320px)
  const maxRenderDim = 320;
  const isTall = safeHeight >= safeWidth;
  const scale = isTall ? maxRenderDim / safeHeight : maxRenderDim / safeWidth;

  const renderColWidth = safeWidth * scale;
  const renderColHeight = safeHeight * scale;
  const renderFrameWidth = FRAME_WIDTH * scale;
  const renderFrameHeight = FRAME_HEIGHT * scale;
  const renderFrameOffsetY = clampedOffsetY * scale; // pixels offset (positive is up in our coordinate, but in CSS absolute top we will subtract it)

  // Warning metrics
  const isWidthTooNarrow = safeWidth < 110;
  const isMarginTooTight = marginLeftRight < 7.5; // less than 7.5cm left/right is red flag
  const isHeightTooLow = safeHeight < 100;

  // Translating wall material to localized string
  const getMaterialLabel = (mat: WallMaterial) => {
    switch (mat) {
      case WallMaterial.CONCRETE: return 'คอนกรีตเสริมเหล็ก';
      case WallMaterial.GYPSUM: return 'ผนังเบา / ยิปซั่ม';
      case WallMaterial.BRICK: return 'ผนังอิฐบล็อก / อิฐมอญ';
      case WallMaterial.WOOD_TILE: return 'ผนังไม้ / แผ่นกระเบื้อง';
      case WallMaterial.OTHER: return 'วัสดุอื่น ๆ';
      default: return 'ไม่ระบุ';
    }
  };

  // Safe offset adjuster
  const adjustOffset = (amount: number) => {
    if (onFrameOffsetChange) {
      const target = clampedOffsetY + amount;
      const finalTarget = Math.max(minOffset, Math.min(maxOffset, target));
      onFrameOffsetChange(Math.round(finalTarget));
    }
  };

  // Helper to map Thai position strings to CSS style objects
  const getObstacleStyle = (key: string) => {
    const raw = obstaclePositions[key] || 'กลาง,กลาง';
    const [pos, area] = raw.split(',');
    const style: React.CSSProperties = { transition: 'all 0.3s ease' };

    // Vertical
    if (pos === 'บน') style.top = '10%';
    else if (pos === 'ล่าง') style.bottom = '10%';
    else style.top = '45%'; // Default middle (กลาง)

    // Horizontal
    if (area === 'ซ้าย') style.left = '5%';
    else if (area === 'ขวา') style.right = '5%';
    else {
      style.left = '50%';
      style.transform = 'translateX(-50%)';
    }

    return style;
  };

  return (
    <div className="bg-white text-slate-800 rounded-3xl p-6 border border-slate-200 shadow-xl flex flex-col overflow-hidden" id="elevation-draft">
      {/* Title block */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 rotate-3">
            <RefreshCw className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-xl text-slate-900 tracking-tight">
            Live Elevation Draft
          </h3>
        </div>
        <div className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-[10px] font-bold border border-indigo-100 flex items-center gap-1.5 shadow-sm">
          <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse" />
          Real-time
        </div>
      </div>

      <p className="text-sm text-slate-400 mb-8 font-medium leading-relaxed">
        จำลองการวางกรอบรูป 110 × 60 ซม. (แนวนอน) ลงบนพื้นที่กว้าง/สูงที่กรอกเข้ามาอัตโนมัติ
      </p>

      {/* Main Draft Canvas Container */}
      <div className="relative flex flex-col items-center justify-center bg-[#f8fafc] rounded-2xl p-10 min-h-[450px] overflow-hidden border border-slate-100 shadow-inner group">
        
        {/* Column Width Indicator (Top) */}
        <div className="absolute top-8 flex items-center gap-2 z-10" style={{ width: `${renderColWidth + 20}px` }}>
          <div className="flex-1 h-[1px] bg-indigo-300 relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-1.5 h-1.5 border-t border-l border-indigo-400 rotate-[-45deg]" />
          </div>
          <span className="text-[11px] font-bold text-indigo-900 bg-[#f8fafc] px-2 font-mono">{safeWidth} ซม.</span>
          <div className="flex-1 h-[1px] bg-indigo-300 relative">
            <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-1.5 h-1.5 border-t border-r border-indigo-400 rotate-[45deg]" />
          </div>
        </div>

        {/* Column Height Indicator (Left) */}
        <div className="absolute left-8 flex flex-col items-center gap-2 z-10" style={{ height: `${renderColHeight + 20}px` }}>
          <div className="flex-1 w-[1px] bg-indigo-300 relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 border-t border-l border-indigo-400 rotate-[45deg]" />
          </div>
          <span className="text-[11px] font-bold text-indigo-900 bg-[#f8fafc] py-2 font-mono [writing-mode:vertical-lr] rotate-180">{safeHeight} ซม.</span>
          <div className="flex-1 w-[1px] bg-indigo-300 relative">
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-1.5 h-1.5 border-b border-l border-indigo-400 rotate-[-45deg]" />
          </div>
        </div>

        {/* 2D COLUMN SCHEMATIC GRAPHIC */}
        <div
          className="relative bg-[#e2e8f0]/40 border border-[#94a3b8]/30 transition-all duration-300 flex items-center justify-center shadow-sm"
          style={{
            width: `${renderColWidth}px`,
            height: `${renderColHeight}px`,
          }}
        >
          {/* Internal blue border line */}
          <div className="absolute inset-x-1 inset-y-0 border-x border-indigo-300/40" />

          {/* Location status marker */}
          <div className="absolute top-2 left-2 bg-slate-500/80 text-white text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider backdrop-blur-sm z-30">
            {installationPosition === 'left' ? 'เสาซ้าย' : 'เสาขวา'}
          </div>

          {/* OBSTACLES: RENDERED AS LABELED BOXES */}
          {obstacles.hasOldFrame && (
            <div 
              className="absolute w-[80%] h-[18%] border border-slate-400 rounded bg-white/70 flex items-center justify-center text-[10px] text-slate-500 font-bold z-10"
              style={getObstacleStyle('hasOldFrame')}
            >
              กรอบรูปเดิม
            </div>
          )}

          {obstacles.hasText && (
            <div 
              className="absolute w-[80%] h-[12%] border border-indigo-600 rounded bg-indigo-600/10 flex items-center justify-center text-[10px] text-indigo-700 font-bold z-10"
              style={getObstacleStyle('hasText')}
            >
              อักษรไม้/อะคริลิก
            </div>
          )}

          {obstacles.hasGateDecor && (
            <div 
              className="absolute w-[85%] h-[20%] border border-amber-400 rounded bg-white/70 flex items-center justify-center text-[10px] text-amber-600 font-bold z-10"
              style={getObstacleStyle('hasGateDecor')}
            >
              ซุ้มประตู
            </div>
          )}

          {obstacles.hasSpeaker && (
            <div 
              className="absolute w-[20%] h-[15%] border border-amber-500 rounded bg-amber-50/80 flex items-center justify-center text-[8px] text-amber-800 font-bold z-10"
              style={getObstacleStyle('hasSpeaker')}
            >
              ลำโพง
            </div>
          )}

          {obstacles.hasOther && (
            <div 
              className="absolute w-[85%] h-[12%] border border-slate-400 border-dashed rounded bg-slate-50/80 flex items-center justify-center text-[9px] text-slate-600 font-bold z-10"
              style={getObstacleStyle('hasOther')}
            >
              อื่น ๆ
            </div>
          )}

          {/* THE HONORARY FRAME (กรอบรูปขนาด 110x60 ซม.) */}
          {!isWidthTooNarrow && (
            <div
              className={`absolute rounded-sm border-[3px] transition-all duration-300 flex flex-col items-center justify-center shadow-lg z-20 ${
                isMarginTooTight
                  ? 'border-red-600 bg-red-50/90 text-red-900'
                  : 'border-[#78350f] bg-[#fef3c7] text-[#78350f]'
              }`}
              style={{
                width: `${renderFrameWidth}px`,
                height: `${renderFrameHeight}px`,
                transform: `translateY(${-renderFrameOffsetY}px)`,
              }}
            >
              <span className="block text-[11px] font-bold text-center leading-tight">
                กรอบรูป
              </span>
              <span className="block text-[8px] font-bold opacity-70 mt-0.5">
                110 × 60 ซม.
              </span>

              {/* Side Margin Label (Right side) */}
              <div className="absolute -right-2 top-1/2 -translate-y-1/2 translate-x-full flex items-center gap-2">
                <div className="w-8 h-[1px] bg-rose-400 relative">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-1 bg-rose-400 rotate-45" />
                </div>
                <span className="text-[10px] font-bold text-rose-600 whitespace-nowrap bg-[#f8fafc] px-1">{marginLeftRight.toFixed(0)}ซม.</span>
              </div>
            </div>
          )}

          {isWidthTooNarrow && (
            <div className="p-3 bg-red-600 text-white text-[10px] rounded-lg text-center font-bold mx-2 z-40 shadow-xl border border-red-400">
              ⚠️ หน้าเสาแคบเกินไป (กว้าง 110 ซม.)
            </div>
          )}
        </div>
      </div>

      {/* SLIDER CONTROL */}
      {isInteractive ? (
        <div className="mt-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600">
              <RefreshCw className="w-3.5 h-3.5 rotate-90" />
            </div>
            <span className="text-sm font-bold text-slate-700">เลื่อนทดสอบระดับการวางกรอบรูป (บน-ล่าง)</span>
          </div>

          <div className="relative px-2">
            <input
              type="range"
              min={minOffset}
              max={maxOffset}
              value={clampedOffsetY}
              onChange={(e) => onFrameOffsetChange && onFrameOffsetChange(parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex justify-between mt-3 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
              <span>ชิดเพดาน</span>
              <span className="text-indigo-600">ระดับสายตา</span>
              <span>ชิดพื้น</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center font-bold text-xs">
              H
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">ตำแหน่งระดับติดตั้งจากครู (Read-Only)</span>
              <span className="text-xs font-bold text-slate-700">
                ติดตั้งแบบ{installationPosition === 'left' ? 'เสาซ้าย' : 'เสาขวา'} • ระดับ {clampedOffsetY === 0 ? 'กึ่งกลางระดับสายตาพอดี' : clampedOffsetY > 0 ? `ขยับขึ้นบน ${clampedOffsetY} ซม.` : `ขยับลงล่าง ${Math.abs(clampedOffsetY)} ซม.`}
              </span>
            </div>
          </div>
          <span className="text-[10px] bg-slate-200/80 text-slate-600 font-bold px-2.5 py-0.5 rounded-full border border-slate-300/30">
            ดูได้อย่างเดียว
          </span>
        </div>
      )}

      {/* Visual Diagnostic Under Plan (Simplified) */}
      <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
          isMarginTooTight || isWidthTooNarrow ? 'bg-rose-50 border-rose-100 text-rose-900' : 'bg-emerald-50 border-emerald-100 text-emerald-900'
        }`}>
          {isMarginTooTight || isWidthTooNarrow ? <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" /> : <CheckCircle className="w-5 h-5 shrink-0 text-emerald-600 mt-0.5" />}
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Width Clearance</span>
            <p className="text-xs font-bold leading-relaxed">
              {isWidthTooNarrow ? 'ระยะหน้าเสาไม่พอติดตั้ง' : isMarginTooTight ? `ขอบข้างแคบวิกฤตเหลือข้างละ ${marginLeftRight.toFixed(1)} ซม.` : `ระยะขอบข้างปลอดภัย (${marginLeftRight.toFixed(1)} ซม.)`}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50 flex items-start gap-3">
          <Info className="w-5 h-5 shrink-0 text-slate-400 mt-0.5" />
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Elevation Height</span>
            <p className="text-xs font-bold text-slate-700 leading-relaxed">
              ระดับกึ่งกลางสูง {centerHeightFromFloor.toFixed(0)} ซม. (ห่างพื้น {bottomHeightFromFloor.toFixed(0)} ซม.)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
