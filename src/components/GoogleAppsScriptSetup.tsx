/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Database, Copy, Check, ExternalLink, HelpCircle, Save, Sparkles } from 'lucide-react';

interface GoogleAppsScriptSetupProps {
  appscriptUrl: string;
  onSaveUrl: (url: string) => void;
}

export const GoogleAppsScriptSetup: React.FC<GoogleAppsScriptSetupProps> = ({
  appscriptUrl,
  onSaveUrl,
}) => {
  const [urlInput, setUrlInput] = useState(appscriptUrl);
  const [isCopied, setIsCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const googleAppsScriptCode = `/**
 * Google Apps Script สำหรับรับข้อมูลระบบสำรวจหน้างานเกียรติยศโรงเรียน
 * บันทึกลง Google Sheet และบันทึกรูปภาพแยกโฟลเดอร์ตามชื่อโรงเรียนใน Google Drive อัตโนมัติ
 * 
 * วิธีการติดตั้ง:
 * 1. เปิด Google Sheets ใหม่ -> ไปที่เมนู "ส่วนขยาย" (Extensions) -> "Apps Script"
 * 2. คัดลอกโค้ดนี้ทั้งหมดไปวางแทนที่โค้ดเก่าในโปรแกรมแก้ไข
 * 3. กดบันทึก (ปุ่มไอคอนแผ่นดิสก์)
 * 4. กดปุ่ม "การทำให้ใช้งานได้" (Deploy) ด้านบนขวา -> เลือก "การทำให้ใช้งานได้ใหม่" (New deployment)
 * 5. เลือกประเภทเป็น "เว็บแอป" (Web app)
 *    - คำอธิบาย: ระบบสำรวจเสาโรงเรียน
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): เลือก "ทุกคน" (Anyone)
 * 6. กด "การทำให้ใช้งานได้" (Deploy) -> กดยอมรับสิทธิ์การเข้าถึงบัญชี (Authorize Access)
 * 7. คัดลอก "URL ของเว็บแอป" (Web App URL) มาวางในกล่องตั้งค่าหน้าระบบนี้
 */

function doPost(e) {
  try {
    // กำหนดประเภท CORS ให้รองรับการเรียกจากเว็บบราวเซอร์ภายนอก
    var output = ContentService.createTextOutput();
    output.setMimeType(ContentService.MimeType.JSON);
    
    if (!e || !e.postData || !e.postData.contents) {
      return output.setContent(JSON.stringify({ status: "error", message: "No data payload received" }));
    }
    
    var data = JSON.parse(e.postData.contents);
    
    // 1. เปิด Google Sheet ที่ใช้บันทึก (เลือกแผ่นงานแรก)
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      return output.setContent(JSON.stringify({ status: "error", message: "Spreadsheet not found. Please ensure this script is created from Extensions > Apps Script inside your Google Sheet." }));
    }
    
    // เลือกแผ่นงานที่ชื่อ "SurveyData" หรือถ้าไม่มีให้ใช้แผ่นแรก
    var sheetName = "รายการสำรวจหน้างาน";
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.getSheets()[0];
      sheet.setName(sheetName);
    }
    
    // หากเพิ่งสร้างชีตใหม่และไม่มีหัวตาราง ให้สร้างหัวตารางก่อน
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "รหัสบันทึก (Submission ID)",
        "วันที่สำรวจ (Submitted At)",
        "ชื่อโรงเรียน (School Name)",
        "ผู้ประสานงาน (Coordinator)",
        "เบอร์โทรศัพท์ (Phone)",
        "กว้างเสา (Width cm)",
        "สูงเสา (Height cm)",
        "วัสดุผนัง (Wall Material)",
        "วัสดุอื่น ๆ (Other Material)",
        "ตำแหน่งเวที (Stage Side)",
        "ชั้น/อาคาร (Floor/Building)",
        "มาตรการเข้าพื้นที่ (Entry Regulations)",
        "รายละเอียดสิ่งกีดขวาง (Obstacles)",
        "ระยะขยับกรอบรูป (Frame Offset cm)",
        "ระดับความปลอดภัย (Risk Flag)",
        "รายละเอียดความเสี่ยง (Risk Reasons)",
        "ลิงก์โฟลเดอร์รูปภาพ (Google Drive Folder)"
      ]);
      // ตกแต่งหัวตาราง
      sheet.getRange(1, 1, 1, 17).setFontWeight("bold").setBackground("#f1f5f9").setHorizontalAlignment("center").setVerticalAlignment("middle");
      sheet.setFrozenRows(1);
    }
    
    // 2. ค้นหาหรือสร้างโฟลเดอร์หลักใน Google Drive
    var parentFolderName = "ระบบสำรวจหน้างานเกียรติยศโรงเรียน";
    var parentFolder;
    var parentFolders = DriveApp.getFoldersByName(parentFolderName);
    
    if (parentFolders.hasNext()) {
      parentFolder = parentFolders.next();
    } else {
      parentFolder = DriveApp.createFolder(parentFolderName);
    }
    
    // 3. สร้างโฟลเดอร์ย่อยเฉพาะตาม "ชื่อโรงเรียน"
    var schoolName = data.schoolName === "อื่น ๆ" ? data.customSchoolName : data.schoolName;
    var schoolFolder;
    var schoolFolders = parentFolder.getFoldersByName(schoolName);
    
    if (schoolFolders.hasNext()) {
      schoolFolder = schoolFolders.next();
    } else {
      schoolFolder = parentFolder.createFolder(schoolName);
    }
    
    // 4. ฟังก์ชันย่อยสำหรับบันทึกรูปภาพจาก Base64 ลง Drive
    function saveBase64Image(base64Str, fileName) {
      if (!base64Str || base64Str.indexOf("data:image") === -1) return null;
      
      try {
        var commaIdx = base64Str.indexOf(",");
        var mimeType = base64Str.substring(5, commaIdx).split(";")[0];
        var rawBase64 = base64Str.substring(commaIdx + 1);
        var decoded = Utilities.base64Decode(rawBase64);
        var blob = Utilities.newBlob(decoded, mimeType, fileName);
        
        // ลบไฟล์เดิมที่มีชื่อเดียวกันออกก่อน
        var existingFiles = schoolFolder.getFilesByName(fileName);
        while (existingFiles.hasNext()) {
          existingFiles.next().setTrashed(true);
        }
        
        return schoolFolder.createFile(blob);
      } catch (e) {
        console.error("Error saving image " + fileName + ": " + e.toString());
        return null;
      }
    }
    
    // บันทึกรูปภาพ
    var fileWide = saveBase64Image(data.imageWide, "1_ภาพมุมกว้าง.jpg");
    var fileLeft = saveBase64Image(data.imageLeft, "2_เสาฝั่งซ้าย.jpg");
    var fileRight = saveBase64Image(data.imageRight, "3_เสาฝั่งขวา.jpg");
    
    // แปลนร่างเป็น SVG เพื่อความคมชัด
    var fileReport = saveBase64Image(data.imageReport, "4_แปลนจำลองแบบติดตั้ง.svg");
    
    // 5. บันทึกข้อมูลลงชีตแถวใหม่
    var timestamp = new Date(data.submittedAt || Date.now());
    var formattedTime = Utilities.formatDate(timestamp, "GMT+7", "yyyy-MM-dd HH:mm:ss");
    var reasonsText = Array.isArray(data.flagReason) ? data.flagReason.join("\n") : (data.flagReason || "");
    
    // รวมรายละเอียดสิ่งกีดขวางและตำแหน่ง
    var obsDetails = [];
    if (data.obstacles) {
      var obs = data.obstacles;
      var pos = data.obstaclePositions || {};
      var formatPos = function(key) {
        var raw = pos[key] || "กลาง,กลาง";
        if (raw.indexOf(',') === -1) return raw;
        var parts = raw.split(',');
        return parts[0] + " (" + parts[1] + ")";
      };
      if (obs.hasOldFrame) obsDetails.push("กรอบรูปเดิม (" + formatPos("hasOldFrame") + ")");
      if (obs.hasText) obsDetails.push("ตัวอักษรไม้ (" + formatPos("hasText") + ")");
      if (obs.hasGateDecor) obsDetails.push("ซุ้มประตูขอบนูน (" + formatPos("hasGateDecor") + ")");
      if (obs.hasSpeaker) obsDetails.push("ลำโพงบดบัง (" + formatPos("hasSpeaker") + ")");
      if (obs.hasOther) obsDetails.push("อื่น ๆ: " + (data.otherObstacleDetail || "ไม่ได้ระบุ") + " (" + formatPos("hasOther") + ")");
      if (obs.isEmpty) obsDetails.push("พื้นที่โล่ง");
    }
    var obstaclesText = obsDetails.join(", ");
    
    var folderUrl = schoolFolder.getUrl();
    
    // บันทึกข้อมูล
    sheet.appendRow([
      data.id || "",
      formattedTime,
      schoolName || "",
      data.coordinatorName || "",
      "'" + (data.coordinatorPhone || ""),
      data.columnWidth || 0,
      data.columnHeight || 0,
      data.wallMaterial || "",
      data.otherWallMaterial || "-",
      data.installationPosition === "left" ? "ซ้ายของเวที" : "ขวาของเวที",
      data.installationFloor || "ไม่ระบุ",
      data.entryRegulations || "ไม่มีมาตรการพิเศษ",
      obstaclesText,
      data.frameOffsetY || 0,
      data.flag ? data.flag.toUpperCase() : "GREEN",
      reasonsText,
      folderUrl
    ]);
    
    // บังคับให้ Spreadsheet อัปเดตทันที
    SpreadsheetApp.flush();
    
    return output.setContent(JSON.stringify({
      status: "success",
      message: "Data and images synchronized successfully!",
      folderUrl: folderUrl
    }));
    
  } catch (error) {
    return output.setContent(JSON.stringify({
      status: "error",
      message: error.toString()
    }));
  }
}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(googleAppsScriptCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSave = () => {
    onSaveUrl(urlInput.trim());
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6" id="appscript-setup-component">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
          <Database className="w-5.5 h-5.5" />
        </div>
        <div>
          <h3 className="font-bold text-slate-900 text-base sm:text-lg">
            เชื่อมต่อฐานข้อมูลหลัก Google Sheet & Google Drive
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            บันทึกข้อมูลและอัปโหลดรูปภาพรายงานจริงลงบนคลาวด์แยกโฟลเดอร์รายโรงเรียนแบบอัตโนมัติ
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Connection Setup (5 Columns) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100 text-xs text-emerald-950 space-y-2 leading-relaxed">
            <span className="font-bold flex items-center gap-1.5 text-emerald-800">
              <Sparkles className="w-4 h-4" /> 
              ระบบรองรับ Google Apps Script API จริง!
            </span>
            <p>
              เมื่อตั้งค่า URL สำเร็จ เมื่อมีคุณครูหรือเจ้าหน้าที่กด <strong>"ส่งข้อมูล"</strong> 
              ระบบจะยิงข้อมูลรายละเอียดทั้งหมด พร้อมรูปภาพความละเอียดสูง 3 มุมกล้อง และ 1 แปลนร่าง 
              ไปจัดเก็บลง <strong>Google Sheet</strong> และสร้างโฟลเดอร์ <strong>Google Drive</strong> แยกรายโรงเรียนให้เองทันทีแบบ Real-time
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
              🔗 Google Apps Script Web App URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="w-full text-xs p-2.5 border border-slate-200 rounded-lg bg-slate-50 text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/10 focus:border-emerald-500 focus:bg-white transition-all"
              />
              <button
                onClick={handleSave}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {isSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                <span>{isSaved ? 'บันทึกแล้ว' : 'บันทึก'}</span>
              </button>
            </div>
            {appscriptUrl ? (
              <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                <span>● ระบบเชื่อมต่อกับ Web App แล้วเมื่อส่งฟอร์มข้อมูลจะวิ่งเข้าชีตจริงทันที</span>
              </p>
            ) : (
              <p className="text-[10px] text-slate-400 italic">
                * หากไม่มี URL ระบบจะทำการจำลอง (Simulate) บันทึกข้อมูลแบบ Local ให้โดยอัตโนมัติ
              </p>
            )}
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-2.5">
            <span className="font-bold text-slate-800 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-indigo-500" />
              ข้อดีของการแยกโฟลเดอร์ตามชื่อโรงเรียน:
            </span>
            <ul className="list-decimal pl-4 space-y-1.5 text-slate-600 text-[11px]">
              <li>
                <strong>ค้นหาง่าย</strong>: รูปถ่ายติดตั้งทั้งหมดจะจัดเก็บในโฟลเดอร์ชื่อโรงเรียนนั้นๆ โดยไม่มีภาพขยะมาทับซ้อนกัน
              </li>
              <li>
                <strong>แชร์งานสะดวก</strong>: ทีมสถาปนิกและช่างติดตั้งสามารถเข้ามาเปิดดูรูปถ่ายและแปลนร่างเพื่อขึ้นรูปจริงได้ทันทีผ่านลิงก์ Google Drive ในแถว Google Sheet
              </li>
              <li>
                <strong>ประหยัดเนื้อที่เซิร์ฟเวอร์</strong>: ไม่กินเนื้อที่ของระบบเพราะรูปภาพถูกส่งไปเก็บไว้บนคลาวด์ส่วนตัวของบริษัทเรียบร้อยแล้ว
              </li>
            </ul>
          </div>
        </div>

        {/* Code Block & Copy (7 Columns) */}
        <div className="lg:col-span-7 space-y-2 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <span>💻 โค้ดสำหรับวางใน Apps Script (Code.gs)</span>
            </span>
            <button
              onClick={handleCopy}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isCopied 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {isCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>คัดลอกเรียบร้อย!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>คัดลอกโค้ด</span>
                </>
              )}
            </button>
          </div>

          {/* Code Viewer */}
          <div className="flex-1 min-h-[300px] max-h-[360px] bg-slate-900 rounded-xl border border-slate-950 p-4 overflow-y-auto font-mono text-[10px] text-indigo-200 leading-relaxed shadow-inner">
            <pre className="whitespace-pre">{googleAppsScriptCode}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
