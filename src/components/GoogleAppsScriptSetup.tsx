/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Check, Copy, Database, HelpCircle, Save, Sparkles } from 'lucide-react';

interface GoogleAppsScriptSetupProps {
  appscriptUrl: string;
  onSaveUrl: (url: string) => void;
}

const googleAppsScriptCode = String.raw`var SHEET_ID = '';
var SHEET_NAME = 'Survey Database';
var ROOT_FOLDER_NAME = 'School Frame Survey Uploads';

var HEADERS = [
  'Submission ID',
  'Submitted At',
  'School Name',
  'Coordinator',
  'Phone',
  'Width cm',
  'Height cm',
  'Wall Material',
  'Other Wall Material',
  'Stage Side',
  'Floor / Building',
  'Entry Regulations',
  'Frame Offset cm',
  'Frame PosX',
  'Frame PosY',
  'Frame Width',
  'Frame Height',
  'Risk Flag',
  'Risk Reasons',
  'Obstacle Summary',
  'Obstacle Positions',
  'Other Obstacle Detail',
  'Google Drive Folder'
];

var OBSTACLE_LABELS = {
  hasOldFrame: 'กรอบรูปเดิม/พระบรมฉายาลักษณ์',
  hasText: 'ตัวอักษรไม้/อะคริลิก',
  hasGateDecor: 'ซุ้มประตูตกแต่ง',
  hasSpeaker: 'ตู้ลำโพง/เครื่องเสียง',
  hasOther: 'อื่นๆ',
  isEmpty: 'พื้นที่โล่ง'
};

function doGet() {
  setupDatabase();
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('ระบบหลังบ้านสำรวจหน้างาน')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json_({ status: 'error', message: 'No data payload received.' });
    }

    var data = JSON.parse(e.postData.contents);
    var result = saveSubmission_(data);
    return json_({
      status: 'success',
      message: 'Saved to Google Sheet and Drive.',
      folderUrl: result.folderUrl,
      spreadsheetUrl: result.spreadsheetUrl
    });
  } catch (err) {
    return json_({
      status: 'error',
      message: err && err.message ? err.message : String(err)
    });
  }
}

function setupDatabase() {
  var sheet = getSheet_();
  ensureHeaders_(sheet);
  return {
    status: 'success',
    spreadsheetUrl: sheet.getParent().getUrl(),
    sheetName: sheet.getName()
  };
}

function listSubmissions() {
  var sheet = getSheet_();
  ensureHeaders_(sheet);
  var values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  var headers = values[0];
  return values.slice(1).reverse().map(function(row) {
    var item = {};
    headers.forEach(function(header, index) {
      item[header] = row[index] instanceof Date
        ? Utilities.formatDate(row[index], 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss')
        : row[index];
    });
    return item;
  });
}

function saveSubmission_(data) {
  var sheet = getSheet_();
  ensureHeaders_(sheet);

  var schoolName = data.schoolName === 'อื่น ๆ' ? data.customSchoolName : data.schoolName;
  schoolName = sanitizeName_(schoolName || 'Unknown School');

  var parentFolder;
  try {
    parentFolder = DriveApp.getFolderById("16dBs7GSmcgNw9fve96T1rGvRD8vwiQah");
  } catch (err) {
    parentFolder = getOrCreateFolder_(DriveApp, ROOT_FOLDER_NAME);
  }
  var schoolFolder = getOrCreateFolder_(parentFolder, schoolName);

  saveDataUrlFile_(schoolFolder, data.imageWide, '1_wide.jpg');
  saveDataUrlFile_(schoolFolder, data.imageLeft, '2_left_column.jpg');
  saveDataUrlFile_(schoolFolder, data.imageRight, '3_right_column.jpg');
  saveDataUrlFile_(schoolFolder, data.imageInstallation, '4_installation.jpg');
  saveDataUrlFile_(schoolFolder, data.imageReport, '5_installation_plan.svg');
  saveDataUrlFile_(schoolFolder, data.imageReportPdf, '6_installation_report.pdf');

  var timestamp = new Date(data.submittedAt || Date.now());
  var formattedTime = Utilities.formatDate(timestamp, 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
  var folderUrl = schoolFolder.getUrl();

  sheet.appendRow([
    data.id || '',
    formattedTime,
    schoolName,
    data.coordinatorName || '',
    "'" + (data.coordinatorPhone || ''),
    Number(data.columnWidth || 0),
    Number(data.columnHeight || 0),
    data.wallMaterial || '',
    data.otherWallMaterial || '',
    data.installationPosition === 'left' ? 'ซ้ายของเวที' : 'ขวาของเวที',
    data.installationFloor || '',
    data.entryRegulations || '',
    Number(data.frameOffsetY || 0),
    Number(data.framePosX || 0),
    Number(data.framePosY || 0),
    Number(data.frameWidth || 0),
    Number(data.frameHeight || 0),
    data.flag ? String(data.flag).toUpperCase() : 'GREEN',
    Array.isArray(data.flagReason) ? data.flagReason.join('\n') : (data.flagReason || ''),
    buildObstacleSummary_(data.obstacles || {}),
    buildObstaclePositions_(data.obstacles || {}, data.obstaclePositions || {}),
    data.otherObstacleDetail || '',
    folderUrl
  ]);

  SpreadsheetApp.flush();

  return {
    folderUrl: folderUrl,
    spreadsheetUrl: sheet.getParent().getUrl()
  };
}

function getSpreadsheet_() {
  if (SHEET_ID && SHEET_ID.trim()) {
    return SpreadsheetApp.openById(SHEET_ID.trim());
  }

  var storedId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (storedId) {
    return SpreadsheetApp.openById(storedId);
  }

  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) {
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', active.getId());
    return active;
  }

  var created = SpreadsheetApp.create('School Frame Survey Database');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', created.getId());
  return created;
}

function getSheet_() {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0] || ss.insertSheet(SHEET_NAME);
  if (sheet.getName() !== SHEET_NAME && sheet.getLastRow() === 0) {
    sheet.setName(SHEET_NAME);
  }
  return sheet;
}

function ensureHeaders_(sheet) {
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.getRange(1, 1, 1, HEADERS.length)
    .setFontWeight('bold')
    .setBackground('#e0e7ff')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, HEADERS.length);
}

function buildObstacleSummary_(obstacles) {
  if (obstacles.isEmpty) return OBSTACLE_LABELS.isEmpty;
  return Object.keys(OBSTACLE_LABELS)
    .filter(function(key) { return key !== 'isEmpty' && obstacles[key]; })
    .map(function(key) { return OBSTACLE_LABELS[key]; })
    .join(', ');
}

function buildObstaclePositions_(obstacles, positions) {
  return Object.keys(OBSTACLE_LABELS)
    .filter(function(key) { return key !== 'isEmpty' && obstacles[key]; })
    .map(function(key) {
      return OBSTACLE_LABELS[key] + ': ' + formatPosition_(positions[key]);
    })
    .join('\n');
}

function formatPosition_(value) {
  if (!value) return '-';
  var parts = String(value).split(',');
  if (parts.length < 2) return String(value);
  return 'แนวตั้ง: ' + parts[0] + ', แนวนอน: ' + parts[1];
}

function getOrCreateFolder_(container, folderName) {
  var folders = container.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : container.createFolder(folderName);
}

function sanitizeName_(name) {
  return String(name).replace(/[\\/:*?"<>|#%{}~&]/g, '-').trim() || 'Unknown School';
}

function saveDataUrlFile_(folder, dataUrl, fileName) {
  if (!dataUrl || String(dataUrl).indexOf('data:') !== 0) return null;

  var match = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;

  var existingFiles = folder.getFilesByName(fileName);
  while (existingFiles.hasNext()) {
    existingFiles.next().setTrashed(true);
  }

  var blob = Utilities.newBlob(Utilities.base64Decode(match[2]), match[1], fileName);
  return folder.createFile(blob);
}

function json_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}`;

export const GoogleAppsScriptSetup: React.FC<GoogleAppsScriptSetupProps> = ({
  appscriptUrl,
  onSaveUrl,
}) => {
  const [urlInput, setUrlInput] = useState(appscriptUrl);
  const [isCopied, setIsCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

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
            เชื่อมต่อฐานข้อมูล Google Sheet & Google Drive
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            ใช้โค้ดชุดใหม่นี้เพื่อสร้างฐานข้อมูล รับข้อมูลจากฟอร์ม และเปิดหน้าเว็บหลังบ้านบน Google Apps Script
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-emerald-50/50 rounded-xl p-4 border border-emerald-100 text-xs text-emerald-950 space-y-2 leading-relaxed">
            <span className="font-bold flex items-center gap-1.5 text-emerald-800">
              <Sparkles className="w-4 h-4" />
              Apps Script เวอร์ชันแก้ error แล้ว
            </span>
            <p>
              สร้างไฟล์ <strong>Code.gs</strong> และ <strong>Index.html</strong> ใน Apps Script แล้ว Deploy เป็น Web app
              โดยตั้งค่า Execute as Me และ Anyone จากนั้นนำ URL ที่ลงท้ายด้วย <strong>/exec</strong> มาบันทึกที่นี่
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">
              Google Apps Script Web App URL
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
              <p className="text-[10px] text-emerald-600 font-bold">
                เชื่อมต่อ Web App แล้ว เมื่อส่งฟอร์มระบบจะยิงข้อมูลเข้า Apps Script
              </p>
            ) : (
              <p className="text-[10px] text-slate-400 italic">
                หากยังไม่ใส่ URL ระบบจะบันทึกเฉพาะข้อมูลในเครื่อง
              </p>
            )}
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-2.5">
            <span className="font-bold text-slate-800 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-indigo-500" />
              วิธีติดตั้งสั้นๆ
            </span>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-600 text-[11px]">
              <li>วางโค้ดฝั่งขวาในไฟล์ Code.gs</li>
              <li>ใช้ไฟล์ google-apps-script/Index.html สำหรับหน้าเว็บหลังบ้าน</li>
              <li>รัน setupDatabase หนึ่งครั้งเพื่ออนุญาตสิทธิ์และสร้างหัวตาราง</li>
              <li>Deploy เป็น Web app แล้วใช้ URL /exec</li>
            </ol>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-2 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-500 uppercase tracking-widest">
              Code.gs
            </span>
            <button
              onClick={handleCopy}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                isCopied
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{isCopied ? 'คัดลอกแล้ว' : 'คัดลอกโค้ด'}</span>
            </button>
          </div>

          <div className="flex-1 min-h-[300px] max-h-[360px] bg-slate-900 rounded-xl border border-slate-950 p-4 overflow-y-auto font-mono text-[10px] text-indigo-200 leading-relaxed shadow-inner">
            <pre className="whitespace-pre">{googleAppsScriptCode}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
