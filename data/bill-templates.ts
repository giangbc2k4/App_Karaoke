// ============ BILL TEMPLATE ENGINE ============
// Mỗi template là 1 file HTML hoàn chỉnh, fixed width 80mm
// Dữ liệu bill được điền vào đúng vị trí tham số

import { BillData } from './store';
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
  renderHtml: (data: BillData, store: StoreInfo) => string;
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

// ============ TEMPLATE 1: CLASSIC ============

function renderClassic(data: BillData, store: StoreInfo): string {
  const itemRows = data.items
    .map(
      (i) => `
    <tr>
      <td style="text-align:left;padding:2px 0;">${i.name}</td>
      <td style="text-align:center;padding:2px 4px;">${i.consumed}</td>
      <td style="text-align:right;padding:2px 0;">${formatVND(i.price)}</td>
      <td style="text-align:right;padding:2px 0;font-weight:700;">${formatVND(i.total)}</td>
    </tr>`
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
  <tbody>${itemRows}</tbody>
</table>

<div class="dline"></div>

<div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0;">
  <span style="font-size:14px;font-weight:800;">TỔNG CỘNG</span>
  <span style="font-size:18px;font-weight:900;">${formatVND(data.grandTotal)}</span>
</div>

<div class="line"></div>

<div class="center" style="font-size:11px;margin-top:6px;">
  <div>Cảm ơn quý khách!</div>
  <div style="font-size:10px;color:#666;">Hẹn gặp lại lần sau</div>
</div>

</body></html>`;
}

// ============ TEMPLATE 2: MODERN ============

function renderModern(data: BillData, store: StoreInfo): string {
  const itemRows = data.items
    .map(
      (i) => `
    <tr>
      <td style="padding:4px 0;border-bottom:1px solid #eee;">
        <div style="font-weight:500;">${i.name}</div>
        <div style="font-size:10px;color:#888;">${i.consumed} × ${formatVND(i.price)}</div>
      </td>
      <td style="text-align:right;padding:4px 0;border-bottom:1px solid #eee;font-weight:600;">${formatVND(i.total)}</td>
    </tr>`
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

<table>${itemRows}</table>

<div style="border-top:2px solid #1a73e8;margin-top:6px;padding-top:8px;display:flex;justify-content:space-between;align-items:center;">
  <span style="font-size:13px;font-weight:700;color:#1a73e8;">TỔNG CỘNG</span>
  <span style="font-size:20px;font-weight:900;color:#d93025;">${formatVND(data.grandTotal)}</span>
</div>

<div style="text-align:center;margin-top:10px;padding-top:8px;border-top:1px dashed #ddd;">
  <div style="font-size:12px;">✨ Cảm ơn quý khách! ✨</div>
  <div style="font-size:10px;color:#888;margin-top:2px;">Hẹn gặp lại lần sau</div>
</div>

</body></html>`;
}

// ============ TEMPLATE 3: MINIMAL ============

function renderMinimal(data: BillData, store: StoreInfo): string {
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
  <tbody>${itemRows}</tbody>
</table>

<div style="border-top:1px solid #333;margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;">
  <span style="font-weight:700;">TỔNG</span>
  <span style="font-size:16px;font-weight:800;">${formatVND(data.grandTotal)}</span>
</div>

<div style="text-align:center;font-size:10px;color:#aaa;margin-top:8px;">
  Cảm ơn quý khách
</div>

</body></html>`;
}

// ============ TEMPLATE REGISTRY ============

export const BILL_TEMPLATES: BillTemplate[] = [
  {
    id: 'classic',
    name: 'Cổ điển',
    description: 'Bill truyền thống, đen trắng, font monospace',
    previewEmoji: '🧾',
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
