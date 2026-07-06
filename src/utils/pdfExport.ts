/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { SurveySubmission, WallMaterial } from '../types';
import { getRecommendedTools } from '../utils';

// Helper to translate WallMaterial to Thai text
function getMaterialLabel(material: WallMaterial, otherMaterial?: string): string {
  switch (material) {
    case WallMaterial.CONCRETE:
      return 'คอนกรีต / ปูนฉาบ';
    case WallMaterial.GYPSUM:
      return 'ผนังเบา / ยิปซั่ม';
    case WallMaterial.WOOD_TILE:
      return 'ไม้ / แผ่นลามิเนต / กระเบื้อง';
    case WallMaterial.BRICK:
      return 'อิฐมอญ / อิฐบล็อก';
    case WallMaterial.OTHER:
      return otherMaterial || 'อื่น ๆ';
    default:
      return 'ไม่ระบุ';
  }
}

// Helper to format Date
function formatThaiDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    const months = [
      'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
      'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'
    ];
    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear() + 543; // Buddhist Era
    const time = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.';
    return `${day} ${month} ${year} (${time})`;
  } catch (e) {
    return 'ไม่ทราบวันที่';
  }
}

function getDistanceLabelFromWidth(w: number): string {
  if (w >= 180) return 'ระยะ 1 : ประมาณ 4 เมตร';
  if (w >= 130) return 'ระยะ 2 : ประมาณ 6 เมตร';
  if (w >= 90) return 'ระยะ 3 : ประมาณ 8 เมตร';
  if (w >= 64) return 'ระยะ 4 : ประมาณ 12 เมตร';
  if (w >= 50) return 'ระยะ 5 : ประมาณ 16 เมตร';
  return 'ระยะ 6 : ประมาณ 20 เมตร';
}

export async function exportSurveyToPDF(
  submission: SurveySubmission,
  options?: { save?: boolean; returnDataUrl?: boolean }
): Promise<string | void> {
  const save = options?.save ?? true;
  const returnDataUrl = options?.returnDataUrl ?? false;

  const schoolTitle = submission.schoolName === 'อื่น ๆ' && submission.customSchoolName
    ? submission.customSchoolName
    : submission.schoolName;

  const marginTotal = submission.columnWidth - 110;
  const marginLeftRight = marginTotal > 0 ? marginTotal / 2 : 0;
  const isWidthTooNarrow = marginTotal < 0;
  const isMarginTooTight = marginTotal >= 0 && marginTotal < 15;

  // Header and Footer shared components (inline strings)
  const headerHtml = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 16px; margin-bottom: 16px; margin-top: 4px;">
      <div>
        <span style="font-size: 10px; font-weight: bold; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.1em; display: block; margin-bottom: 4px;">
          TECHNICAL INSTALLATION REPORT & SURVEY MANUAL
        </span>
        <h1 style="font-size: 24px; font-weight: 900; color: #0f172a; margin: 0; line-height: 1.1;">
          รายงานสเปกและผังประเมินสำหรับทีมช่างติดตั้ง
        </h1>
        <p style="font-size: 11px; color: #64748b; margin-top: 6px; margin-bottom: 0; font-weight: 500;">
          คู่มือการทำงานหน้างาน (Technician Manual) สำหรับโครงการติดตั้งกรอบรูปเกียรติยศ
        </p>
      </div>
      <div style="text-align: right;">
        <div style="background-color: #4f46e5; color: #ffffff; font-size: 11px; font-weight: bold; padding: 4px 12px; border-radius: 8px; display: inline-block;">
          ID: SURVEY-${submission.id.substring(submission.id.length - 6).toUpperCase()}
        </div>
        <p style="font-size: 10px; color: #94a3b8; margin-top: 6px; margin-bottom: 0; font-family: monospace;">
          วันที่ส่ง: ${formatThaiDate(submission.submittedAt)}
        </p>
      </div>
    </div>
  `;

  const footerHtml = `
    <div style="display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 12px; margin-top: auto; box-sizing: border-box;">
      <div>
        <p style="font-weight: bold; color: #64748b; margin: 0;">โครงการติดตั้งกรอบรูปเกียรติยศโรงเรียนระดับประเทศ</p>
        <p style="margin: 2px 0 0 0;">รายงานทางเทคนิคสรุปผลอัตโนมัติ (Generated from High Fidelity Site-Survey Hub)</p>
      </div>
      <div style="text-align: right;">
        <p style="font-weight: bold; color: #64748b; margin: 0;">ฝ่ายสถาปัตยกรรมภายในและเทคนิคการติดตั้ง</p>
        <p style="margin: 2px 0 0 0; font-family: monospace;">เวอร์ชัน PDF Export 2.0.0</p>
      </div>
    </div>
  `;

  // Page 1: Specs, Risk, Obstacles
  const flagConfig = {
    green: { color: '#059669', bg: '#ecfdf5', border: '#a7f3d0', label: '✅ สะดวก / ความเสี่ยงต่ำ (Low Risk)' },
    yellow: { color: '#d97706', bg: '#fffbeb', border: '#fde68a', label: '⚠️ ควรระวัง / ความเสี่ยงปานกลาง (Medium Risk)' },
    red: { color: '#dc2626', bg: '#fef2f2', border: '#fecaca', label: '🛑 วิกฤต / ความเสี่ยงสูง (High Risk)' }
  };
  const activeFlag = flagConfig[submission.flag] || flagConfig.green;

  const toolsList = getRecommendedTools(submission.wallMaterial, submission.obstacles);
  const topTools = toolsList.slice(0, 4);

  const page1Content = `
    <div style="box-sizing: border-box; padding: 32px; color: #1e293b; display: flex; flex-direction: column; height: 1122px; position: relative; border: 12px solid #0f172a; background-color: #ffffff; width: 840px;">
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(to right, #4f46e5, #7c3aed, #ec4899);"></div>
      ${headerHtml}
      
      <!-- ROW 1: INFO & COLUMN SPECS -->
      <div style="display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 16px; margin-bottom: 20px; height: 280px; box-sizing: border-box; width: 100%;">
        <div style="grid-column: span 7 / span 7; background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #f1f5f9; box-sizing: border-box; height: 100%;">
          <h3 style="font-size: 12px; font-weight: bold; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; margin-top: 0; border-left: 3px solid #4f46e5; padding-left: 8px;">🏢 ข้อมูลทั่วไป</h3>
          <div style="font-size: 13px; line-height: 1.6;">
            <p style="margin: 6px 0;"><span style="font-weight: bold; color: #64748b; width: 100px; display: inline-block;">โรงเรียน:</span> <span style="font-weight: 900; color: #1e1b4b; font-size: 14px;">${schoolTitle}</span></p>
            <p style="margin: 6px 0;"><span style="font-weight: bold; color: #64748b; width: 100px; display: inline-block;">ผู้ติดต่อ:</span> ${submission.coordinatorName}</p>
            <p style="margin: 6px 0;"><span style="font-weight: bold; color: #64748b; width: 100px; display: inline-block;">โทรศัพท์:</span> <span style="font-family: monospace;">${submission.coordinatorPhone}</span></p>
            <p style="margin: 6px 0;"><span style="font-weight: bold; color: #64748b; width: 100px; display: inline-block;">ชั้น/อาคาร:</span> ${submission.installationFloor || '-'}</p>
            <p style="margin: 6px 0;"><span style="font-weight: bold; color: #64748b; width: 100px; display: inline-block;">มาตรการเข้าพื้นที่:</span> ${submission.entryRegulations || '-'}</p>
          </div>
        </div>
        
        <div style="grid-column: span 5 / span 5; background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #f1f5f9; box-sizing: border-box; height: 100%; display: flex; flex-direction: column; justify-content: space-between;">
          <div>
            <h3 style="font-size: 12px; font-weight: bold; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; margin-top: 0; border-left: 3px solid #4f46e5; padding-left: 8px;">📏 มิติและโครงสร้างเสา</h3>
            <div style="font-size: 12px; line-height: 1.5; color: #334155; margin-bottom: 12px;">
              <p style="margin: 4px 0;"><span style="font-weight: bold; color: #64748b;">วัสดุผนัง:</span> <span style="font-weight: bold; color: #4338ca;">${getMaterialLabel(submission.wallMaterial, submission.otherWallMaterial)}</span></p>
              <p style="margin: 4px 0;"><span style="font-weight: bold; color: #64748b;">ทิศทางติดตั้งเวที:</span> <span style="font-weight: bold;">เสาฝั่ง${submission.installationPosition === 'left' ? 'ซ้าย' : 'ขวา'}</span></p>
            </div>
          </div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; text-align: center; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
              <span style="font-size: 9px; color: #94a3b8; display: block; font-weight: bold; text-transform: uppercase;">ความกว้างเสา</span>
              <span style="font-size: 16px; font-weight: 900; color: #0f172a; margin-top: 2px; display: block;">${submission.columnWidth} <span style="font-size: 11px; font-weight: normal; color: #64748b;">ซม.</span></span>
            </div>
            <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; text-align: center; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
              <span style="font-size: 9px; color: #94a3b8; display: block; font-weight: bold; text-transform: uppercase;">ความสูงเสา</span>
              <span style="font-size: 16px; font-weight: 900; color: #0f172a; margin-top: 2px; display: block;">${submission.columnHeight} <span style="font-size: 11px; font-weight: normal; color: #64748b;">ซม.</span></span>
            </div>
          </div>
        </div>
      </div>

      <!-- ROW 2: OBSTACLES & RISK ASSESSMENT -->
      <div style="display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 16px; margin-bottom: 16px; height: 500px; box-sizing: border-box; width: 100%;">
        <!-- Left Column: Obstacles -->
        <div style="grid-column: span 6 / span 6; background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #f1f5f9; box-sizing: border-box; height: 100%; display: flex; flex-direction: column;">
          <h3 style="font-size: 12px; font-weight: bold; color: #4f46e5; text-transform: uppercase; margin: 0 0 14px 0; border-left: 3px solid #4f46e5; padding-left: 8px;">📝 สิ่งกีดขวางบนเสาหน้างาน</h3>
          <div style="display: flex; flex-direction: column; gap: 8px; overflow-y: auto; flex-grow: 1;">
            ${[
              { key: 'hasOldFrame', label: 'กรอบรูปหรือพระบรมฉายาลักษณ์เดิม' },
              { key: 'hasText', label: 'ตัวอักษรไม้หรืออะคริลิกเดิม' },
              { key: 'hasGateDecor', label: 'ซุ้มประตูตกแต่งขอบเสาด้านล่าง' },
              { key: 'hasSpeaker', label: 'ลำโพงหรือเครื่องเสียงบังเสา' },
              { key: 'hasOther', label: `สิ่งกีดขวางอื่น ๆ: ${submission.otherObstacleDetail || '-'}` },
              { key: 'isEmpty', label: 'พื้นที่โล่ง ไม่มีสิ่งกีดขวางใด ๆ' }
            ].filter(item => submission.obstacles[item.key as keyof typeof submission.obstacles] || (item.key === 'isEmpty' && submission.obstacles.isEmpty)).map(item => `
              <div style="display: flex; align-items: flex-start; gap: 10px; background: white; border: 1px solid #e2e8f0; padding: 10px 12px; border-radius: 8px; font-size: 11px; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
                <div style="width: 14px; height: 14px; margin-top: 1px; border-radius: 4px; background: #4f46e5; color: white; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: bold;">✓</div>
                <div style="flex: 1;">
                  <span style="font-weight: bold; color: #1e293b; font-size: 11.5px;">${item.label}</span>
                  ${item.key !== 'isEmpty' ? (() => {
                    const raw = submission.obstaclePositions?.[item.key] || 'กลาง,กลาง';
                    const [pos, area] = raw.split(',');
                    return `<span style="display: block; font-size: 10px; color: #64748b; margin-top: 3px; font-weight: 500;">พิกัดหน้างาน: แนวตั้ง${pos} (ฝั่ง${area})</span>`;
                  })() : ''}
                </div>
              </div>
            `).join('')}
            ${(!submission.obstacles.hasOldFrame && !submission.obstacles.hasText && !submission.obstacles.hasGateDecor && !submission.obstacles.hasSpeaker && !submission.obstacles.hasOther && !submission.obstacles.isEmpty) ? '<p style="font-size: 11px; color: #94a3b8; margin: 0;">- ไม่มีข้อมูลสิ่งกีดขวางหน้างาน -</p>' : ''}
          </div>
        </div>

        <!-- Right Column: Product Info & Thank you message -->
        <div style="grid-column: span 6 / span 6; background-color: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #f1f5f9; box-sizing: border-box; height: 100%; display: flex; flex-direction: column; justify-content: space-between;">
          <div style="background: white; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; box-sizing: border-box; display: flex; flex-direction: column; flex-grow: 1; margin-bottom: 12px; height: 320px;">
            <h3 style="font-size: 12px; font-weight: bold; color: #4f46e5; text-transform: uppercase; margin: 0 0 10px 0; border-left: 3px solid #4f46e5; padding-left: 8px;">🖼️ ข้อมูลรูปแบบงานติดตั้ง (Installation Art Specs)</h3>
            
            <!-- Mockup Display Container with Dimension Lines -->
            <div style="position: relative; height: 240px; background: #fdfbf7; border: 1px dashed #cbd5e1; border-radius: 8px; display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: 30px 40px 15px 25px;">
              
              <!-- Horizontal Width Line (Top) -->
              <div style="position: absolute; top: 10px; left: 25px; right: 40px; height: 12px; box-sizing: border-box;">
                <!-- Horizontal main line -->
                <div style="position: absolute; top: 5px; left: 0; right: 0; height: 1px; background: #64748b;"></div>
                <!-- Left tick -->
                <div style="position: absolute; top: 0; left: 0; width: 1px; height: 11px; background: #64748b;"></div>
                <!-- Right tick -->
                <div style="position: absolute; top: 0; right: 0; width: 1px; height: 11px; background: #64748b;"></div>
                <!-- Label -->
                <div style="position: absolute; top: -5px; left: 50%; transform: translateX(-50%); background: #fdfbf7; padding: 0 8px; font-size: 10px; font-weight: bold; color: #475569; white-space: nowrap;">
                  ความกว้าง 110 ซม.
                </div>
              </div>

              <!-- Vertical Height Line (Right) -->
              <div style="position: absolute; top: 30px; bottom: 15px; right: 15px; width: 12px; box-sizing: border-box;">
                <!-- Vertical main line -->
                <div style="position: absolute; left: 5px; top: 0; bottom: 0; width: 1px; background: #64748b;"></div>
                <!-- Top tick -->
                <div style="position: absolute; left: 0; top: 0; width: 11px; height: 1px; background: #64748b;"></div>
                <!-- Bottom tick -->
                <div style="position: absolute; left: 0; bottom: 0; width: 11px; height: 1px; background: #64748b;"></div>
                <!-- Label -->
                <div style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%) rotate(90deg); transform-origin: left center; background: #fdfbf7; padding: 2px 4px; font-size: 10px; font-weight: bold; color: #475569; white-space: nowrap; margin-left: -5px;">
                  ความสูง 60 ซม.
                </div>
              </div>

              <!-- Frame Element -->
              <div style="position: relative; width: 100%; height: 100%; max-width: 280px; max-height: 150px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); display: flex; align-items: center; justify-content: center; box-sizing: border-box; overflow: hidden;">
                <!-- Real product image -->
                <img src="https://img1.pic.in.th/images/d72c71d0-8902-4141-b1a6-800bba88f03b.png" style="width: 100%; height: 100%; object-fit: contain; display: block;" referrerpolicy="no-referrer" />
              </div>
            </div>
          </div>

          <div style="background: linear-gradient(135deg, #4f46e5, #6366f1); border: 1px solid #4338ca; border-radius: 12px; padding: 16px; color: white; box-sizing: border-box; height: 130px; display: flex; flex-direction: column; justify-content: center; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
              <span style="font-size: 16px;">🙏</span>
              <span style="font-weight: 800; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #e0e7ff;">ข้อความสำคัญจากทีมงาน</span>
            </div>
            <p style="margin: 0; font-size: 13.5px; font-weight: 800; line-height: 1.5; color: #ffffff;">
              ขอบคุณสำหรับข้อมูล และทางทีมจะติดต่อแจ้งวัน-เวลาเข้าติดตั้งอีกครั้ง
            </p>
          </div>
        </div>
      </div>

      ${footerHtml}
    </div>
  `;

  // Page 2: Actual Wall Simulation (Full portrait page)
  const page2Content = `
    <div style="box-sizing: border-box; padding: 32px; color: #1e293b; display: flex; flex-direction: column; height: 1122px; position: relative; border: 12px solid #0f172a; background-color: #ffffff; width: 840px;">
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(to right, #4f46e5, #7c3aed, #ec4899);"></div>
      ${headerHtml}
      
      <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; background: white; display: flex; flex-direction: column; height: 800px; width: 100%; box-sizing: border-box; margin-bottom: 16px;">
        <h3 style="font-size: 14px; font-weight: bold; color: #4f46e5; text-transform: uppercase; margin: 0 0 16px 0; border-left: 4px solid #4f46e5; padding-left: 10px;">📸 ภาพจำลองตำแหน่งติดตั้งจริง (Actual Wall Simulation)</h3>
        <div style="background: #0f172a; border: 1px solid #1e293b; border-radius: 8px; height: 700px; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 16px; position: relative; box-sizing: border-box;">
          ${submission.imageInstallation ? `
            <div style="position: relative; max-width: 100%; max-height: 660px; display: inline-block;">
              <img src="${submission.imageInstallation}" style="max-width: 100%; max-height: 660px; width: auto; height: auto; border: 1px solid #334155; border-radius: 8px; background: #020617; display: block;" />
              <div style="position: absolute; border: 3px solid #ef4444; background: rgba(239, 68, 68, 0.25); border-radius: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 0 20px rgba(239, 68, 68, 0.75); pointer-events: none; box-sizing: border-box;
                left: ${submission.framePosX ?? 50}%;
                top: ${submission.framePosY ?? 50}%;
                width: ${submission.frameWidth || 110}px;
                height: ${submission.frameHeight || 60}px;
                margin-left: ${-((submission.frameWidth || 110) / 2)}px;
                margin-top: ${-((submission.frameHeight || 60) / 2)}px;
              ">
                <span style="background-color: #ef4444; color: #ffffff; font-family: sans-serif; font-size: 8px; font-weight: bold; padding: 2px 5px; border-radius: 4px; box-shadow: 0 1.5px 3px rgba(0,0,0,0.2); line-height: 1; white-space: nowrap; margin-bottom: 3px;">110×60 ซม.</span>
                <span style="background-color: rgba(15, 23, 42, 0.9); color: #ffffff; font-family: sans-serif; font-size: 6px; padding: 1.5px 5px; border-radius: 2px; text-align: center; line-height: 1; white-space: nowrap;">${getDistanceLabelFromWidth(submission.frameWidth || 110)}</span>
              </div>
            </div>
          ` : `
            <p style="font-size: 11px; color: #94a3b8; margin: 0;">- ไม่มีข้อมูลภาพถ่ายติดตั้ง -</p>
          `}
        </div>
      </div>

      ${footerHtml}
    </div>
  `;

  // Page 3: Elevation Draft Blueprint Layout
  const page3Content = `
    <div style="box-sizing: border-box; padding: 32px; color: #1e293b; display: flex; flex-direction: column; height: 1122px; position: relative; border: 12px solid #0f172a; background-color: #ffffff; width: 840px;">
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(to right, #4f46e5, #7c3aed, #ec4899);"></div>
      ${headerHtml}
      
      <!-- ROW 1: ELEVATION DRAFT BLUEPRINT -->
      <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; background: white; display: flex; flex-direction: column; height: 790px; width: 100%; box-sizing: border-box; margin-bottom: 16px;">
        <h3 style="font-size: 14px; font-weight: bold; color: #4f46e5; text-transform: uppercase; margin: 0 0 16px 0; border-left: 4px solid #4f46e5; padding-left: 10px;">📐 แปลนจำลองแบบติดตั้งจริง (Elevation Draft)</h3>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; height: 600px; display: flex; align-items: center; justify-content: center; overflow: visible; padding: 16px; box-sizing: border-box; margin-bottom: 16px;">
          <img src="${submission.imageReport}" style="max-width: 100%; max-height: 100%; object-fit: contain; border: 1px solid #cbd5e1; border-radius: 6px; background: white; display: block;" />
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; height: 88px; box-sizing: border-box;">
          <div style="padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; background: #f8fafc; font-size: 11px; display: flex; flex-direction: column; justify-content: center; box-sizing: border-box; height: 100%;">
            <span style="font-weight: 800; font-size: 9px; color: #94a3b8; display: block; margin-bottom: 4px; letter-spacing: 0.05em;">HORIZONTAL CLEARANCE (แนวราบ)</span>
            <span style="font-weight: 900; font-size: 13px; color: #1e293b;">${isWidthTooNarrow ? '🛑 หน้ากว้างไม่พอสำหรับการติดตั้ง' : isMarginTooTight ? `⚠️ ขอบวิกฤต ${marginLeftRight.toFixed(1)} ซม.` : `✅ ขอบเฉลี่ย ${marginLeftRight.toFixed(1)} ซม.`}</span>
            <span style="font-size: 10px; color: #64748b; margin-top: 2px;">ระยะที่เหลือซ้าย-ขวาก่อนสุดขอบเสา</span>
          </div>
          <div style="padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; background: #f8fafc; font-size: 11px; display: flex; flex-direction: column; justify-content: center; box-sizing: border-box; height: 100%;">
            <span style="font-weight: 800; font-size: 9px; color: #94a3b8; display: block; margin-bottom: 4px; letter-spacing: 0.05em;">VERTICAL GUIDELINES (แนวดิ่ง)</span>
            <span style="font-weight: 900; font-size: 13px; color: #1e293b;">${submission.obstacles.hasGateDecor ? '⚠️ มีซุ้มประตู: แนะนำติดขยับขึ้นสูง' : `✅ ระดับสายตากึ่งกลางเสา (~${((submission.columnHeight || 300) / 2 + submission.frameOffsetY).toFixed(0)} ซม.)`}</span>
            <span style="font-size: 10px; color: #64748b; margin-top: 2px;">ขอบล่างสูงจากพื้นประมาณ: ${((submission.columnHeight || 300) / 2 + submission.frameOffsetY - 30).toFixed(0)} ซม.</span>
          </div>
        </div>
      </div>

      ${footerHtml}
    </div>
  `;

  // Page 4: Field Photos (Section 3)
  const page4Content = `
    <div style="box-sizing: border-box; padding: 32px; color: #1e293b; display: flex; flex-direction: column; height: 1122px; position: relative; border: 12px solid #0f172a; background-color: #ffffff; width: 840px;">
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(to right, #4f46e5, #7c3aed, #ec4899);"></div>
      ${headerHtml}
      
      <div style="display: flex; flex-direction: column; gap: 20px; height: 800px; box-sizing: border-box;">
        <h3 style="font-size: 14px; font-weight: bold; color: #0f172a; text-transform: uppercase; border-left: 4px solid #4f46e5; padding-left: 12px; margin: 12px 0 4px 0;">📸 รูปถ่ายหน้างาน (Field Photo Evidences)</h3>
        
        <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #f8fafc; height: 380px; display: flex; flex-direction: column; box-sizing: border-box;">
          <div style="background: #1e293b; color: white; padding: 8px 16px; font-size: 11px; font-weight: bold;">1. ภาพเวทีโดยรอบทั้งหมด (มุมกว้าง)</div>
          <div style="flex: 1; display: grid; grid-template-columns: repeat(${submission.imageWideList.length > 2 ? 3 : submission.imageWideList.length || 1}, 1fr); gap: 8px; padding: 12px; box-sizing: border-box;">
            ${(submission.imageWideList && submission.imageWideList.length > 0) ? submission.imageWideList.map(img => `
              <img src="${img}" style="width: 100%; height: 100%; object-fit: cover; border: 2px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
            `).join('') : `
              <div style="grid-column: 1 / -1; display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 11px;">ไม่มีรูปภาพมุมกว้าง</div>
            `}
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; height: 380px; box-sizing: border-box;">
          <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #f8fafc; display: flex; flex-direction: column; box-sizing: border-box;">
            <div style="background: #4f46e5; color: white; padding: 8px 16px; font-size: 11px; font-weight: bold;">2. ภาพเวทีโดยรอบทั้งหมด (เสาฝั่งซ้าย)</div>
            <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box;">
              ${submission.imageLeft ? `
                <img src="${submission.imageLeft}" style="max-width: 100%; max-height: 290px; width: auto; height: auto; border: 2px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
              ` : `
                <div style="color: #94a3b8; font-size: 11px;">ไม่มีรูปเสาฝั่งซ้าย</div>
              `}
            </div>
          </div>
          <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #f8fafc; display: flex; flex-direction: column; box-sizing: border-box;">
            <div style="background: #7c3aed; color: white; padding: 8px 16px; font-size: 11px; font-weight: bold;">3. ภาพเวทีโดยรอบทั้งหมด (เสาฝั่งขวา)</div>
            <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px; box-sizing: border-box;">
              ${submission.imageRight ? `
                <img src="${submission.imageRight}" style="max-width: 100%; max-height: 290px; width: auto; height: auto; border: 2px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
              ` : `
                <div style="color: #94a3b8; font-size: 11px;">ไม่มีรูปเสาฝั่งขวา</div>
              `}
            </div>
          </div>
        </div>
      </div>

      ${footerHtml}
    </div>
  `;

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  // Helper function to render a page
  const renderPage = async (html: string, isLastPage: boolean) => {
    const container = document.createElement('div');
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '-9999px';
    container.style.width = '840px';
    container.style.background = '#ffffff';
    container.style.fontFamily = '"Inter", "Noto Sans Thai", sans-serif';
    container.innerHTML = html;
    document.body.appendChild(container);

    // Wait for images
    const imgs = container.querySelectorAll('img');
    await Promise.all(Array.from(imgs).map(img => {
      return new Promise<void>((resolve) => {
        if (img.complete) resolve();
        else { img.onload = () => resolve(); img.onerror = () => resolve(); }
      });
    }));

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      onclone: (clonedDoc) => {
        // Apply a safe fallback for all oklch colors in the cloned document
        // to prevent html2canvas from crashing on Tailwind v4 styles
        const style = clonedDoc.createElement('style');
        style.innerHTML = `
          * { 
            border-color: #e2e8f0 !important; 
            outline-color: transparent !important;
          }
        `;
        clonedDoc.head.appendChild(style);
      }
    });

    document.body.removeChild(container);

    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    
    if (!isLastPage) {
      pdf.addPage();
    }
  };

  try {
    await renderPage(page1Content, false);
    await renderPage(page2Content, false);
    await renderPage(page3Content, false);
    await renderPage(page4Content, true);
    
    if (save) {
      const cleanSchoolName = schoolTitle.replace(/[^a-zA-Z0-9ก-๙]/g, '_');
      pdf.save(`Survey_Report_V4_${cleanSchoolName}.pdf`);
    }

    if (returnDataUrl) {
      return pdf.output('datauristring');
    }
  } catch (err) {
    console.error('Failed to export survey PDF', err);
    throw err;
  }
}
