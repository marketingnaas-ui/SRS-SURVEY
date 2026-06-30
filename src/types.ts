/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum WallMaterial {
  CONCRETE = 'concrete',   // คอนกรีตเสริมเหล็ก
  GYPSUM = 'gypsum',       // ผนังเบา / ยิปซั่ม
  WOOD_TILE = 'wood_tile', // ไม้ / กระเบื้อง
  BRICK = 'brick',         // อิฐมอญ / อิฐบล็อก
  OTHER = 'other',         // อื่น ๆ
}

export interface Obstacles {
  hasOldFrame: boolean;   // มีกรอบรูป/พระบรมฉายาลักษณ์เดิมติดอยู่
  hasText: boolean;       // มีตัวอักษรไม้/อะคริลิก (คติพจน์/ปรัชญา) ติดอยู่
  hasGateDecor: boolean;  // มีซุ้มประตูตกแต่งด้านล่าง
  hasSpeaker: boolean;    // มีลำโพงหรือเครื่องเสียงบังเสา
  hasOther: boolean;      // อื่น ๆ (โปรดระบุ)
  isEmpty: boolean;       // พื้นที่โล่ง ไม่มีสิ่งกีดขวาง
}

export interface SurveySubmission {
  id: string;
  schoolName: string;
  customSchoolName?: string;
  coordinatorName: string;
  coordinatorPhone: string;
  columnWidth: number;        // ซม.
  columnHeight: number;       // ซม.
  wallMaterial: WallMaterial;
  otherWallMaterial?: string; // ระบุวัสดุอื่น ๆ
  obstacles: Obstacles;
  obstaclePositions?: {       // ระบุตำแหน่งสิ่งกีดขวาง
    hasOldFrame?: string;
    hasText?: string;
    hasGateDecor?: string;
    hasSpeaker?: string;
    hasOther?: string;
  };
  otherObstacleDetail?: string; // รายละเอียดสิ่งกีดขวางอื่น ๆ
  imageWide: string;          // Optimized base64 image data
  imageLeft: string;          // Optimized base64 image data
  imageRight: string;         // Optimized base64 image data
  imageReport: string;        // SVG Elevation Draft
  flag: 'green' | 'yellow' | 'red';
  flagReason: string[];
  submittedAt: string;
  installationPosition: 'left' | 'right'; // ด้านซ้ายหรือขวาของเวที
  frameOffsetY: number;                   // ระยะเลื่อนกรอบรูปขึ้น-ลง (ซม.)
  installationDate?: string;              // วันที่นัดเข้าติดตั้ง (YYYY-MM-DD)
  installationFloor?: string;             // จุดติดตั้งภาพอยู่ชั้นไหน? ของอาคาร?
  entryRegulations?: string;              // ระเบียบหรือมาตรการก่อนเข้าพื้นที่
}
