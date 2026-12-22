const REPORTS_SHEET_NAME = 'Reports';
const REPORTS_SPREADSHEET_ID = '1JJRgKoRtOVQ_JPjTCC6HhFtLe8071RzDABCcrczqonI';
const REPORT_HEADERS = [
    'id',
    'username',
    'reporterName',
    'title',
    'description',
    'location',
    'categoryId',
    'categoryName',
    'status',
    'createdAt'
];
const REPORT_HEADERS_THAI = [
    'รหัสปัญหา',
    'ชื่อผู้ใช้',
    'ชื่อผู้แจ้ง',
    'หัวข้อปัญหา',
    'รายละเอียด',
    'สถานที่',
    'รหัสหมวดหมู่',
    'หมวดหมู่',
    'สถานะ',
    'วันที่แจ้ง'
];
const REPORT_STATUSES = ['รอรับเรื่อง', 'กำลังดำเนินการ', 'แก้ไขเรียบร้อย', 'ไม่สามารถดำเนินการได้'];

function doGet(e) {
    const callback = String(e && e.parameter && e.parameter.callback || '');
    if (!/^googleSheetsCallback_[0-9_]+$/.test(callback)) {
        return ContentService.createTextOutput('Invalid callback').setMimeType(ContentService.MimeType.TEXT);
    }

    let response;
    try {
        response = { ok: true, reports: listReports_() };
    } catch (error) {
        response = { ok: false, error: error.message };
    }
    return ContentService.createTextOutput(`${callback}(${JSON.stringify(response)});`)
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function doPost(e) {
    const parameters = e && e.parameter ? e.parameter : {};
    const requestId = String(parameters.requestId || '');
    try {
        const payload = JSON.parse(String(parameters.payload || '{}'));
        let result;
        switch (String(parameters.action || '')) {
            case 'create':
                result = createReport_(payload);
                break;
            case 'update':
                result = updateReport_(payload);
                break;
            case 'delete':
                result = deleteReport_(payload.id);
                break;
            case 'deleteByUser':
                result = deleteReportsByUser_(payload.username);
                break;
            case 'updateReporterName':
                result = updateReporterName_(payload.username, payload.reporterName);
                break;
            default:
                throw new Error('คำสั่งที่ร้องขอไม่ถูกต้อง');
        }
        return postMessageOutput_(requestId, { ok: true, result });
    } catch (error) {
        return postMessageOutput_(requestId, { ok: false, error: error.message });
    }
}

function getReportsSheet_() {
    const spreadsheet = SpreadsheetApp.openById(REPORTS_SPREADSHEET_ID);
    if (!spreadsheet) throw new Error('ไม่สามารถเปิด Google Sheet ตาม Spreadsheet ID ที่กำหนดได้');

    let sheet = spreadsheet.getSheetByName(REPORTS_SHEET_NAME);
    if (!sheet) {
        sheet = spreadsheet.insertSheet(REPORTS_SHEET_NAME);
        sheet.getRange(1, 1, 1, REPORT_HEADERS.length).setValues([REPORT_HEADERS]);
        sheet.setFrozenRows(1);
    } else if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, REPORT_HEADERS.length).setValues([REPORT_HEADERS]);
        sheet.setFrozenRows(1);
    } else {
        const headers = sheet.getRange(1, 1, 1, REPORT_HEADERS.length).getDisplayValues()[0]
            .map(header => String(header).trim());
        const supportedHeaders = [REPORT_HEADERS, REPORT_HEADERS_THAI];
        if (!supportedHeaders.some(expected =>
            expected.every((header, index) => headers[index] === header)
        )) {
            throw new Error('หัวตารางในชีต Reports ไม่ตรงกับรูปแบบที่ระบบกำหนด');
        }
    }
    return sheet;
}

function listReports_() {
    const sheet = getReportsSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];
    return sheet.getRange(2, 1, lastRow - 1, REPORT_HEADERS.length).getValues()
        .filter(row => row[0] !== '')
        .map(reportFromRow_);
}

function reportFromRow_(row) {
    const createdAt = row[9] instanceof Date ? row[9].toISOString() : new Date(row[9]).toISOString();
    return {
        id: String(row[0]),
        username: String(row[1]),
        reporterName: String(row[2]),
        title: String(row[3]),
        description: String(row[4]),
        location: String(row[5]),
        categoryId: Number(row[6]),
        categoryName: String(row[7]),
        status: String(row[8]),
        createdAt
    };
}

function normalizeReport_(input, id) {
    const report = {
        id: String(id),
        username: String(input.username || '').trim(),
        reporterName: String(input.reporterName || '').trim(),
        title: String(input.title || '').trim(),
        description: String(input.description || '').trim(),
        location: String(input.location || '').trim(),
        categoryId: Number(input.categoryId),
        categoryName: String(input.categoryName || '').trim(),
        status: String(input.status || 'รอรับเรื่อง'),
        createdAt: String(input.createdAt || new Date().toISOString())
    };

    if (!report.username || report.username.length > 100) throw new Error('Username ผู้แจ้งไม่ถูกต้อง');
    if (!report.reporterName || report.reporterName.length > 200) throw new Error('ชื่อผู้แจ้งไม่ถูกต้อง');
    if (!report.title || report.title.length > 200) throw new Error('หัวข้อปัญหาต้องมีความยาวไม่เกิน 200 ตัวอักษร');
    if (!report.description || report.description.length > 5000) throw new Error('รายละเอียดปัญหาต้องมีความยาวไม่เกิน 5,000 ตัวอักษร');
    if (!report.location || report.location.length > 500) throw new Error('สถานที่ต้องมีความยาวไม่เกิน 500 ตัวอักษร');
    if (!Number.isFinite(report.categoryId) || !report.categoryName || report.categoryName.length > 100) {
        throw new Error('ประเภทปัญหาไม่ถูกต้อง');
    }
    if (!REPORT_STATUSES.includes(report.status)) throw new Error('สถานะรายงานไม่ถูกต้อง');
    if (Number.isNaN(new Date(report.createdAt).getTime())) throw new Error('เวลาแจ้งปัญหาไม่ถูกต้อง');
    return report;
}

function reportToRow_(report) {
    return [
        report.id,
        report.username,
        report.reporterName,
        report.title,
        report.description,
        report.location,
        report.categoryId,
        report.categoryName,
        report.status,
        new Date(report.createdAt)
    ];
}

function createReport_(input) {
    const report = normalizeReport_(input, Utilities.getUuid());
    getReportsSheet_().appendRow(reportToRow_(report));
    return report;
}

function updateReport_(input) {
    const sheet = getReportsSheet_();
    const rowNumber = findReportRow_(sheet, input.id);
    if (rowNumber === -1) throw new Error('ไม่พบรายงานที่ต้องการแก้ไข');
    const current = reportFromRow_(sheet.getRange(rowNumber, 1, 1, REPORT_HEADERS.length).getValues()[0]);
    const updated = normalizeReport_(Object.assign({}, current, input), current.id);
    sheet.getRange(rowNumber, 1, 1, REPORT_HEADERS.length).setValues([reportToRow_(updated)]);
    return updated;
}

function deleteReport_(id) {
    const sheet = getReportsSheet_();
    const rowNumber = findReportRow_(sheet, id);
    if (rowNumber === -1) throw new Error('ไม่พบรายงานที่ต้องการลบ');
    sheet.deleteRow(rowNumber);
    return { id: String(id) };
}

function deleteReportsByUser_(username) {
    const sheet = getReportsSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return { deleted: 0 };
    const rows = sheet.getRange(2, 1, lastRow - 1, REPORT_HEADERS.length).getValues();
    let deleted = 0;
    for (let index = rows.length - 1; index >= 0; index--) {
        if (String(rows[index][1]) === String(username)) {
            sheet.deleteRow(index + 2);
            deleted++;
        }
    }
    return { deleted };
}

function updateReporterName_(username, reporterName) {
    const name = String(reporterName || '').trim();
    if (!username || !name || name.length > 200) throw new Error('ชื่อผู้แจ้งไม่ถูกต้อง');
    const sheet = getReportsSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return { updated: 0 };
    const rows = sheet.getRange(2, 1, lastRow - 1, REPORT_HEADERS.length).getValues();
    let updated = 0;
    rows.forEach((row, index) => {
        if (String(row[1]) === String(username)) {
            sheet.getRange(index + 2, 3).setValue(name);
            updated++;
        }
    });
    return { updated };
}

function findReportRow_(sheet, id) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return -1;
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
    const index = ids.findIndex(row => String(row[0]) === String(id));
    return index === -1 ? -1 : index + 2;
}

function postMessageOutput_(requestId, response) {
    const message = JSON.stringify(Object.assign({ requestId }, response)).replace(/</g, '\\u003c');
    return HtmlService.createHtmlOutput(`<!doctype html><script>window.parent.postMessage(${message}, "*");</script>`)
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function authorizeSpreadsheetAccess() {
    return getReportsSheet_().getName();
}
