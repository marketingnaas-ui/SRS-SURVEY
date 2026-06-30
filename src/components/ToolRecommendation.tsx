/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { WallMaterial, Obstacles } from '../types';
import { getRecommendedTools, ToolItem } from '../utils';
import { Wrench, Hammer, Trash2, CheckCircle2 } from 'lucide-react';

interface ToolRecommendationProps {
  material: WallMaterial;
  obstacles: Obstacles;
}

export const ToolRecommendation: React.FC<ToolRecommendationProps> = ({
  material,
  obstacles,
}) => {
  const tools = getRecommendedTools(material, obstacles);

  // Group tools by category
  const coreTools = tools.filter((t) => t.category === 'core');
  const materialTools = tools.filter((t) => t.category === 'material');
  const obstacleTools = tools.filter((t) => t.category === 'obstacle');

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm" id="tool-recommendation">
      <div className="border-b border-slate-100 pb-3 mb-4">
        <h3 className="font-semibold text-slate-800 text-lg flex items-center gap-2">
          <Wrench className="w-5 h-5 text-indigo-600" />
          รายการจัดเตรียมเครื่องมือช่างอัจฉริยะ (Smart Tooling List)
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          ประเมินและคัดเลือกเครื่องมือสำหรับส่งออกหน้างานตามวัสดุผนังและสิ่งกีดขวางอัตโนมัติ
        </p>
      </div>

      <div className="space-y-5">
        {/* Category 1: Core Tools */}
        {coreTools.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
              เครื่องมือวัดระยะและอุปกรณ์ความสะอาดพื้นฐาน (Core Equipment)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {coreTools.map((tool, idx) => (
                <div key={idx} className="bg-slate-50 border border-slate-100 p-3 rounded-xl flex gap-2.5 items-start">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 mt-1.5" />
                  <div>
                    <span className="font-medium text-slate-800 text-xs block">{tool.name}</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">{tool.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Category 2: Material-Specific Tools */}
        {materialTools.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-indigo-500 mb-2 flex items-center gap-1.5">
              <Hammer className="w-3.5 h-3.5 text-indigo-500" />
              อุปกรณ์ติดตั้งเฉพาะทางตามประเภทวัสดุผนัง (Mounting & Anchoring Gear)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {materialTools.map((tool, idx) => (
                <div key={idx} className="bg-indigo-50/40 border border-indigo-100/50 p-3 rounded-xl flex gap-2.5 items-start">
                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                  <div>
                    <span className="font-semibold text-indigo-950 text-xs block">{tool.name}</span>
                    <p className="text-[11px] text-indigo-700/80 mt-0.5">{tool.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Category 3: Obstacle-Specific Tools */}
        {obstacleTools.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-600 mb-2 flex items-center gap-1.5">
              <Trash2 className="w-3.5 h-3.5 text-amber-500" />
              อุปกรณ์เฉพาะงานสำหรับการรื้อถอนสิ่งกีดขวาง (Demolition & Clearance Tools)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {obstacleTools.map((tool, idx) => (
                <div key={idx} className="bg-amber-50/40 border border-amber-100/50 p-3 rounded-xl flex gap-2.5 items-start">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                  <div>
                    <span className="font-semibold text-amber-900 text-xs block">{tool.name}</span>
                    <p className="text-[11px] text-amber-700 mt-0.5">{tool.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {obstacleTools.length === 0 && (
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500 font-medium">
            ✨ หน้างานโล่ง ไม่มีสิ่งกีดขวาง: ไม่ต้องเตรียมอุปกรณ์ถอดถอนงานระบบเพิ่มเติม
          </div>
        )}
      </div>
    </div>
  );
};
