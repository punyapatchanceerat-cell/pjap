(function () {
    let requestNumber = 0;

    function endpoint() {
        const value = String(window.GOOGLE_SHEETS_API_URL || '').trim();
        if (!value) throw new Error('ยังไม่ได้ตั้งค่า URL ของ Google Sheets API');
        let url;
        try {
            url = new URL(value);
        } catch {
            throw new Error('URL ของ Google Sheets API ไม่ถูกต้อง');
        }
        if (url.protocol !== 'https:') throw new Error('Google Sheets API ต้องใช้ URL แบบ HTTPS');
        return url.toString();
    }

    function listReports() {
        return new Promise((resolve, reject) => {
            let url;
            try {
                url = new URL(endpoint());
            } catch (error) {
                reject(error);
                return;
            }

            const callback = `googleSheetsCallback_${Date.now()}_${++requestNumber}`;
            const script = document.createElement('script');
            const timeout = window.setTimeout(() => finish(new Error('หมดเวลารอข้อมูลจาก Google Sheets')), 15000);

            function finish(error, result) {
                window.clearTimeout(timeout);
                delete window[callback];
                script.remove();
                if (error) reject(error);
                else resolve(result);
            }

            window[callback] = response => {
                if (!response || response.ok !== true || !Array.isArray(response.reports)) {
                    finish(new Error(response?.error || 'รูปแบบข้อมูลจาก Google Sheets ไม่ถูกต้อง'));
                    return;
                }
                finish(null, response.reports);
            };

            url.searchParams.set('callback', callback);
            url.searchParams.set('_', String(Date.now()));
            script.onerror = () => finish(new Error('เชื่อมต่อ Google Sheets ไม่สำเร็จ'));
            script.src = url.toString();
            document.head.appendChild(script);
        });
    }

    function post(action, payload) {
        return new Promise((resolve, reject) => {
            let url;
            try {
                url = endpoint();
            } catch (error) {
                reject(error);
                return;
            }

            const requestId = `request_${Date.now()}_${++requestNumber}`;
            const frame = document.createElement('iframe');
            const form = document.createElement('form');
            const timeout = window.setTimeout(() => finish(new Error('หมดเวลารอการบันทึกใน Google Sheets')), 20000);
            frame.name = `googleSheetsFrame_${requestId}`;
            frame.hidden = true;
            form.method = 'POST';
            form.action = url;
            form.target = frame.name;
            form.hidden = true;

            function finish(error, result) {
                window.clearTimeout(timeout);
                window.removeEventListener('message', onMessage);
                form.remove();
                frame.remove();
                if (error) reject(error);
                else resolve(result);
            }

            function onMessage(event) {
                if (event.source !== frame.contentWindow || event.data?.requestId !== requestId) return;
                if (event.data.ok !== true) {
                    finish(new Error(event.data.error || 'บันทึก Google Sheets ไม่สำเร็จ'));
                    return;
                }
                finish(null, event.data.result);
            }

            window.addEventListener('message', onMessage);
            for (const [name, value] of Object.entries({
                action,
                requestId,
                payload: JSON.stringify(payload)
            })) {
                const input = document.createElement('input');
                input.type = 'hidden';
                input.name = name;
                input.value = value;
                form.appendChild(input);
            }
            document.body.append(frame, form);
            form.submit();
        });
    }

    window.GoogleSheetsApi = {
        isConfigured: () => Boolean(String(window.GOOGLE_SHEETS_API_URL || '').trim()),
        listReports,
        post
    };
})();
