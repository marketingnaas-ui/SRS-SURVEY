// Google Apps Script code for School Frame Survey App
// This script connects Google Sheets and Google Drive, and deploys as a Web App dashboard.

var SHEET_ID = ''; // Leave blank to auto-create, or specify an existing Google Sheet ID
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

  // Also support additional wide images if present (save as wide_X.jpg)
  if (data.imageWideList && data.imageWideList.length > 1) {
    for (var i = 1; i < data.imageWideList.length; i++) {
      saveDataUrlFile_(schoolFolder, data.imageWideList[i], '1_wide_additional_' + i + '.jpg');
    }
  }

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
}
