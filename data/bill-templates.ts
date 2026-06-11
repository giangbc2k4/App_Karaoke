// ============ BILL TEMPLATE ENGINE ============
// Mỗi template là 1 file HTML hoàn chỉnh, fixed width 80mm
// Dữ liệu bill được điền vào đúng vị trí tham số

import { BillData, BillServiceItem } from './store';
import { formatVND } from './items';

// ============ TYPES ============

export interface StoreInfo {
  name: string;
  address: string;
  phone: string;
}

export interface BillTemplate {
  id: string;
  name: string;
  description: string;
  previewEmoji: string;
  renderHtml: (data: BillData, store: StoreInfo, qrImageUri?: string) => string;
}

export const BILL_PREVIEW_WIDTH = 272;

export function renderBillPreviewHtml(html: string): string {
  return html
    .replace(/<meta name="viewport" content="width=80mm"\/>/g, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"/>')
    .replace(/@page \{ size: 80mm auto; margin: 0; \}/g, '@page { size: 72mm auto; margin: 0; }')
    .replace(/body \{ width: 80mm;/g, 'body { width: 72mm;')
    .replace(/padding: 3mm;/g, 'padding: 2.5mm;');
}

// ============ HELPERS ============

const fDate = (iso: string) =>
  new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

const fTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

const PAGE_CSS = `
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 80mm; font-family: sans-serif; padding: 3mm; }
`;

// Render staff services HTML block
const fDuration = (hours: number) => {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h > 0 && m > 0) return `${h} giờ ${m} phút`;
  if (h > 0) return `${h} giờ`;
  return `${m} phút`;
};

function renderServiceRows(services?: BillServiceItem[]): string {
  if (!services || services.length === 0) return '';
  return services.map(sv => `
    <tr>
      <td colspan="4" style="padding:4px 0 1px;border-top:1px dashed #ccc;">
        <div style="font-weight:700;">${sv.name} (giờ)</div>
        <div style="font-style:italic;font-size:10px;">${sv.staffName}</div>
        <div style="font-size:9px;color:#555;">
          Từ ${fDate(sv.time1)} ${fTime(sv.time1)} đến ${fDate(sv.time2)} ${fTime(sv.time2)}
          (${fDuration(sv.hours)})
        </div>
      </td>
    </tr>
    <tr>
      <td></td>
      <td style="text-align:center;font-size:10px;">${sv.hours.toFixed(3)}</td>
      <td style="text-align:right;">${formatVND(sv.price)}</td>
      <td style="text-align:right;font-weight:700;">${formatVND(sv.total)}</td>
    </tr>`
  ).join('');
}

function renderPaymentNote(data: BillData): string {
  const payment = data.payment;
  if (!payment) return '';

  const labels = {
    unpaid: 'Chưa thanh toán',
    cash: 'Đã trả tiền mặt',
    transfer: 'Đã chuyển khoản',
    mixed: 'Chuyển khoản + tiền mặt',
  };

  return `
<div style="border-top:1px dashed #999;margin-top:6px;padding-top:5px;font-size:10px;">
  <div style="font-weight:800;margin-bottom:2px;">Ghi chú thanh toán</div>
  <div>Hình thức: ${labels[payment.method]}</div>
  ${payment.transferAmount > 0 ? `<div>Chuyển khoản: ${formatVND(payment.transferAmount)}</div>` : ''}
  ${payment.cashAmount > 0 ? `<div>Tiền mặt: ${formatVND(payment.cashAmount)}</div>` : ''}
  ${payment.accountName ? `<div>TK nhận: ${payment.accountName}</div>` : ''}
  ${payment.note ? `<div>Ghi chú: ${payment.note}</div>` : ''}
</div>`;
}

// ============ TEMPLATE 1: CLASSIC ============

function renderClassic(data: BillData, store: StoreInfo, qrImageUri?: string): string {
  const itemRows = data.items
    .map(
      (i) => {
        // Hourly items: show time range like the reference
        if (i.unit === 'giờ' && typeof i.consumed === 'number' && i.consumed < 100) {
          return `
    <tr>
      <td colspan="4" style="padding:4px 0 1px;border-top:1px dashed #ccc;">
        <div style="font-weight:700;">${i.name} (giờ)</div>
        <div style="font-size:9px;color:#555;">
          Từ ${fDate(data.startTime)} ${fTime(data.startTime)} đến
          ${fDate(data.endTime)} ${fTime(data.endTime)}
          (${fDuration(i.consumed)})
        </div>
      </td>
    </tr>
    <tr>
      <td></td>
      <td style="text-align:center;font-size:10px;">${i.consumed.toFixed(3)}</td>
      <td style="text-align:right;">${formatVND(i.price)}</td>
      <td style="text-align:right;font-weight:700;">${formatVND(i.total)}</td>
    </tr>`;
        }
        return `
    <tr>
      <td style="text-align:left;padding:2px 0;">${i.name}</td>
      <td style="text-align:center;padding:2px 4px;">${i.consumed}</td>
      <td style="text-align:right;padding:2px 0;">${formatVND(i.price)}</td>
      <td style="text-align:right;padding:2px 0;font-weight:700;">${formatVND(i.total)}</td>
    </tr>`;
      }
    )
    .join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=80mm"/>
<style>
  ${PAGE_CSS}
  body { font-family: 'Roboto', 'Noto Sans', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-size: 12px; color: #000; }
  .line { border-top: 1px dashed #000; margin: 4px 0; }
  .dline { border-top: 2px solid #000; margin: 4px 0; }
  .center { text-align: center; }
  .right { text-align: right; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #000; padding-bottom: 2px; }
</style></head><body>

<div class="center" style="margin-bottom:4px;">
  <div style="font-size:20px;">🎤</div>
  <div style="font-size:16px;font-weight:900;letter-spacing:3px;">${store.name || 'KARAOKE'}</div>
  ${store.address ? `<div style="font-size:10px;margin-top:2px;">${store.address}</div>` : ''}
  ${store.phone ? `<div style="font-size:10px;">ĐT: ${store.phone}</div>` : ''}
</div>

<div class="dline"></div>
<div class="center" style="font-size:14px;font-weight:700;margin:4px 0;">HÓA ĐƠN THANH TOÁN</div>
<div class="line"></div>

<div style="font-size:11px;margin:4px 0;">
  <div>Phòng: <strong>${data.roomName}</strong></div>
  <div>Ngày: ${fDate(data.endTime)}</div>
  <div>Giờ vào: ${fTime(data.startTime)} → Giờ ra: ${fTime(data.endTime)}</div>
</div>

<div class="line"></div>

<table>
  <thead>
    <tr>
      <th style="text-align:left;">Mặt hàng</th>
      <th style="text-align:center;">SL</th>
      <th style="text-align:right;">Đ.giá</th>
      <th style="text-align:right;">T.tiền</th>
    </tr>
  </thead>
  <tbody>${itemRows}${renderServiceRows(data.services)}</tbody>
</table>

<div class="dline"></div>

<div style="margin:6px 0;">
  ${data.discount ? `
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px;">
    <span>Tạm tính</span>
    <span>${formatVND(data.grandTotal)}</span>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
    <span>Chiết khấu</span>
    <span>-${formatVND(data.discount)}</span>
  </div>` : ''}
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <span style="font-size:14px;font-weight:800;">TỔNG CỘNG</span>
    <span style="font-size:18px;font-weight:900;">${formatVND(data.grandTotal - (data.discount || 0))}</span>
  </div>
</div>

<div class="line"></div>

${qrImageUri ? `
<div class="center" style="margin:8px 0;">
  <img src="${qrImageUri}" style="width:50mm;height:auto;" />
  <div style="font-size:10px;margin-top:3px;font-weight:600;">Quét mã để thanh toán</div>
</div>
<div class="line"></div>
` : ''}

${renderPaymentNote(data)}

<div class="center" style="font-size:11px;margin-top:6px;">
  <div>Cảm ơn quý khách!</div>
  <div style="font-size:10px;color:#666;">Hẹn gặp lại lần sau</div>
</div>

</body></html>`;
}

// ============ TEMPLATE 2: MODERN ============

function renderModern(data: BillData, store: StoreInfo, qrImageUri?: string): string {
  const itemRows = data.items
    .map(
      (i) => {
        if (i.unit === 'giờ' && typeof i.consumed === 'number' && i.consumed < 100) {
          return `
    <tr>
      <td style="padding:4px 0;border-bottom:1px solid #eee;">
        <div style="font-weight:600;">${i.name} (giờ)</div>
        <div style="font-size:9px;color:#888;">
          Từ ${fDate(data.startTime)} ${fTime(data.startTime)} đến ${fDate(data.endTime)} ${fTime(data.endTime)} (${fDuration(i.consumed)})
        </div>
        <div style="font-size:10px;color:#888;">${formatVND(i.price)} × ${i.consumed.toFixed(3)}</div>
      </td>
      <td style="text-align:right;padding:4px 0;border-bottom:1px solid #eee;font-weight:600;">${formatVND(i.total)}</td>
    </tr>`;
        }
        return `
    <tr>
      <td style="padding:4px 0;border-bottom:1px solid #eee;">
        <div style="font-weight:500;">${i.name}</div>
        <div style="font-size:10px;color:#888;">${i.consumed} × ${formatVND(i.price)}</div>
      </td>
      <td style="text-align:right;padding:4px 0;border-bottom:1px solid #eee;font-weight:600;">${formatVND(i.total)}</td>
    </tr>`;
      }
    )
    .join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=80mm"/>
<style>
  ${PAGE_CSS}
  body { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-size: 12px; color: #1a1a2e; }
  table { width: 100%; border-collapse: collapse; }
</style></head><body>

<div style="text-align:center;padding:8px 0;border-bottom:2px solid #1a73e8;">
  <div style="font-size:22px;">🎤</div>
  <div style="font-size:18px;font-weight:800;color:#1a73e8;letter-spacing:2px;">${store.name || 'KARAOKE'}</div>
  ${store.address ? `<div style="font-size:10px;color:#666;margin-top:2px;">${store.address}</div>` : ''}
  ${store.phone ? `<div style="font-size:10px;color:#666;">📞 ${store.phone}</div>` : ''}
</div>

<div style="background:#1a73e8;color:#fff;text-align:center;padding:6px;margin:6px 0;border-radius:4px;font-size:13px;font-weight:700;letter-spacing:1px;">
  HÓA ĐƠN THANH TOÁN
</div>

<div style="background:#f4f6f8;border-radius:6px;padding:8px;margin-bottom:8px;font-size:11px;">
  <div style="display:flex;justify-content:space-between;margin-bottom:3px;">
    <span style="color:#888;">Phòng</span>
    <strong>${data.roomName}</strong>
  </div>
  <div style="display:flex;justify-content:space-between;margin-bottom:3px;">
    <span style="color:#888;">Ngày</span>
    <span>${fDate(data.endTime)}</span>
  </div>
  <div style="display:flex;justify-content:space-between;">
    <span style="color:#888;">Thời gian</span>
    <span>${fTime(data.startTime)} → ${fTime(data.endTime)}</span>
  </div>
</div>

<table>${itemRows}${renderServiceRows(data.services)}</table>

<div style="border-top:2px solid #1a73e8;margin-top:6px;padding-top:8px;">
  ${data.discount ? `
  <div style="display:flex;justify-content:space-between;font-size:11px;color:#666;margin-bottom:2px;">
    <span>Tạm tính</span>
    <span>${formatVND(data.grandTotal)}</span>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:11px;color:#666;margin-bottom:4px;">
    <span>Chiết khấu</span>
    <span>-${formatVND(data.discount)}</span>
  </div>` : ''}
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <span style="font-size:13px;font-weight:700;color:#1a73e8;">TỔNG CỘNG</span>
    <span style="font-size:20px;font-weight:900;color:#d93025;">${formatVND(data.grandTotal - (data.discount || 0))}</span>
  </div>
</div>

${qrImageUri ? `
<div style="text-align:center;margin:10px 0;padding:8px;background:#f4f6f8;border-radius:6px;">
  <img src="${qrImageUri}" style="width:50mm;height:auto;border-radius:4px;" />
  <div style="font-size:10px;color:#1a73e8;margin-top:4px;font-weight:600;">Quét mã để thanh toán</div>
</div>
` : ''}

${renderPaymentNote(data)}

<div style="text-align:center;margin-top:10px;padding-top:8px;border-top:1px dashed #ddd;">
  <div style="font-size:12px;">✨ Cảm ơn quý khách! ✨</div>
  <div style="font-size:10px;color:#888;margin-top:2px;">Hẹn gặp lại lần sau</div>
</div>

</body></html>`;
}

// ============ TEMPLATE 3: MINIMAL ============

function renderMinimal(data: BillData, store: StoreInfo, qrImageUri?: string): string {
  const itemRows = data.items
    .map(
      (i) => `
    <tr>
      <td style="padding:3px 0;">${i.name}</td>
      <td style="text-align:center;padding:3px 4px;">${i.consumed}</td>
      <td style="text-align:right;padding:3px 0;">${formatVND(i.total)}</td>
    </tr>`
    )
    .join('');
  const serviceRows = (data.services || [])
    .map(
      (sv) => `
    <tr>
      <td style="padding:4px 0 1px;border-top:1px dashed #ddd;" colspan="3">
        <div style="font-weight:700;">${sv.name} (giờ)</div>
        <div style="font-size:9px;color:#777;">${sv.staffName || 'Nhân viên'} · ${fDate(sv.time1)} ${fTime(sv.time1)}–${fDate(sv.time2)} ${fTime(sv.time2)} (${fDuration(sv.hours)})</div>
      </td>
    </tr>
    <tr>
      <td style="padding:2px 0;color:#777;">${formatVND(sv.price)}/giờ</td>
      <td style="text-align:center;padding:2px 4px;">${sv.hours.toFixed(3)}</td>
      <td style="text-align:right;padding:2px 0;">${formatVND(sv.total)}</td>
    </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=80mm"/>
<style>
  ${PAGE_CSS}
  body { font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; color: #333; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 9px; text-transform: uppercase; color: #999; letter-spacing: 1px; padding-bottom: 4px; border-bottom: 1px solid #ddd; }
</style></head><body>

<div style="text-align:center;margin-bottom:8px;">
  <div style="font-size:15px;font-weight:700;">${store.name || 'KARAOKE'}</div>
  ${store.address ? `<div style="font-size:9px;color:#999;margin-top:1px;">${store.address}</div>` : ''}
  ${store.phone ? `<div style="font-size:9px;color:#999;">${store.phone}</div>` : ''}
</div>

<div style="font-size:10px;color:#999;margin-bottom:6px;">
  ${data.roomName} · ${fDate(data.endTime)} · ${fTime(data.startTime)}–${fTime(data.endTime)}
</div>

<table>
  <thead>
    <tr>
      <th style="text-align:left;">Tên</th>
      <th style="text-align:center;">SL</th>
      <th style="text-align:right;">Tiền</th>
    </tr>
  </thead>
  <tbody>${itemRows}${serviceRows}</tbody>
</table>

<div style="border-top:1px solid #333;margin-top:6px;padding-top:6px;">
  ${data.discount ? `
  <div style="display:flex;justify-content:space-between;font-size:10px;color:#666;margin-bottom:2px;">
    <span>Tạm tính</span>
    <span>${formatVND(data.grandTotal)}</span>
  </div>
  <div style="display:flex;justify-content:space-between;font-size:10px;color:#666;margin-bottom:4px;">
    <span>Chiết khấu</span>
    <span>-${formatVND(data.discount)}</span>
  </div>` : ''}
  <div style="display:flex;justify-content:space-between;">
    <span style="font-weight:700;">TỔNG</span>
    <span style="font-size:16px;font-weight:800;">${formatVND(data.grandTotal - (data.discount || 0))}</span>
  </div>
</div>

${qrImageUri ? `
<div style="text-align:center;margin:8px 0;">
  <img src="${qrImageUri}" style="width:45mm;height:auto;" />
  <div style="font-size:9px;color:#666;margin-top:3px;">Quét mã để thanh toán</div>
</div>
` : ''}

${renderPaymentNote(data)}

<div style="text-align:center;font-size:10px;color:#aaa;margin-top:8px;">
  Cảm ơn quý khách
</div>

</body></html>`;
}

// ============ TEMPLATE 4: KIOTVIET ============

// KiotViet uses comma separator (200,000) not dot (200.000đ)
const fNum = (n: number) => n.toLocaleString('en-US');

function renderKiotviet(data: BillData, store: StoreInfo, qrImageUri?: string): string {
  const invNum = 'HD00' + Math.floor(1000 + Math.random() * 9000);

  const itemRows = data.items
    .map((i) => {
      if (i.unit === 'giờ' && typeof i.consumed === 'number' && i.consumed < 100) {
        return `
    <tr>
      <td colspan="5" style="padding:3px 0 1px;">
        <div>${i.name} (giờ)</div>
        <div style="font-size:9px;color:#333;">
          Từ ${fDate(data.startTime)}<br/>
          ${fTime(data.startTime)} đến<br/>
          ${fDate(data.endTime)} ${fTime(data.endTime)} (${fDuration(i.consumed)})
        </div>
      </td>
    </tr>
    <tr style="border-bottom:1px dashed #ccc;">
      <td style="padding:2px 0;"></td>
      <td style="text-align:right;padding:2px 0;">${fNum(i.price)}</td>
      <td style="text-align:center;padding:2px 4px;font-size:10px;">x</td>
      <td style="text-align:center;padding:2px 0;">${i.consumed.toFixed(3)}</td>
      <td style="text-align:right;padding:2px 0;">${fNum(i.total)}</td>
    </tr>`;
      }
      return `
    <tr style="border-bottom:1px dashed #eee;">
      <td style="padding:3px 0;">${i.name}</td>
      <td style="text-align:right;padding:3px 0;">${fNum(i.price)}</td>
      <td style="text-align:center;padding:3px 4px;font-size:10px;">x</td>
      <td style="text-align:center;padding:3px 0;">${i.consumed}</td>
      <td style="text-align:right;padding:3px 0;">${fNum(i.total)}</td>
    </tr>`;
    })
    .join('');

  const svcRows = (data.services || []).map(sv => `
    <tr>
      <td colspan="5" style="padding:3px 0 1px;">
        <div>${sv.name} (giờ)</div>
        <div style="font-style:italic;font-size:10px;">${sv.staffName}</div>
        <div style="font-size:9px;color:#333;">
          Từ ${fDate(sv.time1)} ${fTime(sv.time1)} đến ${fDate(sv.time2)} ${fTime(sv.time2)}
          (${fDuration(sv.hours)})
        </div>
      </td>
    </tr>
    <tr style="border-bottom:1px dashed #ccc;">
      <td style="padding:2px 0;"></td>
      <td style="text-align:right;padding:2px 0;">${fNum(sv.price)}</td>
      <td style="text-align:center;padding:2px 4px;font-size:10px;">x</td>
      <td style="text-align:center;padding:2px 0;">${sv.hours.toFixed(3)}</td>
      <td style="text-align:right;padding:2px 0;">${fNum(sv.total)}</td>
    </tr>`
  ).join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=80mm"/>
<style>
  ${PAGE_CSS}
  body { font-family: 'Arial', sans-serif; font-size: 11px; color: #000; }
  .c { text-align: center; }
  table { width: 100%; border-collapse: collapse; }
  th { font-size: 10px; padding: 3px 0; border-bottom: 1px solid #000; }
  .r { text-align: right; }
  .sum td { padding: 1px 0; font-size: 11px; }
</style></head><body>

<div class="c" style="margin-bottom:4px;">
  <div style="font-size:16px;font-weight:900;letter-spacing:1px;">${store.name || 'KARAOKE'}</div>
  ${store.address ? `<div style="font-size:9px;margin-top:2px;">ĐC: ${store.address}</div>` : ''}
  ${store.phone ? `<div style="font-size:9px;">ĐT: ${store.phone}</div>` : ''}
</div>

<div class="c" style="margin:5px 0;">
  <span style="border:1.5px solid #000;padding:2px 14px;font-size:13px;font-weight:700;">${data.roomName}</span>
</div>

<div class="c" style="font-size:13px;font-weight:700;margin:3px 0;">HOÁ ĐƠN THANH TOÁN</div>
<div class="c" style="font-size:9px;color:#555;margin-bottom:3px;">${invNum}</div>

<div style="font-size:9px;margin:3px 0;display:flex;justify-content:space-between;">
  <span>Giờ vào: ${fDate(data.startTime)} ${fTime(data.startTime)}</span>
  <span>Giờ in: ${fTime(data.endTime)}</span>
</div>

<table>
  <thead>
    <tr>
      <th style="text-align:left;">Tên hàng</th>
      <th style="text-align:right;">Đ.Giá</th>
      <th></th>
      <th style="text-align:center;">SL</th>
      <th style="text-align:right;">Thành<br/>tiền</th>
    </tr>
  </thead>
  <tbody>${itemRows}${svcRows}</tbody>
</table>

<table style="margin-top:4px;border-top:1px solid #000;">
  <tr class="sum">
    <td style="padding-top:4px;">Tổng tiền hàng:</td>
    <td class="r" style="padding-top:4px;">${fNum(data.grandTotal)}</td>
  </tr>
  <tr class="sum">
    <td>Chiết khấu:</td>
    <td class="r">${data.discount ? fNum(data.discount) : '0'}</td>
  </tr>
  <tr>
    <td style="font-size:13px;font-weight:800;padding-top:4px;border-top:1px solid #000;">Tổng Cộng:</td>
    <td class="r" style="font-size:15px;font-weight:900;padding-top:4px;border-top:1px solid #000;">${fNum(data.grandTotal - (data.discount || 0))}</td>
  </tr>
</table>

${qrImageUri ? `
<div class="c" style="margin:6px 0;">
  <img src="${qrImageUri}" style="width:48mm;height:auto;" />
</div>
` : ''}

${renderPaymentNote(data)}

<div class="c" style="font-size:10px;font-weight:600;font-style:italic;margin-top:6px;padding-top:4px;border-top:1px dashed #ccc;">
  Cảm ơn quý khách và hẹn gặp lại!!!
</div>

</body></html>`;
}

// ============ TEMPLATE REGISTRY ============

export const BILL_TEMPLATES: BillTemplate[] = [
  {
    id: 'kiotviet',
    name: 'KiotViet',
    description: 'Mẫu chuẩn KiotViet — tên quán, phòng, mã HD, bảng giá, tổng cộng',
    previewEmoji: '🧾',
    renderHtml: renderKiotviet,
  },
  {
    id: 'classic',
    name: 'Cổ điển',
    description: 'Bill truyền thống, đen trắng, font monospace',
    previewEmoji: '📜',
    renderHtml: renderClassic,
  },
  {
    id: 'modern',
    name: 'Hiện đại',
    description: 'Bill màu sắc, bo góc, accent xanh dương',
    previewEmoji: '✨',
    renderHtml: renderModern,
  },
  {
    id: 'minimal',
    name: 'Tối giản',
    description: 'Đơn giản, chỉ bảng giá, không trang trí',
    previewEmoji: '📝',
    renderHtml: renderMinimal,
  },
];

export const DEFAULT_STORE_INFO: StoreInfo = {
  name: 'KARAOKE',
  address: '',
  phone: '',
};

export function getTemplateById(id: string): BillTemplate {
  return BILL_TEMPLATES.find((t) => t.id === id) || BILL_TEMPLATES[0];
}
