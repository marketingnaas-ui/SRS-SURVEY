/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Camera, Check, HelpCircle, Eye } from 'lucide-react';

export const ImageGuide: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'wide' | 'column'>('wide');

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm" id="image-guide">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-600" />
            คู่มือการถ่ายภาพประเมินหน้างาน (Image Reference Guide)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            โปรดศึกษาตัวอย่างภาพถ่ายที่ถูกต้องเพื่อป้องกันความล่าช้าในการอนุมัติแบบ
          </p>
        </div>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl self-start border border-slate-200/60">
          <button
            type="button"
            onClick={() => setActiveTab('wide')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'wide'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-indigo-600'
            }`}
          >
            ภาพมุมกว้าง (Wide)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('column')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'column'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-indigo-600'
            }`}
          >
            ภาพเสาเต็มต้น (Column)
          </button>
        </div>
      </div>

      {activeTab === 'wide' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Vector Mockup representing Wide Stage View */}
          <div className="relative w-full aspect-video bg-slate-900 rounded-xl overflow-hidden shadow-md flex flex-col justify-between p-4">
            {/* Stage Ceiling */}
            <div className="w-full h-4 bg-slate-800/80 rounded-sm border-b border-slate-700 flex justify-around items-center">
              <span className="w-2 h-2 rounded-full bg-slate-600" />
              <span className="w-2 h-2 rounded-full bg-slate-600" />
              <span className="w-2 h-2 rounded-full bg-slate-600" />
              <span className="w-2 h-2 rounded-full bg-slate-600" />
            </div>

            {/* Stage Center Backdrop */}
            <div className="self-center w-[70%] h-[60%] bg-indigo-950/40 border border-indigo-500/30 rounded flex flex-col items-center justify-center p-2 text-center">
              <div className="w-12 h-4 bg-indigo-500/30 rounded mb-1.5" />
              <span className="text-[10px] text-indigo-300 font-bold">เวทีหอประชุมกลาง</span>
              <span className="text-[8px] text-indigo-400">Backdrop / พระบรมฉายาลักษณ์</span>
            </div>

            {/* Columns on left and right */}
            <div className="absolute left-6 bottom-4 top-4 w-6 bg-slate-700 border-x border-slate-600 flex flex-col justify-between items-center py-2">
              <span className="text-[7px] text-indigo-300 transform -rotate-90">เสาซ้าย</span>
              <span className="w-4 h-4 bg-indigo-500/20 rounded-full border border-indigo-400/40 flex items-center justify-center text-[7px] text-indigo-400">L</span>
            </div>
            <div className="absolute right-6 bottom-4 top-4 w-6 bg-slate-700 border-x border-slate-600 flex flex-col justify-between items-center py-2">
              <span className="text-[7px] text-indigo-300 transform rotate-90 font-mono">เสาขวา</span>
              <span className="w-4 h-4 bg-indigo-500/20 rounded-full border border-indigo-400/40 flex items-center justify-center text-[7px] text-indigo-400">R</span>
            </div>

            {/* Camera Frame Overlays */}
            <div className="absolute top-8 left-14 right-14 bottom-8 border border-dashed border-emerald-500/60 rounded flex items-center justify-center">
              <span className="text-[10px] bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded flex items-center gap-1 font-medium">
                <Eye className="w-3 h-3" /> ถ่ายมุมกว้างสมมาตร (Symmetry Wide Shot)
              </span>
            </div>

            {/* Dimension Line between columns */}
            <div className="absolute bottom-8 left-10 right-10 flex items-center justify-between text-indigo-400">
              <div className="w-1 h-2 bg-indigo-400" />
              <div className="h-[1px] bg-indigo-400 flex-1 relative mx-0.5">
                <span className="absolute left-1/2 -top-3 -translate-x-1/2 text-[8px] font-medium bg-slate-900 px-1 whitespace-nowrap">
                  ระยะกึ่งกลางซ้าย-ขวาต้องสมดุล (Balance)
                </span>
              </div>
              <div className="w-1 h-2 bg-indigo-400" />
            </div>

            <div className="w-full text-center text-[9px] text-slate-400 font-mono">
              [ตัวอย่าง: ภาพถ่ายแบบกว้างจัดระเบียบองค์ประกอบ]
            </div>
          </div>

          {/* Guidelines Description */}
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
              <h4 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5 mb-2">
                <span className="w-1.5 h-3 bg-indigo-600 rounded-sm" />
                จุดสำคัญของ "ภาพถ่ายมุมกว้าง (Wide Shot)"
              </h4>
              <ul className="text-xs text-slate-600 space-y-2">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>ต้องถอยห่างจากเวทีประมาณ 5-8 เมตร ถ่ายหน้าตรงให้เห็น<strong>เสาทั้งฝั่งซ้ายและขวา</strong>พร้อมกันในเฟรมเดียว</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>ช่วยให้อินทีเรียประเมินความสมดุลด้านซ้าย-ขวา และโครงสร้างคิ้วบัว เพดาน ทิศทางการจัดวางกรอบรูปให้สวยงามที่สุด</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>หลีกเลี่ยงการถ่ายภาพเฉียงหรือเอียงกล้อง เพราะจะทำให้การคำนวณสเกลบิดเบือนไปจากความจริง</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Vector Mockup representing Column View with measuring marks */}
          <div className="relative w-full aspect-video bg-slate-900 rounded-xl overflow-hidden shadow-md flex justify-center items-center p-4">
            {/* Draw Column Structure */}
            <div className="w-24 h-full bg-slate-700 border-x border-slate-600 flex flex-col justify-between items-center py-4 relative">
              
              {/* Width Measurement Arrow */}
              <div className="absolute top-[40%] left-0 right-0 flex items-center justify-between text-yellow-400">
                <div className="w-1 h-3 bg-yellow-400" />
                <div className="h-[1.5px] bg-yellow-400 flex-1 relative">
                  <span className="absolute left-1/2 -top-4 -translate-x-1/2 text-[8px] font-mono font-bold bg-slate-900 px-1 rounded">
                    วัดความกว้าง (ซม.)
                  </span>
                </div>
                <div className="w-1 h-3 bg-yellow-400" />
              </div>

              {/* Height Measurement Arrow */}
              <div className="absolute right-1 top-4 bottom-4 flex flex-col justify-between text-yellow-400">
                <div className="w-3 h-1 bg-yellow-400" />
                <div className="w-[1.5px] bg-yellow-400 flex-1 relative mx-auto">
                  <span className="absolute top-1/2 -left-2 -translate-y-1/2 -rotate-90 origin-center text-[8px] font-mono font-bold bg-slate-900 px-1 whitespace-nowrap">
                    วัดความสูงรวม (ซม.)
                  </span>
                </div>
                <div className="w-3 h-1 bg-yellow-400" />
              </div>

              {/* Opened Curtains on Left and Right sides */}
              <div className="absolute left-0 top-0 bottom-0 w-4 bg-red-800 border-r border-red-700 opacity-30 flex flex-col justify-around">
                <div className="w-full h-1 bg-yellow-600" />
                <div className="w-full h-1 bg-yellow-600" />
                <div className="w-full h-1 bg-yellow-600" />
              </div>
              <div className="absolute right-0 top-0 bottom-0 w-4 bg-red-800 border-l border-red-700 opacity-30 flex flex-col justify-around">
                <div className="w-full h-1 bg-yellow-600" />
                <div className="w-full h-1 bg-yellow-600" />
                <div className="w-full h-1 bg-yellow-600" />
              </div>

              {/* Measurement Info label */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-950/90 text-yellow-400 border border-yellow-500/30 px-1.5 py-0.5 rounded text-[8px] font-medium text-center leading-tight whitespace-nowrap z-10">
                ⚠️ วัดระยะราบตรงดิ่ง<br />ไม่รวมคิ้วบัวล่าง-บน
              </div>

              {/* Curtain status warning label */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-emerald-950/90 text-emerald-300 border border-emerald-500/30 px-1 rounded text-[8px] font-medium text-center whitespace-nowrap z-10">
                👐 เปิดม่านออกสุดก่อนถ่าย
              </div>
            </div>

            <div className="absolute bottom-3 text-center text-[9px] text-slate-400 font-mono">
              [ตัวอย่าง: ภาพถ่ายเสาเต็มต้น บอกเส้นระยะวัดหน้างานจริง]
            </div>
          </div>

          {/* Guidelines Description */}
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs">
              <h4 className="font-semibold text-slate-800 text-sm flex items-center gap-1.5 mb-2">
                <span className="w-1.5 h-3 bg-indigo-600 rounded-sm" />
                จุดสำคัญของ "ภาพถ่ายเสาเต็มต้น (Left/Right Column)"
              </h4>
              <ul className="text-xs text-slate-600 space-y-2">
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>รูดผ้าม่านเวทีออกไปด้านข้างให้สุด</strong> เพื่อความชัวร์ไม่ทับพื้นที่เสาก็จริง</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>ถ่ายให้เห็นเสาตั้งแต่<strong>พื้นด้านล่างถึงสุดขอบด้านบน</strong> เพื่อให้อินทีเรียได้เห็นบัวเสา ซับซุ้ม หรือโครงลำโพงเต็มรูปแบบ</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>การวัดขนาด:</strong> วัดหน้ากว้างเฉพาะพื้นผิวผนังที่ดิ่งเรียบจริงๆ ห้ามรวมความกว้างของคิ้วบัวตกแต่ง คิ้วขอบ หรือขอบผ้าม่านเป็นอันขาด</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Warning Box at Bottom of Guide */}
      <div className="mt-4 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs flex items-center gap-2">
        <HelpCircle className="w-4 h-4 shrink-0 text-amber-600" />
        <span className="font-medium">
          ทริกจากช่างเทคนิค: การวัดที่คลาดเคลื่อนเพียง 2-3 ซม. อาจทำให้กรอบชนขอบปูนแตกหักได้ โปรดใช้ตลับเมตรที่มีมาตรฐานสูง
        </span>
      </div>
    </div>
  );
};
