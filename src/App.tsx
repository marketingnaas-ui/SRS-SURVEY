/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  School,
  User,
  Phone,
  Maximize2,
  Check,
  Upload,
  AlertTriangle,
  Trash2,
  Search,
  Filter,
  Calendar,
  Sparkles,
  Camera,
  Info,
  Layers,
  ArrowRight,
  ClipboardList,
  AlertCircle,
  Eye,
  X,
  Plus,
  FileDown,
  MapPin,
  ShieldCheck,
} from 'lucide-react';

import { WallMaterial, Obstacles, SurveySubmission } from './types';
import { ElevationDraft } from './components/ElevationDraft';
import { ImageGuide } from './components/ImageGuide';
import { ToolRecommendation } from './components/ToolRecommendation';
import { SubmissionCard } from './components/SubmissionCard';
import { CalendarSchedule } from './components/CalendarSchedule';
import { GoogleAppsScriptSetup } from './components/GoogleAppsScriptSetup';
import { optimizeImage, analyzeSurvey, generateBlueprintSVG } from './utils';
import { exportSurveyToPDF } from './utils/pdfExport';
import { MOCK_SUBMISSIONS } from './mockData';
import { SCHOOLS } from './data/schools';

export default function App() {
  // Navigation State: 'teacher' (form) or 'dashboard' (admin view)
  const [activeTab, setActiveTab] = useState<'teacher' | 'dashboard'>('teacher');

  // Submissions State
  const [submissions, setSubmissions] = useState<SurveySubmission[]>(() => {
    const saved = localStorage.getItem('school_surveys');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved surveys', e);
      }
    }
    return MOCK_SUBMISSIONS;
  });

  // New States for Installation Position, Frame Offset, and Google Integration
  const [installationPosition, setInstallationPosition] = useState<'left' | 'right'>('left');
  const [frameOffsetY, setFrameOffsetY] = useState<number>(0);
  const [googleAppsScriptUrl, setGoogleAppsScriptUrl] = useState<string>(() => {
    return localStorage.getItem('school_google_appscript_url') || '';
  });

  // Admin and Other states
  const [otherWallMaterial, setOtherWallMaterial] = useState<string>('');
  const [obstaclePositions, setObstaclePositions] = useState<Record<string, string>>({});
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);
  const [adminPassword, setAdminPassword] = useState<string>('');

  useEffect(() => {
    localStorage.setItem('school_surveys', JSON.stringify(submissions));
  }, [submissions]);

  const handleSaveAppscriptUrl = (url: string) => {
    setGoogleAppsScriptUrl(url);
    localStorage.setItem('school_google_appscript_url', url);
  };

  const handleUpdateInstallationDate = (id: string, date: string) => {
    setSubmissions((prev) => 
      prev.map((sub) => sub.id === id ? { ...sub, installationDate: date } : sub)
    );
  };

  const handleUpdateSubmissionProperty = <K extends keyof SurveySubmission>(
    id: string,
    key: K,
    value: SurveySubmission[K]
  ) => {
    setSubmissions((prev) =>
      prev.map((sub) => (sub.id === id ? { ...sub, [key]: value } : sub))
    );
  };

  const handleUpdateSubmissionObstacles = (id: string, obstacleKey: keyof Obstacles) => {
    setSubmissions((prev) =>
      prev.map((sub) => {
        if (sub.id !== id) return sub;
        const nextObstacles = { ...sub.obstacles };
        if (obstacleKey === 'isEmpty') {
          nextObstacles.isEmpty = true;
          nextObstacles.hasOldFrame = false;
          nextObstacles.hasText = false;
          nextObstacles.hasGateDecor = false;
          nextObstacles.hasSpeaker = false;
          nextObstacles.hasOther = false;
        } else {
          nextObstacles[obstacleKey] = !nextObstacles[obstacleKey];
          nextObstacles.isEmpty = false;
        }
        return { ...sub, obstacles: nextObstacles };
      })
    );
  };

  // Selected Submission ID in Dashboard
  const [selectedSubId, setSelectedSubId] = useState<string>(submissions[0]?.id || '');
  const selectedSubmission = submissions.find((s) => s.id === selectedSubId) || submissions[0];

  // Form State
  const [schoolName, setSchoolName] = useState<string>('');
  const [customSchoolName, setCustomSchoolName] = useState<string>('');
  const [coordinatorName, setCoordinatorName] = useState<string>('');
  const [coordinatorPhone, setCoordinatorPhone] = useState<string>('');
  const [installationFloor, setInstallationFloor] = useState<string>('');
  const [entryRegulations, setEntryRegulations] = useState<string>('');
  const [columnWidth, setColumnWidth] = useState<string>('');
  const [columnHeight, setColumnHeight] = useState<string>('');
  const [wallMaterial, setWallMaterial] = useState<WallMaterial>(WallMaterial.CONCRETE);
  const [obstacles, setObstacles] = useState<Obstacles>({
    hasOldFrame: false,
    hasText: false,
    hasGateDecor: false,
    hasSpeaker: false,
    hasOther: false,
    isEmpty: true,
  });

  const [otherObstacleDetail, setOtherObstacleDetail] = useState<string>('');

  // Uploaded optimized base64 strings
  const [imageWide, setImageWide] = useState<string>('');
  const [imageLeft, setImageLeft] = useState<string>('');
  const [imageRight, setImageRight] = useState<string>('');

  // Immediate Input Validation Warnings
  const [widthWarning, setWidthWarning] = useState<string>('');
  const [heightWarning, setHeightWarning] = useState<string>('');
  const [phoneWarning, setPhoneWarning] = useState<string>('');

  // Submit and loading states
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // PDF Export Handler
  const handleExportPDF = async (submission: SurveySubmission) => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportSurveyToPDF(submission);
    } catch (err) {
      alert('ไม่สามารถดาวน์โหลดรายงาน PDF ได้ในขณะนี้ โปรดตรวจสอบรูปภาพหรือลองใหม่อีกครั้ง');
    } finally {
      setIsExporting(false);
    }
  };

  // Filter & Search states in Dashboard
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'green' | 'yellow' | 'red'>('all');
  const [dashboardTab, setDashboardTab] = useState<'database' | 'calendar' | 'google_integration'>('database');

  // Drag and drop hover states
  const [dragActiveWide, setDragActiveWide] = useState<boolean>(false);
  const [dragActiveLeft, setDragActiveLeft] = useState<boolean>(false);
  const [dragActiveRight, setDragActiveRight] = useState<boolean>(false);

  // Lightbox view state
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);

  // Interactive Checkbox Helper
  const handleObstacleChange = (key: keyof Obstacles) => {
    setObstacles((prev) => {
      const next = { ...prev };
      if (key === 'isEmpty') {
        // If "Empty" is selected, clear all other obstacles
        next.isEmpty = true;
        next.hasOldFrame = false;
        next.hasText = false;
        next.hasGateDecor = false;
        next.hasSpeaker = false;
        next.hasOther = false;
      } else {
        // If an obstacle is selected, uncheck "Empty"
        next[key] = !prev[key];
        next.isEmpty = false;

        // If after toggling all other obstacles are false, fallback to isEmpty
        const hasAnyObstacle = next.hasOldFrame || next.hasText || next.hasGateDecor || next.hasSpeaker || next.hasOther;
        if (!hasAnyObstacle) {
          next.isEmpty = true;
        }
      }
      return next;
    });
  };

  const handleObstaclePositionChange = (key: string, value: string, type: 'pos' | 'area') => {
    setObstaclePositions(prev => {
      const current = prev[key] || 'กลาง,กลาง';
      const [pos, area] = current.split(',');
      if (type === 'pos') {
        return { ...prev, [key]: `${value},${area || 'กลาง'}` };
      } else {
        return { ...prev, [key]: `${pos || 'กลาง'},${value}` };
      }
    });
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword === 'naas1234') { // Simple password as per requirement
      setIsAdminLoggedIn(true);
      setActiveTab('dashboard');
    } else {
      alert('รหัสผ่านไม่ถูกต้อง เฉพาะเจ้าหน้าที่เท่านั้นที่เข้าถึงส่วนนี้ได้');
    }
  };

  const handleSchoolChange = (name: string) => {
    setSchoolName(name);
    if (name !== 'อื่น ๆ') {
      const selectedSchool = SCHOOLS.find(s => s.name === name);
      if (selectedSchool) {
        setCoordinatorName(selectedSchool.coordinator);
        setCoordinatorPhone(selectedSchool.phone);
        // Reset warnings if any
        setPhoneWarning('');
      }
    } else {
      setCoordinatorName('');
      setCoordinatorPhone('');
    }
  };

  // Immediate Width Validator (Alerts if meters like '1.2' is entered instead of '120')
  const handleWidthChange = (val: string) => {
    setColumnWidth(val);
    const num = parseFloat(val);
    if (!val) {
      setWidthWarning('');
    } else if (val.includes('.') || num < 10) {
      setWidthWarning('⚠️ กรุณากรอกเป็นหน่วยเซนติเมตร เช่น กรอก 120 ซม. (ไม่ใช่ 1.2 เมตร)');
    } else if (num < 50) {
      setWidthWarning('⚠️ ขนาดหน้ากว้างเสาน้อยเกินไป (ขั้นต่ำสำหรับกรอบคือ 50 ซม.)');
    } else if (num > 400) {
      setWidthWarning('⚠️ ขนาดเสากว้างเกินปกติ โปรดตรวจสอบตลับเมตรอีกครั้ง');
    } else {
      setWidthWarning('');
    }
  };

  // Height Validator
  const handleHeightChange = (val: string) => {
    setColumnHeight(val);
    const num = parseFloat(val);
    if (!val) {
      setHeightWarning('');
    } else if (val.includes('.') || num < 10) {
      setHeightWarning('⚠️ กรุณากรอกเป็นหน่วยเซนติเมตร เช่น กรอก 320 ซม. (ไม่ใช่ 3.2 เมตร)');
    } else if (num < 100) {
      setHeightWarning('⚠️ ขนาดเสาเตี้ยเกินไป (ขั้นต่ำคือ 100 ซม.)');
    } else if (num > 600) {
      setHeightWarning('⚠️ ขนาดเสาสูงเกินปกติ โปรดตรวจสอบตลับเมตรอีกครั้ง');
    } else {
      setHeightWarning('');
    }
  };

  // Phone Validator
  const handlePhoneChange = (val: string) => {
    // Keep only numbers
    const cleaned = val.replace(/[^0-9]/g, '');
    setCoordinatorPhone(cleaned);

    if (!cleaned) {
      setPhoneWarning('');
    } else if (cleaned.length < 9 || cleaned.length > 10) {
      setPhoneWarning('⚠️ เบอร์โทรศัพท์ติดต่อควรมีขนาด 9 - 10 หลัก');
    } else {
      setPhoneWarning('');
    }
  };

  // Drag and Drop Handlers
  const handleDrag = (e: React.DragEvent, type: 'wide' | 'left' | 'right', isActive: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'wide') setDragActiveWide(isActive);
    else if (type === 'left') setDragActiveLeft(isActive);
    else if (type === 'right') setDragActiveRight(isActive);
  };

  const handleDrop = async (e: React.DragEvent, type: 'wide' | 'left' | 'right') => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'wide') setDragActiveWide(false);
    else if (type === 'left') setDragActiveLeft(false);
    else if (type === 'right') setDragActiveRight(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      await processUploadedFile(file, type);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'wide' | 'left' | 'right') => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await processUploadedFile(file, type);
    }
  };

  // Process and Optimize file via helper
  const processUploadedFile = async (file: File, type: 'wide' | 'left' | 'right') => {
    if (!file.type.startsWith('image/')) {
      alert('โปรดเลือกไฟล์รูปภาพเท่านั้น (.jpg, .png, .jpeg)');
      return;
    }

    try {
      // Optimize client-side to max-width 1200px before writing to memory
      const optimizedBase64 = await optimizeImage(file);
      if (type === 'wide') setImageWide(optimizedBase64);
      else if (type === 'left') setImageLeft(optimizedBase64);
      else if (type === 'right') setImageRight(optimizedBase64);
    } catch (err) {
      console.error(err);
      alert('เกิดข้อผิดพลาดในการประมวลผลรูปภาพ กรุณาลองใหม่อีกครั้ง');
    }
  };

  // Reset form helper
  const resetForm = () => {
    setSchoolName('');
    setCustomSchoolName('');
    setCoordinatorName('');
    setCoordinatorPhone('');
    setColumnWidth('');
    setColumnHeight('');
    setWallMaterial(WallMaterial.CONCRETE);
    setObstacles({
      hasOldFrame: false,
      hasText: false,
      hasGateDecor: false,
      hasSpeaker: false,
      hasOther: false,
      isEmpty: true,
    });
    setOtherObstacleDetail('');
    setObstaclePositions({});
    setImageWide('');
    setImageLeft('');
    setImageRight('');
    setWidthWarning('');
    setHeightWarning('');
    setPhoneWarning('');
  };

  // Submit Handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Final checks
    if (!schoolName) {
      alert('โปรดเลือกชื่อโรงเรียน หรือเลือก อื่น ๆ เพื่อกรอกเอง');
      return;
    }
    if (schoolName === 'อื่น ๆ' && !customSchoolName.trim()) {
      alert('โปรดกรอกระบุชื่อโรงเรียนของคุณ');
      return;
    }
    if (!coordinatorName.trim()) {
      alert('โปรดระบุชื่อผู้ประสานงาน');
      return;
    }
    if (!coordinatorPhone || phoneWarning) {
      alert('โปรดระบุเบอร์โทรศัพท์ที่ถูกต้อง');
      return;
    }
    if (!installationFloor.trim()) {
      alert('โปรดระบุชั้นและอาคารที่ติดตั้ง');
      return;
    }
    if (!columnWidth || widthWarning) {
      alert('โปรดกรอกความกว้างเสาที่ถูกต้อง (เป็นเซนติเมตร)');
      return;
    }
    if (!columnHeight || heightWarning) {
      alert('โปรดกรอกความสูงเสาที่ถูกต้อง (เป็นเซนติเมตร)');
      return;
    }
    if (!imageWide || !imageLeft || !imageRight) {
      alert('โปรดอัปโหลดรูปภาพให้ครบถ้วนทั้ง 3 มุมกล้องตามเงื่อนไข');
      return;
    }

    setIsSubmitting(true);

    // Generate real-time blueprint report image base64
    const parsedWidth = parseFloat(columnWidth);
    const parsedHeight = parseFloat(columnHeight);
    const analysis = analyzeSurvey(parsedWidth, parsedHeight, obstacles, wallMaterial);

    const blueprintSVG = generateBlueprintSVG(
      parsedWidth,
      parsedHeight,
      obstacles,
      obstaclePositions,
      wallMaterial,
      installationPosition,
      frameOffsetY
    );

    const newSubmission: SurveySubmission = {
      id: `custom-sub-${Date.now()}`,
      schoolName,
      customSchoolName: schoolName === 'อื่น ๆ' ? customSchoolName.trim() : undefined,
      coordinatorName: coordinatorName.trim(),
      coordinatorPhone,
      columnWidth: parsedWidth,
      columnHeight: parsedHeight,
      wallMaterial,
      otherWallMaterial: wallMaterial === WallMaterial.OTHER ? otherWallMaterial.trim() : undefined,
      obstacles,
      otherObstacleDetail: obstacles.hasOther ? otherObstacleDetail.trim() : undefined,
      obstaclePositions: obstacles.isEmpty ? undefined : {
        hasOldFrame: obstacles.hasOldFrame ? obstaclePositions.hasOldFrame : undefined,
        hasText: obstacles.hasText ? obstaclePositions.hasText : undefined,
        hasGateDecor: obstacles.hasGateDecor ? obstaclePositions.hasGateDecor : undefined,
        hasSpeaker: obstacles.hasSpeaker ? obstaclePositions.hasSpeaker : undefined,
        hasOther: obstacles.hasOther ? obstaclePositions.hasOther : undefined,
      },
      imageWide,
      imageLeft,
      imageRight,
      imageReport: blueprintSVG,
      flag: analysis.flag,
      flagReason: analysis.reasons,
      submittedAt: new Date().toISOString(),
      installationPosition,
      frameOffsetY,
      installationFloor: installationFloor.trim(),
      entryRegulations: entryRegulations.trim(),
    };

    // If Google Apps Script Web App URL is configured, sync to Sheets & Drive
    if (googleAppsScriptUrl) {
      // Use text/plain to avoid CORS preflight (OPTIONS) which GAS doesn't handle well
      // but still send valid JSON string in body
      fetch(googleAppsScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify({
          ...newSubmission,
          imageReport: blueprintSVG,
        }),
      })
      .then(() => {
        console.log('Sync request sent to Google Apps Script.');
      })
      .catch((err) => {
        console.error('Error synchronizing with Google API:', err);
      });
    }

    // Delay 1.2s for native user feedback feeling
    setTimeout(() => {
      const updated = [newSubmission, ...submissions];
      setSubmissions(updated);
      setSelectedSubId(newSubmission.id); // auto select in dashboard

      setIsSubmitting(false);
      setShowSuccessModal(true);
      resetForm();
      // Reset form controls
      setInstallationPosition('left');
      setFrameOffsetY(0);
    }, 1500);
  };

  // Delete submission handler (For dashboard management)
  const handleDeleteSubmission = (id: string) => {
    if (confirm('คุณแน่ใจหรือไม่ที่จะลบรายการสำรวจหน้างานชิ้นนี้?')) {
      const updated = submissions.filter((s) => s.id !== id);
      setSubmissions(updated);
      if (selectedSubId === id && updated.length > 0) {
        setSelectedSubId(updated[0].id);
      }
    }
  };

  // Dashboard calculations for statistics and overview
  const filteredSubmissions = submissions.filter((sub) => {
    const schoolTitle = sub.schoolName === 'อื่น ๆ' && sub.customSchoolName ? sub.customSchoolName : sub.schoolName;
    const matchesSearch = schoolTitle.toLowerCase().includes(searchQuery.toLowerCase()) || sub.coordinatorName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRisk = riskFilter === 'all' || sub.flag === riskFilter;
    return matchesSearch && matchesRisk;
  });

  const countRedFlags = submissions.filter((s) => s.flag === 'red').length;
  const countYellowFlags = submissions.filter((s) => s.flag === 'yellow').length;
  const countGreenFlags = submissions.filter((s) => s.flag === 'green').length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-500 selection:text-white" id="main-app">
      {/* Primary Header Layout */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/80 shadow-xs backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-indigo-600/10">
              <ClipboardList className="w-5.5 h-5.5" />
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg text-slate-900 tracking-tight leading-tight">
                ระบบสำรวจติดตั้งกรอบรูปเกียรติยศโรงเรียน
              </h1>
              <span className="text-[10px] sm:text-xs text-indigo-600 font-semibold block uppercase tracking-wider">
                Honorary Frame Site-Survey Hub
              </span>
            </div>
          </div>

          {/* Teacher vs Installer Mode Switch Toggle */}
          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('teacher')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                activeTab === 'teacher'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-indigo-600'
              }`}
              id="tab-teacher"
            >
              <User className="w-4 h-4 shrink-0" />
              <span>โหมดคุณครู (ส่งข้อมูล)</span>
            </button>
            <button
              onClick={() => {
                if (isAdminLoggedIn) {
                  setActiveTab('dashboard');
                } else {
                  setAdminPassword('');
                  setActiveTab('dashboard');
                }
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all relative ${
                activeTab === 'dashboard'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-indigo-600'
              }`}
              id="tab-dashboard"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>หลังบ้าน/ช่างเทคนิค</span>
              {countRedFlags > 0 && isAdminLoggedIn && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white ring-2 ring-white">
                  {countRedFlags}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && !isAdminLoggedIn ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-md mx-auto my-12 bg-white p-8 rounded-3xl border border-slate-200 shadow-2xl text-center space-y-6"
            >
              <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto text-indigo-600 rotate-3">
                <Layers className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 tracking-tight">พื้นที่จำกัดเฉพาะเจ้าหน้าที่</h3>
                <p className="text-sm text-slate-500 mt-2 font-medium">โปรดกรอกรหัสผ่านเพื่อเข้าถึงระบบหลังบ้าน</p>
              </div>
              <form onSubmit={handleAdminLogin} className="space-y-4 text-left">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">รหัสผ่านทางเข้าหลังบ้าน (Admin Password)</label>
                  <input 
                    type="password" 
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="กรอกรหัสผ่านที่นี่..."
                    className="w-full p-3.5 border border-slate-200 rounded-xl bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm font-mono tracking-widest"
                    autoFocus
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl shadow-xl shadow-slate-900/10 hover:bg-slate-800 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>ยืนยันรหัสผ่าน</span>
                </button>
              </form>
            </motion.div>
          ) : activeTab === 'teacher' ? (
            <motion.div
              key="teacher-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Left Form Panel: Multi-step layout */}
              <div className="lg:col-span-7 space-y-8">
                {/* Image Reference Guide Card */}
                <ImageGuide />

                {/* Main Form Entry */}
                <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h2 className="font-bold text-slate-900 text-lg sm:text-xl flex items-center gap-2">
                      <span className="w-2.5 h-5 bg-indigo-600 rounded-sm inline-block" />
                      แบบฟอร์มบันทึกข้อมูลหน้างานเสาโรงเรียน
                    </h2>
                    <p className="text-slate-500 text-xs sm:text-sm mt-1">
                      โปรดกรอกรายละเอียดขนาดและอัปโหลดภาพถ่ายให้ครบทั้ง 3 ช่องด้านล่างเพื่อประเมินความเสี่ยง
                    </p>
                  </div>

                  {/* SECTION 1: ข้อมูลโรงเรียน */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 uppercase tracking-wider text-indigo-600">
                      <School className="w-4.5 h-4.5" /> ส่วนที่ 1: ข้อมูลพื้นฐานโรงเรียน
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* School selection */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">เลือกชื่อโรงเรียน <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <select
                            value={schoolName}
                            onChange={(e) => handleSchoolChange(e.target.value)}
                            className="w-full p-2.5 border border-slate-200 rounded-lg bg-slate-50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 focus:bg-white transition-all appearance-none text-slate-900 font-medium"
                            id="input-school-select"
                            required
                          >
                            <option value="">-- โปรดเลือกโรงเรียน --</option>
                            {SCHOOLS.map((school) => (
                              <option key={school.name} value={school.name}>
                                {school.name}
                              </option>
                            ))}
                            <option value="อื่น ๆ">อื่น ๆ (ระบุเองด้านล่าง)</option>
                          </select>
                          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500 text-[10px]">
                            ▼
                          </div>
                        </div>
                      </div>

                      {/* Custom School Name Input */}
                      {schoolName === 'อื่น ๆ' && (
                        <div className="space-y-1.5">
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">กรอกระบุชื่อโรงเรียน <span className="text-red-500">*</span></label>
                          <input
                            type="text"
                            placeholder="พิมพ์ชื่อโรงเรียนเต็มที่นี่..."
                            value={customSchoolName}
                            onChange={(e) => setCustomSchoolName(e.target.value)}
                            className="w-full p-2.5 border border-slate-200 rounded-lg bg-slate-50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 focus:bg-white transition-all text-slate-900 font-medium"
                            id="input-custom-school"
                            required
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Coordinator name */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">ชื่อผู้ประสานงานหลัก <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                            <User className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="เช่น คุณครูพรพิมล รุ่งสว่าง"
                            value={coordinatorName}
                            onChange={(e) => setCoordinatorName(e.target.value)}
                            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-lg bg-slate-50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 focus:bg-white transition-all text-slate-900 font-medium"
                            id="input-coordinator"
                            required
                          />
                        </div>
                      </div>

                      {/* Coordinator phone */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">เบอร์โทรศัพท์มือถือติดต่อ <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                            <Phone className="w-4 h-4" />
                          </span>
                          <input
                            type="tel"
                            placeholder="เช่น 0812345678"
                            value={coordinatorPhone}
                            onChange={(e) => handlePhoneChange(e.target.value)}
                            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-lg bg-slate-50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 focus:bg-white transition-all text-slate-900 font-mono font-medium"
                            id="input-phone"
                            required
                          />
                        </div>
                        {phoneWarning && (
                          <p className="text-xs text-red-500 font-semibold mt-1" id="phone-warning-msg">{phoneWarning}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Installation Floor */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">จุดติดตั้งอยู่ชั้นไหน / ของอาคารชื่ออะไร? <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                            <MapPin className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="เช่น ชั้น 2 อาคารอำนวยการ"
                            value={installationFloor}
                            onChange={(e) => setInstallationFloor(e.target.value)}
                            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-lg bg-slate-50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 focus:bg-white transition-all text-slate-900 font-medium"
                            required
                          />
                        </div>
                      </div>

                      {/* Entry Regulations */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">มาตรการก่อนเข้าพื้นที่ <span className="text-slate-400 font-normal normal-case">(แลกบัตร/แจ้งล่วงหน้า)</span></label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                            <ShieldCheck className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="เช่น ต้องแลกบัตรปะชาชน, ต้องทำหนังสือแจ้ง"
                            value={entryRegulations}
                            onChange={(e) => setEntryRegulations(e.target.value)}
                            className="w-full pl-10 pr-3.5 py-2.5 border border-slate-200 rounded-lg bg-slate-50 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 focus:bg-white transition-all text-slate-900 font-medium"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 2: ขนาดพื้นที่ และวัสดุ */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 uppercase tracking-wider text-indigo-600">
                      <Maximize2 className="w-4.5 h-4.5" /> ส่วนที่ 2: ขนาดและวัสดุโครงสร้างเสา
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Width input with absolute top label */}
                      <div className="space-y-1">
                        <div className="relative">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider absolute top-1.5 left-3">
                            ความกว้างหน้าเสา (ซม.) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            step="any"
                            placeholder="พิมพ์หน่วยซม. เช่น 140"
                            value={columnWidth}
                            onChange={(e) => handleWidthChange(e.target.value)}
                            className={`w-full pt-5 pb-1.5 px-3 border rounded-lg bg-slate-50 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                              widthWarning 
                                ? 'border-amber-300 focus:border-amber-400 focus:ring-amber-500/10' 
                                : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-600/10'
                            }`}
                            id="input-width"
                            required
                          />
                        </div>
                        <span className="block text-[10px] text-slate-400 leading-normal italic">
                          * วัดเฉพาะพื้นที่ราบเรียบดิ่งตรง ไม่รวมคิ้วบัวหรือขอบม่าน
                        </span>
                        {widthWarning && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-800 mt-1 font-semibold flex gap-2 items-start" id="width-warning-msg">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>{widthWarning}</span>
                          </div>
                        )}
                      </div>

                      {/* Height input with absolute top label */}
                      <div className="space-y-1">
                        <div className="relative">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider absolute top-1.5 left-3">
                            ความสูงเสารวมพื้นถึงฝ้า (ซม.) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            step="any"
                            placeholder="พิมพ์หน่วยซม. เช่น 320"
                            value={columnHeight}
                            onChange={(e) => handleHeightChange(e.target.value)}
                            className={`w-full pt-5 pb-1.5 px-3 border rounded-lg bg-slate-50 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                              heightWarning 
                                ? 'border-amber-300 focus:border-amber-400 focus:ring-amber-500/10' 
                                : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-600/10'
                            }`}
                            id="input-height"
                            required
                          />
                        </div>
                        <span className="block text-[10px] text-slate-400 leading-normal italic">
                          &nbsp;
                        </span>
                        {heightWarning && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-xs text-amber-800 mt-1 font-semibold flex gap-2 items-start" id="height-warning-msg">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>{heightWarning}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Wall material selection */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">วัสดุของผนังเสาหลัก <span className="text-red-500">*</span></label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {[
                          { val: WallMaterial.CONCRETE, label: 'ปูน/คอนกรีต' },
                          { val: WallMaterial.GYPSUM, label: 'ผนังเบา/ยิปซั่ม' },
                          { val: WallMaterial.BRICK, label: 'ผนังอิฐมอญ/บล็อก' },
                          { val: WallMaterial.WOOD_TILE, label: 'ผนังไม้/กระเบื้อง' },
                          { val: WallMaterial.OTHER, label: 'อื่น ๆ' },
                        ].map((item) => (
                          <label
                            key={item.val}
                            onClick={() => setWallMaterial(item.val)}
                            className={`border rounded-lg p-3 text-center cursor-pointer select-none transition-all flex flex-col justify-center items-center h-12 ${
                              wallMaterial === item.val
                                ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm shadow-indigo-100'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100/50 text-slate-600'
                            }`}
                            id={`material-choice-${item.val}`}
                          >
                            <span className="text-xs font-bold">{item.label}</span>
                          </label>
                        ))}
                      </div>
                      {wallMaterial === WallMaterial.OTHER && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-2"
                        >
                          <input
                            type="text"
                            placeholder="ระบุวัสดุผนังของคุณ... (เช่น ผนังกระจก, ผนังหินอ่อน)"
                            value={otherWallMaterial}
                            onChange={(e) => setOtherWallMaterial(e.target.value)}
                            className="w-full p-2.5 border border-slate-200 rounded-lg bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/10 focus:border-indigo-600 transition-all text-slate-900 font-medium"
                            required
                          />
                        </motion.div>
                      )}
                    </div>

                    {/* Choose installation position: Left or Right of stage */}
                    <div className="space-y-2 pt-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
                        ตำแหน่งของเสาเทียบกับตัวเวที <span className="text-red-500">*</span>
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 w-full sm:w-fit font-sans">
                        <button
                          type="button"
                          onClick={() => setInstallationPosition('left')}
                          className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                            installationPosition === 'left'
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-indigo-600'
                          }`}
                        >
                          เสาอยู่ฝั่งซ้ายของเวที
                        </button>
                        <button
                          type="button"
                          onClick={() => setInstallationPosition('right')}
                          className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                            installationPosition === 'right'
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-indigo-600'
                          }`}
                        >
                          เสาอยู่ฝั่งขวาของเวที
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* SECTION 3: เช็กลิสต์สิ่งกีดขวาง */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 uppercase tracking-wider text-indigo-600">
                      <Info className="w-4.5 h-4.5" /> ส่วนที่ 3: เช็กลิสต์วัตถุ/สิ่งกีดขวางบนเสาเดิม
                    </h3>

                    <div className="space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200/60">
                      {[
                        { key: 'hasOldFrame', label: 'มีกรอบรูปเดิม/พระบรมฉายาลักษณ์ติดอยู่' },
                        { key: 'hasText', label: 'มีตัวอักษรไม้/อะคริลิก (คติพจน์) ติดอยู่' },
                        { key: 'hasGateDecor', label: 'มีซุ้มประตูตกแต่งขอบนูนด้านล่าง' },
                        { key: 'hasSpeaker', label: 'มีตู้ลำโพง/เครื่องเสียงบดบังโครงเสา' },
                        { key: 'hasOther', label: 'อื่น ๆ (โปรดระบุรายละเอียด)' },
                        { key: 'isEmpty', label: 'พื้นที่โล่ง ไม่มีสิ่งกีดขวางใดๆ ทั้งสิ้น' },
                      ].map((item) => {
                        const obstacleKey = item.key as keyof Obstacles;
                        const isChecked = obstacles[obstacleKey];
                        return (
                          <div key={item.key} className="space-y-2">
                            <label
                              onClick={() => handleObstacleChange(obstacleKey)}
                              className="flex items-center text-xs sm:text-sm cursor-pointer select-none py-1 text-slate-700 hover:text-slate-900"
                              id={`checkbox-${item.key}`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                readOnly
                                className="mr-2.5 rounded border-slate-300 accent-indigo-600 w-4 h-4"
                              />
                              <span className={isChecked ? 'font-bold text-indigo-700' : ''}>{item.label}</span>
                            </label>

                            {isChecked && obstacleKey === 'hasOther' && (
                              <motion.div 
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="ml-7 pb-2"
                              >
                                <input 
                                  type="text"
                                  placeholder="ระบุสิ่งที่พบ เช่น รอยต่อผนัง, ตู้ไฟ, กราฟิกเดิม..."
                                  value={otherObstacleDetail}
                                  onChange={(e) => setOtherObstacleDetail(e.target.value)}
                                  className="w-full text-xs bg-white border border-slate-200 rounded px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium text-slate-700"
                                />
                              </motion.div>
                            )}

                            {isChecked && obstacleKey !== 'isEmpty' && (
                              <motion.div 
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="ml-7 space-y-3 pb-3 pt-1 border-l-2 border-indigo-100 pl-4"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight w-16">ตำแหน่ง:</span>
                                  <div className="flex gap-1.5">
                                    {['บน', 'กลาง', 'ล่าง'].map((p) => {
                                      const currentVal = (obstaclePositions[obstacleKey] || 'กลาง,กลาง').split(',')[0];
                                      const isSel = currentVal === p;
                                      return (
                                        <button
                                          key={p}
                                          type="button"
                                          onClick={() => handleObstaclePositionChange(obstacleKey, p, 'pos')}
                                          className={`text-[10px] px-3 py-1 rounded-full border transition-all ${
                                            isSel 
                                              ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm' 
                                              : 'bg-white border-slate-200 text-slate-500 hover:border-indigo-300'
                                          }`}
                                        >
                                          {p === 'บน' ? 'ส่วนบน' : p === 'กลาง' ? 'ส่วนกลาง' : 'ส่วนล่าง'}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight w-16">บริเวณ:</span>
                                  <div className="flex gap-1.5">
                                    {['ซ้าย', 'กลาง', 'ขวา'].map((a) => {
                                      const currentVal = (obstaclePositions[obstacleKey] || 'กลาง,กลาง').split(',')[1];
                                      const isSel = currentVal === a;
                                      return (
                                        <button
                                          key={a}
                                          type="button"
                                          onClick={() => handleObstaclePositionChange(obstacleKey, a, 'area')}
                                          className={`text-[10px] px-3 py-1 rounded-full border transition-all ${
                                            isSel 
                                              ? 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-sm' 
                                              : 'bg-white border-slate-200 text-slate-500 hover:border-emerald-300'
                                          }`}
                                        >
                                          {a === 'ซ้าย' ? 'ฝั่งซ้าย' : a === 'กลาง' ? 'ตรงกลาง' : 'ฝั่งขวา'}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* SECTION 4: อัปโหลดรูปภาพ */}
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 uppercase tracking-wider text-indigo-600">
                      <Camera className="w-4.5 h-4.5" /> ส่วนที่ 4: อัปโหลดภาพถ่ายประเมิน (แยกช่องส่ง 3 มุมกล้อง)
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Box 1: Wide Shot */}
                      <div className="space-y-1">
                        <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">1. ภาพเวทีแนวกว้าง (Wide Shot)</span>
                        <div
                          onDragOver={(e) => handleDrag(e, 'wide', true)}
                          onDragLeave={(e) => handleDrag(e, 'wide', false)}
                          onDrop={(e) => handleDrop(e, 'wide')}
                          className={`aspect-[4/3] bg-slate-50 rounded-lg border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all cursor-pointer ${
                            imageWide 
                              ? 'border-emerald-500 bg-emerald-50/10' 
                              : dragActiveWide 
                              ? 'border-indigo-600 bg-indigo-50/20' 
                              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-100/50'
                          }`}
                          id="dropzone-wide"
                        >
                          {imageWide ? (
                            <>
                              <img src={imageWide} alt="Wide shot optimized" className="absolute inset-0 w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-indigo-600/10 flex items-center justify-center">
                                <div className="bg-emerald-500 text-white rounded-full p-1 shadow-sm">
                                  <Check className="w-5 h-5" />
                                </div>
                              </div>
                              <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-all flex flex-col justify-center items-center text-white gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider">เปลี่ยนรูป</span>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setImageWide(''); }}
                                  className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-1.5 text-slate-400 text-center p-2">
                              <Upload className="w-6 h-6 mx-auto text-slate-400" />
                              <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">UPLOAD IMAGE</div>
                              <p className="text-[9px] leading-tight text-slate-400 px-1 font-medium">ลากวางหรือกดเพื่ออัปโหลด</p>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            onChange={(e) => handleFileInputChange(e, 'wide')}
                          />
                        </div>
                      </div>

                      {/* Box 2: Left Column */}
                      <div className="space-y-1">
                        <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">2. เสาฝั่งซ้ายเต็มต้น (Left Column)</span>
                        <div
                          onDragOver={(e) => handleDrag(e, 'left', true)}
                          onDragLeave={(e) => handleDrag(e, 'left', false)}
                          onDrop={(e) => handleDrop(e, 'left')}
                          className={`aspect-[4/3] bg-slate-50 rounded-lg border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all cursor-pointer ${
                            imageLeft 
                              ? 'border-emerald-500 bg-emerald-50/10' 
                              : dragActiveLeft 
                              ? 'border-indigo-600 bg-indigo-50/20' 
                              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-100/50'
                          }`}
                          id="dropzone-left"
                        >
                          {imageLeft ? (
                            <>
                              <img src={imageLeft} alt="Left column optimized" className="absolute inset-0 w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-indigo-600/10 flex items-center justify-center">
                                <div className="bg-emerald-500 text-white rounded-full p-1 shadow-sm">
                                  <Check className="w-5 h-5" />
                                </div>
                              </div>
                              <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-all flex flex-col justify-center items-center text-white gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider">เปลี่ยนรูป</span>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setImageLeft(''); }}
                                  className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-1.5 text-slate-400 text-center p-2">
                              <Upload className="w-6 h-6 mx-auto text-slate-400" />
                              <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">UPLOAD IMAGE</div>
                              <p className="text-[9px] leading-tight text-slate-400 px-1 font-medium">ลากวางหรือกดเพื่ออัปโหลด</p>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            onChange={(e) => handleFileInputChange(e, 'left')}
                          />
                        </div>
                      </div>

                      {/* Box 3: Right Column */}
                      <div className="space-y-1">
                        <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">3. เสาฝั่งขวาเต็มต้น (Right Column)</span>
                        <div
                          onDragOver={(e) => handleDrag(e, 'right', true)}
                          onDragLeave={(e) => handleDrag(e, 'right', false)}
                          onDrop={(e) => handleDrop(e, 'right')}
                          className={`aspect-[4/3] bg-slate-50 rounded-lg border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all cursor-pointer ${
                            imageRight 
                              ? 'border-emerald-500 bg-emerald-50/10' 
                              : dragActiveRight 
                              ? 'border-indigo-600 bg-indigo-50/20' 
                              : 'border-slate-200 hover:border-slate-300 hover:bg-slate-100/50'
                          }`}
                          id="dropzone-right"
                        >
                          {imageRight ? (
                            <>
                              <img src={imageRight} alt="Right column optimized" className="absolute inset-0 w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-indigo-600/10 flex items-center justify-center">
                                <div className="bg-emerald-500 text-white rounded-full p-1 shadow-sm">
                                  <Check className="w-5 h-5" />
                                </div>
                              </div>
                              <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-all flex flex-col justify-center items-center text-white gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider">เปลี่ยนรูป</span>
                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setImageRight(''); }}
                                  className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          ) : (
                            <div className="space-y-1.5 text-slate-400 text-center p-2">
                              <Upload className="w-6 h-6 mx-auto text-slate-400" />
                              <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">UPLOAD IMAGE</div>
                              <p className="text-[9px] leading-tight text-slate-400 px-1 font-medium">ลากวางหรือกดเพื่ออัปโหลด</p>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="absolute inset-0 opacity-0 cursor-pointer"
                            onChange={(e) => handleFileInputChange(e, 'right')}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* FORM SUBMISSION BUTTON */}
                  <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-3 justify-end">
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs sm:text-sm transition-all border border-slate-200"
                    >
                      ล้างแบบฟอร์ม
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={`px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 ${
                        isSubmitting ? 'opacity-85 cursor-not-allowed shadow-none' : ''
                      }`}
                      id="button-submit-survey"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>ระบบกำลังย่อขนาดรูปและบันทึก...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>บันทึกและส่งข้อมูลสำรวจ</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Preview Panel (5 cols) */}
              <div className="lg:col-span-5 space-y-6">
                <ElevationDraft
                  width={parseFloat(columnWidth) || 0}
                  height={parseFloat(columnHeight) || 0}
                  obstacles={obstacles}
                  obstaclePositions={obstaclePositions}
                  wallMaterial={wallMaterial}
                  installationPosition={installationPosition}
                  frameOffsetY={frameOffsetY}
                  isInteractive={true}
                  onToggleObstacle={handleObstacleChange}
                  onFrameOffsetChange={setFrameOffsetY}
                  onPositionChange={setInstallationPosition}
                  title="แปลนจำลองหน้างานและปรับตำแหน่งจริง"
                />

                {/* Smart Tooling list is hidden from teachers per request */}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="dashboard-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >

              {/* Sub-tab Navigation */}
              <div className="flex border-b border-slate-200 bg-white rounded-xl p-1 border gap-1.5 w-full sm:w-fit font-sans">
                <button
                  onClick={() => setDashboardTab('database')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    dashboardTab === 'database'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0" />
                  <span>รายการสำรวจทั้งหมด ({submissions.length})</span>
                </button>
                <button
                  onClick={() => setDashboardTab('calendar')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    dashboardTab === 'calendar'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>ปฏิทินแผนติดตั้ง</span>
                </button>
                <button
                  onClick={() => setDashboardTab('google_integration')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                    dashboardTab === 'google_integration'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>เชื่อมต่อ Google Sheets & Drive</span>
                </button>
              </div>

              {/* Tab Contents */}
              <AnimatePresence mode="wait">
                {dashboardTab === 'database' && (
                  <motion.div
                    key="db-subtab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6"
                  >
                    {/* Left Panel: Search & Submissions list (5 cols) */}
                    <div className="lg:col-span-5 space-y-4">
                      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
                        {/* Search Field */}
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                            <Search className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            placeholder="ค้นหาชื่อโรงเรียน หรือผู้ติดต่อ..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-900 font-medium"
                            id="search-schools"
                          />
                        </div>

                        {/* Filter Badges Row */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                          <span className="text-xs text-slate-400 whitespace-nowrap mr-1">กรอง:</span>
                          {[
                            { val: 'all', label: 'ทั้งหมด' },
                            { val: 'red', label: '🔴 เสี่ยงสูง' },
                            { val: 'yellow', label: '🟡 รื้อถอน' },
                            { val: 'green', label: '🟢 สบายมาก' },
                          ].map((badge) => (
                            <button
                              key={badge.val}
                              onClick={() => setRiskFilter(badge.val as any)}
                              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                                riskFilter === badge.val
                                  ? 'bg-slate-800 text-white font-extrabold'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 font-bold'
                              }`}
                            >
                              {badge.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Submission Cards list */}
                      <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
                        {filteredSubmissions.length > 0 ? (
                          filteredSubmissions.map((sub) => (
                            <SubmissionCard
                              key={sub.id}
                              submission={sub}
                              isSelected={selectedSubId === sub.id}
                              onClick={() => setSelectedSubId(sub.id)}
                            />
                          ))
                        ) : (
                          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
                            ไม่พบข้อมูลสำรวจโรงเรียนตามตัวกรองที่เลือก
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Panel: Detailed survey analysis & elevation visualization (7 cols) */}
                    <div className="lg:col-span-7">
                      {selectedSubmission ? (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                          {/* Detailed Header */}
                          <div className="bg-slate-900 text-white p-6 border-b border-slate-800 flex justify-between items-center">
                            <div>
                              <h3 className="font-bold text-lg sm:text-xl text-white">
                                {selectedSubmission.schoolName === 'อื่น ๆ' && selectedSubmission.customSchoolName
                                  ? selectedSubmission.customSchoolName
                                  : selectedSubmission.schoolName}
                              </h3>
                              <p className="text-slate-400 text-xs mt-1 font-medium">
                                ผู้บันทึก: {selectedSubmission.coordinatorName} | โทร. {selectedSubmission.coordinatorPhone}
                                {selectedSubmission.installationFloor && (
                                  <span className="ml-2 px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                                    ชั้น: {selectedSubmission.installationFloor}
                                  </span>
                                )}
                                {selectedSubmission.entryRegulations && (
                                  <span className="ml-2 px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded border border-amber-100">
                                    มาตรการ: {selectedSubmission.entryRegulations}
                                  </span>
                                )}
                                {selectedSubmission.wallMaterial === WallMaterial.OTHER && selectedSubmission.otherWallMaterial && (
                                  <span className="ml-2 px-1.5 py-0.5 bg-slate-800 rounded text-slate-300">วัสดุอื่น: {selectedSubmission.otherWallMaterial}</span>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleExportPDF(selectedSubmission)}
                                disabled={isExporting}
                                className={`flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-indigo-600/10 cursor-pointer ${
                                  isExporting ? 'opacity-80 cursor-wait' : ''
                                }`}
                                id="btn-export-pdf"
                                title="ดาวน์โหลดรายงาน PDF สำหรับช่างคู่มือติดตั้ง"
                              >
                                {isExporting ? (
                                  <>
                                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>กำลังสร้าง PDF...</span>
                                  </>
                                ) : (
                                  <>
                                    <FileDown className="w-3.5 h-3.5" />
                                    <span>ดาวน์โหลด PDF</span>
                                  </>
                                )}
                              </button>
                              
                              <button
                                onClick={() => handleDeleteSubmission(selectedSubmission.id)}
                                className="p-2 bg-red-950/60 hover:bg-red-900 border border-red-800 text-red-300 rounded-xl transition-all cursor-pointer"
                                title="ลบรายการนี้"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="p-6 space-y-6">
                            {/* Auto-Calculation Risk Categorization Banner */}
                            <div className={`p-4 rounded-xl border flex gap-3 items-start ${
                              selectedSubmission.flag === 'red'
                                ? 'bg-red-50 border-red-200 text-red-900'
                                : selectedSubmission.flag === 'yellow'
                                ? 'bg-amber-50 border-amber-200 text-amber-900'
                                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            }`}>
                              <div className={`w-3 h-3 rounded-full mt-1.5 shrink-0 animate-pulse ${
                                selectedSubmission.flag === 'red' ? 'bg-red-500' : selectedSubmission.flag === 'yellow' ? 'bg-amber-500' : 'bg-emerald-500'
                              }`} />
                              <div className="space-y-1">
                                <h4 className="font-extrabold text-sm">
                                  {selectedSubmission.flag === 'red' 
                                    ? '🚩 ข้อพิจารณาความปลอดภัยระดับ: วิกฤต/เสี่ยงสูง (High Risk Case)' 
                                    : selectedSubmission.flag === 'yellow'
                                    ? '⚠️ ข้อพิจารณาความปลอดภัยระดับ: งานระบบที่ต้องรื้อถอนหน้างาน (Action Required)'
                                    : '✅ ข้อพิจารณาความปลอดภัยระดับ: ติดตั้งได้ปกติ ปลอดภัยสูง (Standard/Clear)'}
                                </h4>
                                {selectedSubmission.flagReason.length > 0 ? (
                                  <ul className="text-xs list-disc pl-4 space-y-1 mt-1.5 leading-relaxed text-slate-700 font-medium">
                                    {selectedSubmission.flagReason.map((reason, rIdx) => (
                                      <li key={rIdx}>{reason}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-xs text-slate-600 mt-1 leading-normal font-medium">
                                    ผนังเสามีความกว้างเหลือเฟือ ไม่มีสิ่งกีดขวางใดๆ สามารถส่งทีมติดตั้งทั่วไปเข้าหน้างานได้ทันที
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Reconstruction of Live Elevation Draft with interactive position/offset toggles */}
                            <ElevationDraft
                              width={selectedSubmission.columnWidth}
                              height={selectedSubmission.columnHeight}
                              obstacles={selectedSubmission.obstacles}
                              obstaclePositions={selectedSubmission.obstaclePositions || {}}
                              wallMaterial={selectedSubmission.wallMaterial}
                              installationPosition={selectedSubmission.installationPosition || 'left'}
                              frameOffsetY={selectedSubmission.frameOffsetY || 0}
                              isInteractive={true}
                              onToggleObstacle={(key) => handleUpdateSubmissionObstacles(selectedSubmission.id, key)}
                              onFrameOffsetChange={(offset) => handleUpdateSubmissionProperty(selectedSubmission.id, 'frameOffsetY', offset)}
                              onPositionChange={(pos) => handleUpdateSubmissionProperty(selectedSubmission.id, 'installationPosition', pos)}
                              title={`แปลนประเมินจำลองและตำแหน่งติดตั้ง (${selectedSubmission.columnWidth}x${selectedSubmission.columnHeight} ซม.)`}
                            />

                            {/* Uploaded Photos Section - High Fidelity Click to Zoom Thumbnails */}
                            <div className="space-y-2.5">
                              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                                <Camera className="w-4 h-4 text-slate-500" />
                                ภาพหลักฐานประกอบการสำรวจหน้างาน (Survey Photo Evidences)
                              </h4>

                              <div className="grid grid-cols-3 gap-3">
                                {[
                                  { src: selectedSubmission.imageWide, title: 'ภาพมุมกว้าง (Wide Shot)' },
                                  { src: selectedSubmission.imageLeft, title: 'เสาฝั่งซ้าย (Left Column)' },
                                  { src: selectedSubmission.imageRight, title: 'เสาฝั่งขวา (Right Column)' },
                                ].map((img, iIdx) => (
                                  <div
                                    key={iIdx}
                                    onClick={() => setLightboxImage({ src: img.src, title: `${selectedSubmission.schoolName} - ${img.title}` })}
                                    className="relative rounded-xl border border-slate-200 overflow-hidden aspect-[4/3] bg-slate-100 group cursor-pointer shadow-xs hover:border-indigo-500 hover:shadow-md transition-all"
                                  >
                                    <img src={img.src} alt={img.title} className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300" />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center text-white">
                                      <Eye className="w-5 h-5" />
                                    </div>
                                    <div className="absolute bottom-0 inset-x-0 bg-slate-900/80 text-[9px] text-slate-300 py-1 text-center font-bold leading-none truncate px-1">
                                      {img.title}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Auto recommended technician tools */}
                            <div className="pt-4 border-t border-slate-100">
                              <ToolRecommendation
                                material={selectedSubmission.wallMaterial}
                                obstacles={selectedSubmission.obstacles}
                              />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 shadow-xs">
                          โปรดเลือกรายการสำรวจทางฝั่งซ้ายเพื่อเปิดดูรายละเอียดประเมินผลเชิงลึก
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {dashboardTab === 'calendar' && (
                  <motion.div
                    key="calendar-subtab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                  >
                    <CalendarSchedule
                      submissions={submissions}
                      onUpdateInstallationDate={handleUpdateInstallationDate}
                      onSelectSubmission={(sub) => {
                        setSelectedSubId(sub.id);
                        setDashboardTab('database');
                      }}
                    />
                  </motion.div>
                )}

                {dashboardTab === 'google_integration' && (
                  <motion.div
                    key="google-subtab"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.15 }}
                  >
                    <GoogleAppsScriptSetup
                      appscriptUrl={googleAppsScriptUrl}
                      onSaveUrl={handleSaveAppscriptUrl}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER METADATA (Architecturally honest, no telemetry, clean copyright only) */}
      <footer className="bg-white border-t border-slate-200 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-slate-400 text-xs">
          <div>
            <p className="font-semibold text-slate-500">ระบบประเมินติดตั้งและสำรวจเกียรติยศโรงเรียน</p>
            <p className="mt-0.5">ออกแบบเพื่อประสิทธิภาพบนโทรศัพท์มือถือและการคำนวณสเกลที่แม่นยำ</p>
          </div>
          <div className="text-right sm:text-right">
            <p>© 2026 Interior & Installation Tech Team. สงวนลิขสิทธิ์</p>
            <p className="mt-0.5 font-mono">เวอร์ชัน 1.4.2 (Stable Build)</p>
          </div>
        </div>
      </footer>

      {/* SUCCESS POPUP MODAL (After teacher submits) */}
      <AnimatePresence>
        {showSuccessModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl border border-slate-100"
              id="success-modal"
            >
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
                <Check className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-bold text-slate-950 text-lg sm:text-xl">ส่งข้อมูลประเมินสำเร็จแล้ว!</h3>
                <p className="text-xs sm:text-sm text-slate-500 leading-normal">
                  ระบบได้ประยุกต์ใช้ Image Optimization เพื่อย่อขนาดภาพมือถือให้กระชับ และคำนวณระยะพิกัดขอบบนเสารวมถึงวิเคราะห์รายการอุปกรณ์จัดเตรียมช่างแบบเรียลไทม์เรียบร้อยแล้ว
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-left space-y-1.5 text-xs">
                <span className="font-bold text-indigo-700 block">💡 ขั้นตอนถัดไปสำหรับคุณครู:</span>
                <p className="text-slate-600 leading-relaxed">
                  ทางทีมช่างและอินทีเรียของบริษัทจะนำพิกัดจำลองนี้ไปวางแผ่นร่าง (Elevation Plan) และติดต่อกลับเพื่อยืนยันวันเข้าติดตั้งหน้างานโดยละเอียดอีกครั้งค่ะ
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedSubmission) {
                      handleExportPDF(selectedSubmission);
                    }
                  }}
                  disabled={isExporting || !selectedSubmission}
                  className={`px-5 py-2.5 bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer ${
                    isExporting ? 'opacity-80 cursor-wait' : ''
                  }`}
                >
                  {isExporting ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-slate-400 border-t-slate-600 rounded-full animate-spin" />
                      <span>กำลังสร้าง PDF...</span>
                    </>
                  ) : (
                    <>
                      <FileDown className="w-4 h-4 text-slate-500" />
                      <span>ดาวน์โหลดรายงาน PDF</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSuccessModal(false);
                    setActiveTab('dashboard'); // take them to dashboard to see their entry
                  }}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center gap-1 shadow-md shadow-indigo-600/10 cursor-pointer"
                >
                  <span>ไปหน้าแดชบอร์ด</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* LIGHTBOX MODAL FOR SURVEY EVIDENCE PHOTOS */}
      <AnimatePresence>
        {lightboxImage && (
          <div
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 cursor-zoom-out"
            onClick={() => setLightboxImage(null)}
          >
            <div className="absolute top-4 right-4 flex gap-2">
              <button
                onClick={() => setLightboxImage(null)}
                className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all border border-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-w-4xl w-full flex flex-col gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <img src={lightboxImage.src} alt={lightboxImage.title} className="w-full max-h-[75vh] object-contain rounded-lg shadow-2xl" />
              <div className="text-center text-white font-medium text-sm sm:text-base">
                {lightboxImage.title}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
