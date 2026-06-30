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

export async function exportSurveyToPDF(submission: SurveySubmission): Promise<void> {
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

  // Page 1: Specs, Risk, Blueprint, Obstacles
  const page1Content = `
    <div style="box-sizing: border-box; padding: 32px; color: #1e293b; display: flex; flex-direction: column; height: 1122px; position: relative; border: 12px solid #0f172a; background-color: #ffffff;">
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(to right, #4f46e5, #7c3aed, #ec4899);"></div>
      ${headerHtml}
      
      <!-- ROW 1: INFO & OBSTACLES -->
      <div style="display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 16px; margin-bottom: 16px;">
        <div style="grid-column: span 7 / span 7; background-color: #f8fafc; border-radius: 12px; padding: 16px; border: 1px solid #f1f5f9; box-sizing: border-box;">
          <h3 style="font-size: 11px; font-weight: bold; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px; margin-top: 0;">🏢 ข้อมูลทั่วไป</h3>
          <div style="font-size: 12px; line-height: 1.5;">
            <p style="margin: 4px 0;"><span style="font-weight: bold; color: #64748b; width: 90px; display: inline-block;">โรงเรียน:</span> <span style="font-weight: 900; color: #1e1b4b;">${schoolTitle}</span></p>
            <p style="margin: 4px 0;"><span style="font-weight: bold; color: #64748b; width: 90px; display: inline-block;">ผู้ติดต่อ:</span> ${submission.coordinatorName}</p>
            <p style="margin: 4px 0;"><span style="font-weight: bold; color: #64748b; width: 90px; display: inline-block;">โทรศัพท์:</span> <span style="font-family: monospace;">${submission.coordinatorPhone}</span></p>
            <p style="margin: 4px 0;"><span style="font-weight: bold; color: #64748b; width: 90px; display: inline-block;">ชั้น/อาคาร:</span> ${submission.installationFloor || '-'}</p>
            <p style="margin: 4px 0;"><span style="font-weight: bold; color: #64748b; width: 90px; display: inline-block;">มาตรการ:</span> ${submission.entryRegulations || '-'}</p>
          </div>
          <div style="border-top: 1px solid #e2e8f0; padding-top: 12px; margin-top: 12px;">
            <h3 style="font-size: 11px; font-weight: bold; color: #94a3b8; text-transform: uppercase; margin-bottom: 8px; margin-top: 0;">📏 มิติเสา</h3>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;">
              <div style="background: white; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; text-align: center;">
                <span style="font-size: 8px; color: #94a3b8; display: block;">กว้าง (ซม.)</span>
                <span style="font-size: 12px; font-weight: 800;">${submission.columnWidth}</span>
              </div>
              <div style="background: white; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; text-align: center;">
                <span style="font-size: 8px; color: #94a3b8; display: block;">สูง (ซม.)</span>
                <span style="font-size: 12px; font-weight: 800;">${submission.columnHeight}</span>
              </div>
              <div style="background: white; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; text-align: center; overflow: hidden;">
                <span style="font-size: 8px; color: #94a3b8; display: block;">วัสดุผนัง</span>
                <span style="font-size: 10px; font-weight: 800; color: #4338ca; white-space: nowrap;">${getMaterialLabel(submission.wallMaterial, submission.otherWallMaterial)}</span>
              </div>
            </div>
          </div>
        </div>
        <div style="grid-column: span 5 / span 5; background-color: #f8fafc; border-radius: 12px; padding: 16px; border: 1px solid #f1f5f9; box-sizing: border-box; display: flex; flex-direction: column;">
          <h3 style="font-size: 11px; font-weight: bold; color: #94a3b8; text-transform: uppercase; margin: 0 0 10px 0;">📝 สิ่งกีดขวางบนเสา</h3>
          <div style="display: flex; flex-direction: column; gap: 6px; overflow-y: auto;">
            ${[
              { key: 'hasOldFrame', label: 'กรอบรูปเดิม' },
              { key: 'hasText', label: 'ตัวอักษรไม้' },
              { key: 'hasGateDecor', label: 'ซุ้มประตู' },
              { key: 'hasSpeaker', label: 'ลำโพง' },
              { key: 'hasOther', label: `อื่น ๆ: ${submission.otherObstacleDetail || '-'}` },
              { key: 'isEmpty', label: 'พื้นที่โล่ง' }
            ].filter(item => submission.obstacles[item.key as keyof typeof submission.obstacles] || (item.key === 'isEmpty' && submission.obstacles.isEmpty)).map(item => `
              <div style="display: flex; align-items: flex-start; gap: 6px; background: white; border: 1px solid #e2e8f0; padding: 6px 8px; border-radius: 6px; font-size: 9px;">
                <div style="width: 10px; height: 10px; margin-top: 1px; border-radius: 2px; background: #4f46e5; color: white; display: flex; align-items: center; justify-content: center; font-size: 7px;">✓</div>
                <div style="flex: 1;">
                  <span style="font-weight: bold; color: #1e293b;">${item.label}</span>
                  ${item.key !== 'isEmpty' ? (() => {
                    const raw = submission.obstaclePositions?.[item.key] || 'กลาง,กลาง';
                    const [pos, area] = raw.split(',');
                    return `<span style="display: block; font-size: 8px; color: #64748b; margin-top: 1px;">ตำแหน่ง: ${pos} (${area})</span>`;
                  })() : ''}
                </div>
              </div>
            `).join('')}
            ${(!submission.obstacles.hasOldFrame && !submission.obstacles.hasText && !submission.obstacles.hasGateDecor && !submission.obstacles.hasSpeaker && !submission.obstacles.hasOther && !submission.obstacles.isEmpty) ? '<p style="font-size: 9px; color: #94a3b8; margin: 0;">- ไม่ได้ระบุข้อมูล -</p>' : ''}
          </div>
        </div>
      </div>

      <!-- BLUEPRINT -->
      <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 0px; background: white; flex-grow: 1; display: flex; flex-direction: column;">
        <h3 style="font-size: 11px; font-weight: bold; color: #64748b; text-transform: uppercase; margin: 0 0 12px 0;">📐 ผังระยะติดตั้งจำลอง (Elevation Blueprint)</h3>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; flex-grow: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 10px;">
          <img src="${submission.imageReport}" style="max-width: 100%; max-height: 480px; object-fit: contain; border: 1px solid #cbd5e1; border-radius: 4px; background: white;" />
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px;">
           <div style="padding: 8px; border-radius: 6px; border: 1px solid #e2e8f0; background: #f8fafc; font-size: 10px;">
            <span style="font-weight: 800; font-size: 8px; color: #94a3b8; display: block;">HORIZONTAL CLEARANCE</span>
            ${isWidthTooNarrow ? '🛑 หน้ากว้างไม่พอ' : isMarginTooTight ? `⚠️ ขอบวิกฤต ${marginLeftRight.toFixed(1)} ซม.` : `✅ ขอบเฉลี่ย ${marginLeftRight.toFixed(1)} ซม.`}
          </div>
          <div style="padding: 8px; border-radius: 6px; border: 1px solid #e2e8f0; background: #f8fafc; font-size: 10px;">
            <span style="font-weight: 800; font-size: 8px; color: #94a3b8; display: block;">VERTICAL GUIDELINES</span>
            ${submission.obstacles.hasGateDecor ? '⚠️ มีซุ้มประตู: ติดขยับขึ้น' : '✅ ติดตั้งระดับสายตาปกติ'}
          </div>
        </div>
      </div>

      ${footerHtml}
    </div>
  `;

  // Page 2: Field Photos
  const page2Content = `
    <div style="box-sizing: border-box; padding: 32px; color: #1e293b; display: flex; flex-direction: column; height: 1122px; position: relative; border: 12px solid #0f172a; background-color: #ffffff;">
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 8px; background: linear-gradient(to right, #4f46e5, #7c3aed, #ec4899);"></div>
      ${headerHtml}
      
      <div style="flex-grow: 1; display: flex; flex-direction: column; gap: 16px;">
        <h3 style="font-size: 14px; font-weight: bold; color: #0f172a; text-transform: uppercase; border-left: 4px solid #4f46e5; padding-left: 12px; margin: 16px 0;">📸 หลักฐานภาพถ่ายหน้างาน (Field Photo Evidences)</h3>
        
        <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #f8fafc; flex: 1; display: flex; flex-direction: column;">
          <div style="background: #1e293b; color: white; padding: 6px 16px; font-size: 11px; font-weight: bold;">1. ภาพถ่ายเวทีแนวกว้าง (Wide Angle Shot)</div>
          <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px;">
            <img src="${submission.imageWide}" style="max-width: 100%; max-height: 300px; object-fit: contain; border: 2px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; flex: 1.2;">
          <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #f8fafc; display: flex; flex-direction: column;">
            <div style="background: #4f46e5; color: white; padding: 6px 16px; font-size: 11px; font-weight: bold;">2. เสาฝั่งซ้าย (Left Column)</div>
            <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px;">
              <img src="${submission.imageLeft}" style="max-width: 100%; max-height: 280px; object-fit: contain; border: 2px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
            </div>
          </div>
          <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #f8fafc; display: flex; flex-direction: column;">
            <div style="background: #7c3aed; color: white; padding: 6px 16px; font-size: 11px; font-weight: bold;">3. เสาฝั่งขวา (Right Column)</div>
            <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px;">
              <img src="${submission.imageRight}" style="max-width: 100%; max-height: 280px; object-fit: contain; border: 2px solid white; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" />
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
    await renderPage(page2Content, true);
    
    const cleanSchoolName = schoolTitle.replace(/[^a-zA-Z0-9ก-๙]/g, '_');
    pdf.save(`Survey_Report_V2_${cleanSchoolName}.pdf`);
  } catch (err) {
    console.error('Failed to export survey PDF', err);
    throw err;
  }
}
