/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WallMaterial, Obstacles, SurveySubmission } from './types';

/**
 * Optimizes an uploaded image client-side using Canvas.
 * Scales down the image to a maximum width of 1200px while maintaining the original aspect ratio.
 * Returns a Promise that resolves with the optimized base64 JPEG string.
 */
export function optimizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1200;
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Cannot get 2D context from canvas'));
          return;
        }

        // Draw image and compress to JPEG with 0.82 quality
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

/**
 * Automatically calculates risk flag and reasons based on survey metrics.
 */
export function analyzeSurvey(
  width: number,
  height: number,
  obstacles: Obstacles,
  material: WallMaterial
): { flag: 'green' | 'yellow' | 'red'; reasons: string[] } {
  const reasons: string[] = [];
  let flag: 'green' | 'yellow' | 'red' = 'green';

  // 1. Column Width Check (Frame is 110cm wide)
  // Formula: Column Width - 110cm
  if (width > 0) {
    const margin = width - 110;
    if (margin < 0) {
      flag = 'red';
      reasons.push(`หน้ากว้างเสา (${width} ซม.) แคบกว่าความกว้างของกรอบรูป (110 ซม.) ไม่สามารถติดตั้งกรอบรูปในแนวราบปกติได้`);
    } else if (margin < 15) {
      flag = 'red';
      reasons.push(`ความกว้างเสา (${width} ซม.) แคบเกินไป เหลือระยะขอบซ้าย-ขวาเฉลี่ยเพียงข้างละ ${(margin / 2).toFixed(1)} ซม. (น้อยกว่าขั้นต่ำปลอดภัย 7.5 ซม.) เสี่ยงติดขอบ/เบี้ยวสูงมาก ต้องใช้ช่างผู้เชี่ยวชาญพิเศษ`);
    } else if (width < 130) {
      // Alert caution but not necessarily red if it's borderline
      flag = 'yellow';
      reasons.push(`หน้ากว้างเสา (${width} ซม.) ค่อนข้างพอดี เหลือระยะขอบข้างละประมาณ ${((width - 110) / 2).toFixed(1)} ซม. ต้องวัดระดับตำแหน่งให้แม่นยำ`);
    }
  }

  // 2. Obstacles Check (If any obstacles, upgrade flag to yellow at least)
  if (obstacles.hasOldFrame) {
    if (flag !== 'red') flag = 'yellow';
    reasons.push('ตรวจพบกรอบรูป/พระบรมฉายาลักษณ์เดิม: จำเป็นต้องขนย้ายรื้อถอนและอุดรอยเจาะเดิมหน้างาน');
  }
  if (obstacles.hasText) {
    if (flag !== 'red') flag = 'yellow';
    reasons.push('ตรวจพบตัวอักษรไม้/อะคริลิกเดิม: ต้องเตรียมเครื่องมือแซะกาวสองหน้าและทำความสะอาดคราบปูน');
  }
  if (obstacles.hasSpeaker) {
    if (flag !== 'red') flag = 'yellow';
    reasons.push('ตรวจพบลำโพงหรือเครื่องเสียงบดบัง: ต้องใช้บันไดสูงและช่างเทคนิคย้ายตำแหน่งชั่วคราวหรือหาจุดเจาะหลบสายไฟ');
  }
  if (obstacles.hasGateDecor) {
    if (flag !== 'red') flag = 'yellow';
    reasons.push('ตรวจพบซุ้มประตูตกแต่งด้านล่าง: จำกัดพื้นที่ติดตั้งแนวตั้ง กรอบรูปต้องขยับขึ้นสูงกว่าปกติ');
  }
  if (obstacles.hasOther) {
    if (flag !== 'red') flag = 'yellow';
    reasons.push('ตรวจพบสิ่งกีดขวางอื่น ๆ: ฝ่ายติดตั้งต้องตรวจสอบรายละเอียดเพิ่มเติมหน้างาน');
  }

  // 3. Height limitation check (Frame is 60cm tall, usually installed at eye level ~150-210cm)
  if (height > 0 && height < 120) {
    flag = 'red';
    reasons.push(`ความสูงเสา (${height} ซม.) ต่ำเกินไปสำหรับติดตั้งกรอบแนวตั้งขนาด 60 ซม. ร่วมกับระยะปลอดภัยของพื้น`);
  }

  return { flag, reasons };
}

/**
 * Returns list of specific tools needed based on wall material and obstacles.
 */
export interface ToolItem {
  name: string;
  category: 'core' | 'material' | 'obstacle';
  description: string;
}

export function getRecommendedTools(material: WallMaterial, obstacles: Obstacles): ToolItem[] {
  const tools: ToolItem[] = [
    // Core Tools (Always required)
    { name: 'ตลับเมตรเหล็กอุตสาหกรรม', category: 'core', description: 'วัดระยะกึ่งกลางและระยะความสูงของเสาให้แม่นยำ' },
    { name: 'เครื่องวัดระดับน้ำเลเซอร์ (360 องศา)', category: 'core', description: 'จับระดับแนวดิ่งและแนวราบ ป้องกันกรอบรูปเอียง' },
    { name: 'ดินสอดำเขียนแบบ / เทปกระดาษกาวย่น', category: 'core', description: 'สำหรับมาร์กจุดเจาะพุกโดยไม่ทิ้งคราบบนผนังจริง' },
    { name: 'ไม้กวาดหรืองัดอเนกประสงค์ & ผ้าไมโครไฟเบอร์', category: 'core', description: 'ทำความสะอาดฝุ่นปูนหลังเจาะผนังและคราบสกปรกหน้างาน' },
  ];

  // Material-Specific Tools
  switch (material) {
    case WallMaterial.CONCRETE:
      tools.push(
        { name: 'สว่านกระแทกไฟฟ้าโรตารี่', category: 'material', description: 'สำหรับเจาะผนังคอนกรีตหล่อสำเร็จและเสาเข็มที่แข็งตัวสูง' },
        { name: 'ดอกสว่านเจาะคอนกรีตคาร์ไบด์ ขนาด 6.5 มม.', category: 'material', description: 'เจาะผนังปูนคอนกรีตได้รวดเร็ว ไม่แตกหัก' },
        { name: 'พุกพลาสติกเกรด A ขนาด No.7 & สกรูเกลียวเหล็ก', category: 'material', description: 'ยึดเหนี่ยวรับน้ำหนักกรอบรูปบนเสาปูนได้สูงสุด' },
        { name: 'ค้อนเหล็กตอกพุก', category: 'material', description: 'สำหรับตอกพุกพลาสติกให้จมเสมอกับผิวหน้าคอนกรีต' }
      );
      break;
    case WallMaterial.GYPSUM:
      tools.push(
        { name: 'เครื่องตรวจหาโครงคร่าวโลหะ/ไม้ (Stud Finder)', category: 'material', description: 'หาตำแหน่งโครงซีลายน์ภายในผนังเบาเพื่อยึดสกรูหลักเพิ่มความแข็งแรง' },
        { name: 'พุกผีเสื้อยิปซั่มโลหะ (พุกร่ม)', category: 'material', description: 'ใช้กางยึดด้านหลังแผ่นยิปซั่มเพื่อป้องกันสกรูรูดหรือร่วงหล่น' },
        { name: 'ไขควงไฟฟ้าปรับระดับแรงบิด (Torque Screw)', category: 'material', description: 'ช่วยขันสกรูเบาๆ เพื่อไม่ให้แผ่นยิปซั่มยุบตัวเสียหาย' }
      );
      break;
    case WallMaterial.BRICK:
      tools.push(
        { name: 'สว่านไฟฟ้าปรับรอบกระแทกขนาดเล็ก', category: 'material', description: 'ป้องกันไม่ให้อิฐบล็อกหรืออิฐมอญแตกหักพังทลายด้านใน' },
        { name: 'ดอกสว่านเจาะปูนชุบแข็งพิเศษ 6 มม.', category: 'material', description: 'ใช้เจาะอิฐบล็อกหรือร่องปูนฉาบ' },
        { name: 'พุกพลาสติก No.6 พร้อมแหวนรองเหล็ก', category: 'material', description: 'ช่วยกระจายน้ำหนักของกรอบรูปเพื่อป้องกันรอยร้าวบนอิฐบล็อก' }
      );
      break;
    case WallMaterial.WOOD_TILE:
      tools.push(
        { name: 'ดอกสว่านเจาะกระจกและกระเบื้องเซรามิก', category: 'material', description: 'ดอกสว่านปลายหอกสำหรับเปิดผิวหน้ากระเบื้องโดยไม่ทำให้ผิวแตกร้าว' },
        { name: 'เทปหนังสัตว์หรือกระดาษกาวแปะผิวหน้าก่อนเจาะ', category: 'material', description: 'ป้องกันปลายดอกสว่านลื่นไถลขูดขีดกระเบื้องเป็นรอย' },
        { name: 'สกรูเกลียวปล่อยสำหรับยึดเนื้อไม้/เหล็กหนา', category: 'material', description: 'สำหรับกรณีผนังเสาตกแต่งด้วยไม้จริงหรือแผ่นลามิเนต' }
      );
      break;
    case WallMaterial.OTHER:
      tools.push(
        { name: 'ชุดสว่านกระแทกอเนกประสงค์', category: 'material', description: 'สว่านที่สามารถสลับโหมดการเจาะได้หลายรูปแบบ' },
        { name: 'พุกพลาสติกและสกรูหลายขนาด', category: 'material', description: 'เตรียมพุกสำรองหลายขนาดเพื่อรองรับวัสดุผนังที่ไม่ทราบแน่ชัด' }
      );
      break;
  }

  // Obstacle-Specific Tools
  if (obstacles.hasOldFrame) {
    tools.push(
      { name: 'เกรียงเหล็กถอดถอน & ประแจขันพุกเหล็กเดิม', category: 'obstacle', description: 'สำหรับงัดโครงกรอบรูปโบราณและคลายพุกเหล็กเก่าที่ฝังลึก' },
      { name: 'ปูนพลาสเตอร์ / เคมีโป๊วอุดรอยแตกผนัง (Wall Putty)', category: 'obstacle', description: 'อุดรูเจาะและรอยร้าวเดิมหลังการถอดถอนพุกเพื่อความเรียบร้อย' }
    );
  }
  if (obstacles.hasText) {
    tools.push(
      { name: 'เครื่องเป่าลมร้อนอุณหภูมิสูง (Heat Gun)', category: 'obstacle', description: 'ใช้พ่นความร้อนอ่อนๆ ละลายกาวสองหน้าอะคริลิกให้ลอกอักษรได้ไม่ทำลายพื้นผิวสี' },
      { name: 'เส้นเอ็นตกปลาไนลอน หรือสายสลิงจิ๋ว', category: 'obstacle', description: 'ใช้รูดปาดหลังแผ่นตัวอักษรเพื่อตัดเนื้อกาวหนาๆ ออกอย่างประณีต' },
      { name: 'น้ำยาขจัดคราบกาวส้ม (Glue Cleaner / Citrus-based)', category: 'obstacle', description: 'สเปรย์ขจัดคราบยางกาวสองหน้าแบบหนาให้ละลายสะอาดหมดจด' }
    );
  }
  if (obstacles.hasSpeaker) {
    tools.push(
      { name: 'ชุดไขควงหัวแฉก/หกเหลี่ยมช่างไฟฟ้า', category: 'obstacle', description: 'สำหรับคลายตัวล็อคสายไฟ ขาแขวนลำโพง หรือย้ายบล็อกสัญญาณ' },
      { name: 'ไขควงวัดไฟดิจิทัล (Voltage Detector)', category: 'obstacle', description: 'เช็กแนวสายไฟที่ฝังใต้เสาคอนกรีตบริเวณลำโพงเพื่อความปลอดภัยจากการถูกไฟดูด' }
    );
  }
  if (obstacles.hasGateDecor) {
    tools.push(
      { name: 'โฟมกันกระแทก EVA หรือแผ่นยางคลุมพื้นช่าง', category: 'obstacle', description: 'ใช้วางคลุมซุ้มประตูด้านล่างและพื้นหน้างาน ป้องกันเศษปูนเจาะหรือหัวสว่านตกกระแทกผิวงานศิลปะ' }
    );
  }

  return tools;
}

/**
 * Generates an SVG string representation of the 2D installation blueprint
 */
export function generateBlueprintSVG(
  width: number,
  height: number,
  obstacles: Obstacles,
  obstaclePositions: Record<string, string>,
  material: WallMaterial,
  position: 'left' | 'right',
  offsetY: number
): string {
  const safeWidth = Math.max(50, isNaN(width) || width <= 0 ? 150 : width);
  const safeHeight = Math.max(100, isNaN(height) || height <= 0 ? 300 : height);

  const FRAME_WIDTH = 110;
  const FRAME_HEIGHT = 60;
  
  const maxOffset = (safeHeight - FRAME_HEIGHT) / 2;
  const clampedOffsetY = Math.max(-maxOffset, Math.min(maxOffset, offsetY));
  const centerHeight = (safeHeight / 2) + clampedOffsetY;
  
  const marginLeftRight = (safeWidth - FRAME_WIDTH) / 2;
  const bottomHeight = centerHeight - (FRAME_HEIGHT / 2);
  const topHeight = safeHeight - (centerHeight + (FRAME_HEIGHT / 2));

  // Visual layout dimensions
  const viewWidth = 600;
  const viewHeight = 600;
  
  // Calculate rendering scale
  const padding = 80;
  const usableWidth = viewWidth - padding * 2;
  const usableHeight = viewHeight - padding * 2;
  const isTall = safeHeight >= safeWidth;
  const scale = isTall ? usableHeight / safeHeight : usableWidth / safeWidth;

  const colW = safeWidth * scale;
  const colH = safeHeight * scale;
  const colX = (viewWidth - colW) / 2;
  const colY = (viewHeight - colH) / 2;

  const frameW = FRAME_WIDTH * scale;
  const frameH = FRAME_HEIGHT * scale;
  const frameX = colX + (colW - frameW) / 2;
  // SVG coordinates: y is 0 at top, so center position from floor (bottom) is colY + colH - (centerHeight * scale)
  const frameY = colY + colH - (centerHeight * scale) - (frameH / 2);

  let materialText = 'คอนกรีต';
  if (material === WallMaterial.GYPSUM) materialText = 'ยิปซั่ม';
  if (material === WallMaterial.BRICK) materialText = 'อิฐมอญ/บล็อก';
  if (material === WallMaterial.WOOD_TILE) materialText = 'ผนังไม้/กระเบื้อง';
  if (material === WallMaterial.OTHER) materialText = 'อื่น ๆ';

  const positionText = position === 'left' ? 'เสาฝั่งซ้ายเวที' : 'เสาฝั่งขวาเวที';

  // Build the SVG code
  const svg = `<svg width="${viewWidth}" height="${viewHeight}" viewBox="0 0 ${viewWidth} ${viewHeight}" xmlns="http://www.w3.org/2000/svg">
    <!-- Background -->
    <rect width="100%" height="100%" fill="#f8fafc" />
    <path d="M0,0 L${viewWidth},0 L${viewWidth},${viewHeight} L0,${viewHeight} Z" fill="none" stroke="#e2e8f0" stroke-width="1" />
    
    <!-- Title -->
    <text x="30" y="40" font-family="'Noto Sans Thai', sans-serif" font-weight="bold" font-size="16" fill="#0f172a">แปลนจำลองแบบติดตั้งจริง (Elevation Draft)</text>
    <text x="30" y="60" font-family="'Noto Sans Thai', sans-serif" font-size="11" fill="#64748b">ตำแหน่ง: ${positionText} | วัสดุ: ${materialText} | ขนาด: ${safeWidth} x ${safeHeight} ซม.</text>
    
    <!-- Dimension indicators for column -->
    <line x1="${colX}" y1="${colY - 25}" x2="${colX + colW}" y2="${colY - 25}" stroke="#4f46e5" stroke-width="1" />
    <path d="M${colX},${colY - 28} L${colX - 3},${colY - 25} L${colX},${colY - 22}" fill="none" stroke="#4f46e5" stroke-width="1" />
    <path d="M${colX + colW},${colY - 28} L${colX + colW + 3},${colY - 25} L${colX + colW},${colY - 22}" fill="none" stroke="#4f46e5" stroke-width="1" />
    <text x="${colX + colW / 2}" y="${colY - 32}" font-family="sans-serif" font-size="10" fill="#1e1b4b" text-anchor="middle" font-weight="bold">${safeWidth} cm</text>

    <line x1="${colX - 35}" y1="${colY}" x2="${colX - 35}" y2="${colY + colH}" stroke="#4f46e5" stroke-width="1" />
    <path d="M${colX - 38},${colY} L${colX - 35},${colY - 3} L${colX - 32},${colY}" fill="none" stroke="#4f46e5" stroke-width="1" />
    <path d="M${colX - 38},${colY + colH} L${colX - 35},${colY + colH + 3} L${colX - 32},${colY + colH}" fill="none" stroke="#4f46e5" stroke-width="1" />
    <text x="${colX - 45}" y="${colY + colH / 2}" font-family="sans-serif" font-size="10" fill="#1e1b4b" text-anchor="middle" font-weight="bold" transform="rotate(-90 ${colX - 45} ${colY + colH / 2})">${safeHeight} cm</text>

    <!-- Column -->
    <rect x="${colX}" y="${colY}" width="${colW}" height="${colH}" fill="#e2e8f0" fill-opacity="0.5" stroke="#94a3b8" stroke-width="1.5" rx="4" />
    <line x1="${colX + 5}" y1="${colY}" x2="${colX + 5}" y2="${colY + colH}" stroke="#6366f1" stroke-width="0.5" stroke-opacity="0.3" />
    <line x1="${colX + colW - 5}" y1="${colY}" x2="${colX + colW - 5}" y2="${colY + colH}" stroke="#6366f1" stroke-width="0.5" stroke-opacity="0.3" />

    <!-- Obstacles on column -->
    ${(() => {
      let obstaclesSvg = '';
      
      const renderObstacle = (key: string, label: string, color: string, textColor: string, isSmall = false) => {
        const hasKey = obstacles[key as keyof Obstacles];
        if (!hasKey) return '';
        
        const raw = obstaclePositions[key] || 'กลาง,กลาง';
        const [pos, area] = raw.split(',');
        
        let x = colX;
        let y = colY;
        let w = colW * 0.8;
        let h = colH * 0.15;
        
        if (isSmall) {
          w = 50;
          h = 50;
        }

        // Vertical positioning
        if (pos === 'บน') y = colY + 10;
        else if (pos === 'ล่าง') y = colY + colH - h - 10;
        else y = colY + (colH - h) / 2;
        
        // Horizontal positioning
        if (area === 'ซ้าย') x = colX + 10;
        else if (area === 'ขวา') x = colX + colW - w - 10;
        else x = colX + (colW - w) / 2;

        return `
          <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" fill-opacity="0.7" stroke="${textColor}" stroke-width="1" rx="4" />
          <text x="${x + w / 2}" y="${y + h / 2 + 4}" font-family="'Noto Sans Thai', sans-serif" font-size="${isSmall ? 8 : 9}" fill="${textColor}" text-anchor="middle" font-weight="bold">${label}</text>
        `;
      };

      obstaclesSvg += renderObstacle('hasOldFrame', 'กรอบรูปเดิม', '#ffffff', '#64748b');
      obstaclesSvg += renderObstacle('hasText', 'อักษรไม้/อะคริลิก', '#e0e7ff', '#4338ca');
      obstaclesSvg += renderObstacle('hasGateDecor', 'ซุ้มประตู', '#ffffff', '#d97706');
      obstaclesSvg += renderObstacle('hasSpeaker', 'ลำโพง', '#fffbeb', '#78350f', true);
      obstaclesSvg += renderObstacle('hasOther', 'อื่น ๆ', '#f1f5f9', '#475569');

      return obstaclesSvg;
    })()}

    <!-- The Honorary Frame -->
    ${safeWidth >= 110 ? `
      <rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameH}" fill="#fef3c7" stroke="#78350f" stroke-width="3" rx="1" />
      <text x="${frameX + frameW / 2}" y="${frameY + frameH / 2}" font-family="'Noto Sans Thai', sans-serif" font-weight="bold" font-size="10" fill="#78350f" text-anchor="middle">กรอบรูป</text>
      <text x="${frameX + frameW / 2}" y="${frameY + frameH / 2 + 12}" font-family="sans-serif" font-size="7" fill="#92400e" text-anchor="middle" font-weight="bold">110 x 60 cm</text>
      
      <!-- Side Margin Indicator -->
      <line x1="${frameX + frameW}" y1="${frameY + frameH / 2}" x2="${colX + colW}" y2="${frameY + frameH / 2}" stroke="#e11d48" stroke-width="1.5" />
      <path d="M${colX + colW - 3},${frameY + frameH / 2 - 3} L${colX + colW},${frameY + frameH / 2} L${colX + colW - 3},${frameY + frameH / 2 + 3}" fill="none" stroke="#e11d48" stroke-width="1" />
      <rect x="${frameX + frameW + 5}" y="${frameY + frameH / 2 - 8}" width="35" height="16" fill="#f8fafc" rx="2" />
      <text x="${frameX + frameW + 22}" y="${frameY + frameH / 2 + 4}" font-family="sans-serif" font-size="10" fill="#e11d48" text-anchor="middle" font-weight="bold">${marginLeftRight.toFixed(0)}cm</text>
    ` : `
      <rect x="${colX + 10}" y="${colY + colH / 2 - 20}" width="${colW - 20}" height="40" fill="#ef4444" rx="4" />
      <text x="${colX + colW / 2}" y="${colY + colH / 2 + 5}" font-family="'Noto Sans Thai', sans-serif" font-weight="bold" font-size="10" fill="#ffffff" text-anchor="middle">หน้าเสาแคบเกินไป</text>
    `}

    <!-- Installation Metrics Summary at Bottom -->
    <rect x="30" y="${viewHeight - 55}" width="${viewWidth - 60}" height="40" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" rx="8" />
    <text x="45" y="${viewHeight - 30}" font-family="'Noto Sans Thai', sans-serif" font-size="10" fill="#64748b">ระยะขอบล่างจากพื้น: <tspan fill="#0f172a" font-weight="bold">${bottomHeight.toFixed(0)} ซม.</tspan></text>
    <text x="220" y="${viewHeight - 30}" font-family="'Noto Sans Thai', sans-serif" font-size="10" fill="#64748b">กึ่งกลาง: <tspan fill="#4f46e5" font-weight="bold">${centerHeight.toFixed(0)} ซม.</tspan></text>
    <text x="375" y="${viewHeight - 30}" font-family="'Noto Sans Thai', sans-serif" font-size="10" fill="#64748b">ขอบบนถึงเพดาน: <tspan fill="#0f172a" font-weight="bold">${topHeight.toFixed(0)} ซม.</tspan></text>
  </svg>`;

  // Convert SVG to Base64 for better compatibility with Google Drive saving
  try {
    // Robust base64 encoding for Unicode characters
    const base64 = btoa(unescape(encodeURIComponent(svg)));
    return `data:image/svg+xml;base64,${base64}`;
  } catch (e) {
    console.error('Failed to generate SVG base64', e);
    // If btoa fails, try a more direct approach or return empty
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
}
