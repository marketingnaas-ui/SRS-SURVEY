/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SurveySubmission } from '../types';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  Phone, 
  MapPin, 
  Clock, 
  AlertCircle,
  Plus
} from 'lucide-react';

interface CalendarScheduleProps {
  submissions: SurveySubmission[];
  onSelectSubmission: (id: string) => void;
  onUpdateInstallationDate: (id: string, date: string) => void;
}

export const CalendarSchedule: React.FC<CalendarScheduleProps> = ({
  submissions,
  onSelectSubmission,
  onUpdateInstallationDate,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 6, 1)); // Default to July 2026 since current time is June 30, 2026
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNamesThai = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  // Days in month
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDay(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDay(null);
  };

  // Build calendar days array
  const calendarDays = [];
  // Empty blocks for days of previous month
  for (let i = 0; i < firstDayIndex; i++) {
    calendarDays.push(null);
  }
  // Days of current month
  for (let d = 1; d <= daysInMonth; d++) {
    calendarDays.push(d);
  }

  // Filter submissions that have an installation date in the currently viewed month
  const getSubmissionsForDate = (day: number) => {
    const formattedDateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return submissions.filter(sub => sub.installationDate === formattedDateString);
  };

  // All submissions scheduled for this month
  const scheduledThisMonth = submissions.filter(sub => {
    if (!sub.installationDate) return false;
    const [subYear, subMonth] = sub.installationDate.split('-').map(Number);
    return subYear === year && subMonth === (month + 1);
  });

  // Unscheduled submissions
  const unscheduledSubmissions = submissions.filter(sub => !sub.installationDate);

  const activeDaySubmissions = selectedDay ? getSubmissionsForDate(selectedDay) : [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-6" id="calendar-schedule-component">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-bold text-slate-900 text-base sm:text-lg flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-indigo-600" />
            <span>ปฏิทินวางแผนและดูคิวเข้าติดตั้งหน้างาน</span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            วางแผนจัดสรรทีมช่างและติดตามสถานะงานติดตั้งตามวันนัดหมายรายเดือน
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-center">
          <button 
            onClick={prevMonth}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-800 font-sans min-w-[120px] text-center">
            {monthNamesThai[month]} {year + 543}
          </span>
          <button 
            onClick={nextMonth}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Calendar Grid (8 Columns) */}
        <div className="lg:col-span-8 space-y-3">
          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 text-center font-bold text-slate-500 text-[10px] sm:text-xs uppercase tracking-wider py-1 border-b border-slate-100">
            <span className="text-red-500">อา.</span>
            <span>จ.</span>
            <span>อ.</span>
            <span>พ.</span>
            <span>พฤ.</span>
            <span>ศ.</span>
            <span className="text-indigo-600">ส.</span>
          </div>

          {/* Calendar Day Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((day, idx) => {
              if (day === null) {
                return <div key={`empty-${idx}`} className="aspect-[4/3] bg-slate-50/40 rounded-lg" />;
              }

              const subs = getSubmissionsForDate(day);
              const isSelected = selectedDay === day;
              const hasItems = subs.length > 0;

              return (
                <button
                  key={`day-${day}`}
                  onClick={() => setSelectedDay(day)}
                  className={`aspect-[4/3] rounded-xl border p-1 text-left flex flex-col justify-between transition-all group relative cursor-pointer ${
                    isSelected 
                      ? 'bg-indigo-600 border-indigo-700 text-white shadow-md shadow-indigo-100'
                      : hasItems
                      ? 'bg-indigo-50/40 border-indigo-100 text-slate-900 hover:bg-indigo-50'
                      : 'bg-white border-slate-200/80 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {/* Day Number */}
                  <span className={`text-[11px] sm:text-xs font-bold font-mono ${
                    isSelected ? 'text-white' : 'text-slate-700 group-hover:text-indigo-600'
                  }`}>
                    {day}
                  </span>

                  {/* Submission Dots / Pill Indicators */}
                  <div className="flex flex-col gap-0.5 w-full mt-1 overflow-hidden">
                    {subs.slice(0, 2).map((sub) => (
                      <span 
                        key={sub.id}
                        className={`text-[8px] px-1 py-0.5 rounded font-medium block truncate max-w-full ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : sub.flag === 'red'
                            ? 'bg-red-100 text-red-700'
                            : sub.flag === 'yellow'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {sub.schoolName === 'อื่น ๆ' && sub.customSchoolName ? sub.customSchoolName : sub.schoolName}
                      </span>
                    ))}
                    {subs.length > 2 && (
                      <span className={`text-[7px] text-right block font-bold ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                        +{subs.length - 2} งาน
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Queue & Unscheduled List (4 Columns) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Section A: Selected Day Queue */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
              <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
                <span>คิวติดตั้งวันที่ {selectedDay ? `${selectedDay} ${monthNamesThai[month]}` : 'เลือกวันที่'}</span>
              </h4>
              {activeDaySubmissions.length > 0 && (
                <span className="text-[10px] bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                  {activeDaySubmissions.length} โรงเรียน
                </span>
              )}
            </div>

            {selectedDay ? (
              activeDaySubmissions.length > 0 ? (
                <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1">
                  {activeDaySubmissions.map((sub) => (
                    <div 
                      key={sub.id}
                      onClick={() => onSelectSubmission(sub.id)}
                      className="bg-white p-2.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:shadow-xs transition-all cursor-pointer text-xs space-y-1 group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 group-hover:text-indigo-600 block truncate max-w-[150px]">
                          {sub.schoolName === 'อื่น ๆ' && sub.customSchoolName ? sub.customSchoolName : sub.schoolName}
                        </span>
                        <span className={`text-[8px] font-bold px-1 rounded-full ${
                          sub.flag === 'red' ? 'bg-red-100 text-red-600' : sub.flag === 'yellow' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
                        }`}>
                          {sub.flag === 'red' ? 'เสี่ยงสูง' : sub.flag === 'yellow' ? 'ต้องเตรียมงาน' : 'ปลอดภัย'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        📞 {sub.coordinatorName} ({sub.coordinatorPhone})
                      </p>
                      <p className="text-[10px] text-slate-500 leading-tight flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>เสาฝั่ง{sub.installationPosition === 'left' ? 'ซ้าย' : 'ขวา'}เวที | ขยับกรอบ {sub.frameOffsetY} ซม.</span>
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-6 italic">
                  ไม่มีคิวติดตั้งในวันนี้ คุณสามารถลากหรือกำหนดวันติดตั้งด้านล่างได้เลยค่ะ
                </p>
              )
            ) : (
              <p className="text-xs text-slate-500 text-center py-6 italic">
                คลิกเลือกวันที่ในปฏิทินเพื่อดูคิวติดตั้งของวันนั้นๆ
              </p>
            )}
          </div>

          {/* Section B: Unscheduled Queue */}
          <div className="bg-indigo-50/50 rounded-xl p-4 border border-indigo-100/60 space-y-3">
            <h4 className="font-bold text-xs text-slate-900 border-b border-indigo-100 pb-2 flex items-center gap-1.5 uppercase tracking-wider text-indigo-700">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>รอจัดตารางคิวเข้าติดตั้ง ({unscheduledSubmissions.length})</span>
            </h4>

            {unscheduledSubmissions.length > 0 ? (
              <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1">
                {unscheduledSubmissions.map((sub) => (
                  <div 
                    key={sub.id}
                    className="bg-white p-2.5 rounded-lg border border-slate-200 text-xs flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-slate-800 truncate block max-w-[120px]">
                        {sub.schoolName === 'อื่น ๆ' && sub.customSchoolName ? sub.customSchoolName : sub.schoolName}
                      </span>
                      <button
                        onClick={() => onSelectSubmission(sub.id)}
                        className="text-[9px] font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        ดูข้อมูล
                      </button>
                    </div>
                    {/* Inline Quick Schedule Selector */}
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] text-slate-400 whitespace-nowrap">นัดวันที่:</span>
                      <input 
                        type="date"
                        min="2026-06-30"
                        onChange={(e) => {
                          if (e.target.value) {
                            onUpdateInstallationDate(sub.id, e.target.value);
                            // Highlight the day
                            const [,,d] = e.target.value.split('-').map(Number);
                            setSelectedDay(d);
                          }
                        }}
                        className="w-full text-[9px] p-1 border border-slate-200 rounded font-mono font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-indigo-800 text-center py-4 bg-indigo-50 border border-indigo-100/40 rounded-lg font-medium leading-relaxed">
                🎉 จัดคิวครบเรียบร้อยแล้วทุกโรงเรียน!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
