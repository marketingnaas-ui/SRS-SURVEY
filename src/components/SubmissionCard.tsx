/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SurveySubmission } from '../types';
import { AlertCircle, Calendar, CheckCircle2, Phone, Sparkles } from 'lucide-react';

interface SubmissionCardProps {
  submission: SurveySubmission;
  isSelected: boolean;
  onClick: () => void;
}

export const SubmissionCard: React.FC<SubmissionCardProps> = ({
  submission,
  isSelected,
  onClick,
}) => {
  const { schoolName, customSchoolName, coordinatorName, coordinatorPhone, columnWidth, columnHeight, flag, submittedAt } = submission;

  const displaySchoolName = schoolName === 'อื่น ๆ' && customSchoolName ? customSchoolName : schoolName;

  // Format date to local Thai string
  const formatDate = (isoStr: string) => {
    try {
      const date = new Date(isoStr);
      return date.toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  const getFlagDetails = (f: 'green' | 'yellow' | 'red') => {
    switch (f) {
      case 'red':
        return {
          bg: 'bg-red-50 border-red-200 text-red-700',
          dot: 'bg-red-500',
          text: 'เสี่ยงสูง (High Risk)',
          icon: <AlertCircle className="w-3.5 h-3.5 text-red-500" />,
        };
      case 'yellow':
        return {
          bg: 'bg-amber-50 border-amber-200 text-amber-800',
          dot: 'bg-amber-500',
          text: 'ต้องเตรียมรื้อถอน (Action Required)',
          icon: <AlertCircle className="w-3.5 h-3.5 text-amber-500" />,
        };
      default:
        return {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
          dot: 'bg-emerald-500',
          text: 'ปกติ (Standard)',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
        };
    }
  };

  const flagDetails = getFlagDetails(flag);

  return (
    <div
      onClick={onClick}
      className={`p-4 rounded-xl border transition-all cursor-pointer select-none relative overflow-hidden ${
        isSelected
          ? 'bg-indigo-50/50 border-indigo-600 shadow-sm ring-1 ring-indigo-600/30'
          : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
      }`}
      id={`submission-${submission.id}`}
    >
      {/* Decorative left accent bar matching the flag status */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${
        flag === 'red' ? 'bg-red-500' : flag === 'yellow' ? 'bg-amber-500' : 'bg-emerald-500'
      }`} />

      <div className="flex justify-between items-start gap-2 pl-2">
        <div className="space-y-1 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-semibold text-slate-800 text-sm sm:text-base leading-snug">
              {displaySchoolName}
            </h4>
            {submission.id.startsWith('sub-') && (
              <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded flex items-center gap-0.5 font-medium">
                <Sparkles className="w-2.5 h-2.5 text-indigo-500" /> ตัวอย่าง
              </span>
            )}
          </div>
          
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="font-medium text-slate-700">ครูผู้ประสานงาน: {coordinatorName}</span>
            <span className="flex items-center gap-0.5">
              <Phone className="w-3 h-3 text-slate-400" />
              {coordinatorPhone}
            </span>
          </div>
        </div>

        {/* Flag Status Pill */}
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${flagDetails.bg}`}>
          {flagDetails.icon}
          <span className="hidden sm:inline">{flagDetails.text}</span>
        </span>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center text-xs pl-2">
        {/* Dimensions info */}
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">ขนาดเสา:</span>
          <span className="font-mono font-semibold text-slate-700">
            {columnWidth} × {columnHeight} ซม.
          </span>
          {flag === 'red' && (
            <span className="text-[10px] text-red-500 font-medium">
              (ขอบข้างเหลือน้อย!)
            </span>
          )}
        </div>

        {/* Date info */}
        <div className="text-slate-400 flex items-center gap-1 font-mono text-[11px]">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          {formatDate(submittedAt)}
        </div>
      </div>
    </div>
  );
};
