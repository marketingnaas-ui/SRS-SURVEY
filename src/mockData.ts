/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SurveySubmission, WallMaterial } from './types';

// Lightweight, responsive SVG-based mock image URLs representing the 3 requested camera angles
export const MOCK_IMAGE_WIDE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="100%" height="100%" fill="%23e0e7ff"/><rect x="100" y="50" width="600" height="350" fill="%23c7d2fe" rx="10"/><rect x="250" y="80" width="300" height="250" fill="%23818cf8" rx="8"/><text x="50%" y="50%" font-family="sans-serif" font-weight="bold" font-size="24" fill="%23312e81" dominant-baseline="middle" text-anchor="middle">ภาพถ่ายเวทีมุมกว้าง (Wide Shot)</text><text x="50%" y="58%" font-family="sans-serif" font-size="14" fill="%234338ca" dominant-baseline="middle" text-anchor="middle">แสดงความสมดุลด้านซ้าย-ขวาของหน้างานจริง</text></svg>`;

export const MOCK_IMAGE_LEFT = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="100%" height="100%" fill="%23ecfdf5"/><rect x="100" y="50" width="200" height="500" fill="%23a7f3d0" rx="4"/><line x1="200" y1="50" x2="200" y2="550" stroke="%23059669" stroke-width="2" stroke-dasharray="5,5"/><text x="50%" y="45%" font-family="sans-serif" font-weight="bold" font-size="18" fill="%23065f46" dominant-baseline="middle" text-anchor="middle">เสาฝั่งซ้าย (Left Column)</text><text x="50%" y="52%" font-family="sans-serif" font-size="12" fill="%23047857" dominant-baseline="middle" text-anchor="middle">เปิดผ้าม่านออกสุดแล้วก่อนถ่าย</text></svg>`;

export const MOCK_IMAGE_RIGHT = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="100%" height="100%" fill="%23fef2f2"/><rect x="100" y="50" width="200" height="500" fill="%23fecaca" rx="4"/><line x1="200" y1="50" x2="200" y2="550" stroke="%23dc2626" stroke-width="2" stroke-dasharray="5,5"/><text x="50%" y="45%" font-family="sans-serif" font-weight="bold" font-size="18" fill="%237f1d1d" dominant-baseline="middle" text-anchor="middle">เสาฝั่งขวา (Right Column)</text><text x="50%" y="52%" font-family="sans-serif" font-size="12" fill="%23991b1b" dominant-baseline="middle" text-anchor="middle">เปิดผ้าม่านออกสุดแล้วก่อนถ่าย</text></svg>`;

export const MOCK_SUBMISSIONS: SurveySubmission[] = [
  {
    id: 'sub-1',
    schoolName: 'โรงเรียนเตรียมอุดมศึกษา',
    coordinatorName: 'คุณครูวิภาดา สมบูรณ์ดี',
    coordinatorPhone: '0812345678',
    columnWidth: 140, // 140 ซม. (เหลือช่องข้างละ (140 - 110) / 2 = 15 ซม.) ปลอดภัยพอดี
    columnHeight: 320,
    wallMaterial: WallMaterial.CONCRETE,
    obstacles: {
      hasOldFrame: true,
      hasText: true,
      hasGateDecor: false,
      hasSpeaker: false,
      hasOther: false,
      isEmpty: false,
    },
    imageWide: MOCK_IMAGE_WIDE,
    imageWideList: [MOCK_IMAGE_WIDE],
    imageLeft: MOCK_IMAGE_LEFT,
    imageRight: MOCK_IMAGE_RIGHT,
    imageReport: '',
    flag: 'yellow',
    flagReason: ['พบตัวอักษรไม้/อะคริลิกติดอยู่บนเสา', 'มีกรอบรูป/พระบรมฉายาลักษณ์เดิมที่ต้องรื้อถอนก่อนติดตั้ง'],
    submittedAt: '2026-06-29T10:30:00.000Z',
    installationPosition: 'left',
    frameOffsetY: 10,
    installationDate: '2026-07-03',
  },
  {
    id: 'sub-2',
    schoolName: 'โรงเรียนสวนกุหลาบวิทยาลัย',
    coordinatorName: 'คุณครูสมเกียรติ สว่างวงศ์',
    coordinatorPhone: '0898765432',
    columnWidth: 120, // 120 ซม. (กว้าง - 110 = 10 ซม. เหลือขอบละ 5 ซม. น้อยกว่า 7.5 ซม. จึงปักธงแดง!)
    columnHeight: 300,
    wallMaterial: WallMaterial.BRICK,
    obstacles: {
      hasOldFrame: false,
      hasText: false,
      hasGateDecor: false,
      hasSpeaker: true,
      hasOther: false,
      isEmpty: false,
    },
    imageWide: MOCK_IMAGE_WIDE,
    imageWideList: [MOCK_IMAGE_WIDE],
    imageLeft: MOCK_IMAGE_LEFT,
    imageRight: MOCK_IMAGE_RIGHT,
    imageReport: '',
    flag: 'red',
    flagReason: [
      'ความกว้างเสา (120 ซม.) แคบมาก เมื่อวางกรอบรูป 110 ซม. จะเหลือระยะขอบข้างละเพียง 5 ซม. (น้อยกว่าเกณฑ์ปลอดภัย 7.5 ซม.) เสี่ยงต่อการติดตั้งเบี้ยวหรือชนขอบ',
      'พบลำโพงหรือเครื่องเสียงบังบริเวณพื้นที่ติดตั้งเสา',
    ],
    submittedAt: '2026-06-29T14:15:00.000Z',
    installationPosition: 'right',
    frameOffsetY: -15,
    installationDate: '2026-07-08',
  },
  {
    id: 'sub-3',
    schoolName: 'โรงเรียนสตรีวิทยา',
    coordinatorName: 'คุณครูกรองแก้ว สุทธิธรรม',
    coordinatorPhone: '0855551234',
    columnWidth: 165, // เหลือช่องข้างละ (165-110)/2 = 27.5 ซม. สบายมาก
    columnHeight: 360,
    wallMaterial: WallMaterial.GYPSUM,
    obstacles: {
      hasOldFrame: false,
      hasText: false,
      hasGateDecor: false,
      hasSpeaker: false,
      hasOther: false,
      isEmpty: true,
    },
    imageWide: MOCK_IMAGE_WIDE,
    imageWideList: [MOCK_IMAGE_WIDE],
    imageLeft: MOCK_IMAGE_LEFT,
    imageRight: MOCK_IMAGE_RIGHT,
    imageReport: '',
    flag: 'green',
    flagReason: [],
    submittedAt: '2026-06-30T09:00:00.000Z',
    installationPosition: 'left',
    frameOffsetY: 0,
    installationDate: '2026-07-15',
  },
];

export const FAMOUS_SCHOOLS = [
  'โรงเรียนเตรียมอุดมศึกษา',
  'โรงเรียนสวนกุหลาบวิทยาลัย',
  'โรงเรียนสตรีวิทยา',
  'โรงเรียนบดินทรเดชา (สิงห์ สิงหเสนี)',
  'โรงเรียนสามเสนวิทยาลัย',
  'โรงเรียนหอวัง',
  'โรงเรียนเทพศิรินทร์',
  'โรงเรียนสตรีวิทยา ๒',
  'โรงเรียนกรุงเทพคริสเตียนวิทยาลัย',
  'โรงเรียนอัสสัมชัญ',
  'โรงเรียนเซนต์คาเบรียล',
  'โรงเรียนมาแตร์เดอีวิทยาลัย',
  'โรงเรียนสาธิตปทุมวัน',
  'โรงเรียนสาธิตจุฬาลงกรณ์มหาวิทยาลัย',
  'โรงเรียนสาธิตแห่งมหาวิทยาลัยเกษตรศาสตร์',
  'โรงเรียนเซนต์โยเซฟคอนเวนต์',
  'โรงเรียนวัฒนาวิทยาลัย',
  'โรงเรียนสาธิต มศว ประสานมิตร',
  'โรงเรียนเบญจมราชูทิศ (นครศรีธรรมราช)',
  'โรงเรียนยุพราชวิทยาลัย (เชียงใหม่)',
  'โรงเรียนขอนแก่นวิทยายน',
  'โรงเรียนอุดรพิทยานุกูล',
  'โรงเรียนหาดใหญ่วิทยาลัย',
  'โรงเรียนนครสวรรค์',
  'โรงเรียนชลราษฎรอำรุง',
  'โรงเรียนระยองวิทยาคม',
  'โรงเรียนราชสีมาวิทยาลัย',
  'โรงเรียนสุรนารีวิทยา',
];
