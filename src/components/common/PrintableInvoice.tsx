import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Download, X, Check, FileText, ExternalLink, ArrowLeft } from 'lucide-react';
import { Order } from '../../types';
import { formatBDT } from '../../data/bangladeshData';
import { useShop } from '../../context/ShopContext';
import { formatRaSaOrderCode } from '../../utils';

interface PrintableInvoiceProps {
  order: Order;
  onClose: () => void;
  invoiceNumber?: string;
}

const formatInvoiceDate = (dateValue: string): string => {
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const resolvePaymentKey = (method: string): 'cod' | 'bkash' | 'nagad' | 'other' => {
  const normalized = (method || '').trim().toLowerCase();
  if (normalized === 'cod' || normalized.includes('cash on delivery')) {
    return 'cod';
  }
  if (normalized.includes('bkash')) {
    return 'bkash';
  }
  if (normalized.includes('nagad')) {
    return 'nagad';
  }
  return 'other';
};

const formatCustomerAddress = (customer: Order['customer']): string => {
  const rawParts = [
    customer.streetAddress,
    customer.thana,
    customer.district,
    customer.division,
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean);

  const uniqueParts: string[] = [];
  for (const part of rawParts) {
    const lowerPart = part.toLowerCase();
    const alreadyIncluded = uniqueParts.some((existing) =>
      existing.toLowerCase().includes(lowerPart)
    );
    if (!alreadyIncluded) {
      uniqueParts.push(part);
    }
  }
  return uniqueParts.join(', ');
};

const wrapCanvasText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] => {
  if (!text) return [''];
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      current = testLine;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
};

const loadImageForCanvas = (src: string): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
};

// Build a valid single-page 5" x 3.5" PDF directly from a JPEG canvas (no dependencies needed)
const buildPdfBlobFromJpegCanvas = (canvas: HTMLCanvasElement): Blob => {
  const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const base64 = dataUrl.split(',')[1] || '';
  const binaryStr = atob(base64);
  const jpegBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    jpegBytes[i] = binaryStr.charCodeAt(i);
  }

  const pageWidthPt = 360; // 5 inches * 72 pt/in
  const pageHeightPt = Math.round((canvas.height / canvas.width) * pageWidthPt);
  const encoder = new TextEncoder();

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteCount = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteCount += bytes.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteCount += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  offsets[1] = byteCount;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = byteCount;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets[3] = byteCount;
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  offsets[4] = byteCount;
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const contentStream = `q ${pageWidthPt} 0 0 ${pageHeightPt} 0 0 cm /Im0 Do Q\n`;
  offsets[5] = byteCount;
  pushStr(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  const xrefOffset = byteCount;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
};

export const PrintableInvoice: React.FC<PrintableInvoiceProps> = ({
  order,
  onClose,
  invoiceNumber,
}) => {
  const { adminSettings, products } = useShop();

  const resolveItemProductId = (item: Order['items'][number]): string => {
    const matched = products.find(
      (p) =>
        p.id === item.productId ||
        p.name.toLowerCase().trim() === item.name.toLowerCase().trim()
    );
    return (item.sku || matched?.sku || '').replace(/^PBD-/i, '').trim();
  };
  const [isDownloadingJpg, setIsDownloadingJpg] = useState(false);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printPreviewUrls, setPrintPreviewUrls] = useState<{
    pdfUrl: string;
    htmlPrintUrl: string;
  } | null>(null);

  // Mark document body so @media print prints only #invoice-print-sheet cleanly
  useEffect(() => {
    document.body.classList.add('invoice-print-active');
    return () => {
      document.body.classList.remove('invoice-print-active');
    };
  }, []);

  // Revoke any generated blob URLs on unmount or regeneration
  useEffect(() => {
    return () => {
      if (printPreviewUrls) {
        URL.revokeObjectURL(printPreviewUrls.pdfUrl);
        URL.revokeObjectURL(printPreviewUrls.htmlPrintUrl);
      }
    };
  }, [printPreviewUrls]);

  // Derive deterministic #RaSa-XXX Invoice ID matching order numbers everywhere
  const formattedInvoiceId = invoiceNumber || formatRaSaOrderCode(order.orderNumber);

  const formattedDate = formatInvoiceDate(order.date);
  const fullAddress = formatCustomerAddress(order.customer);
  const activePaymentKey = resolvePaymentKey(order.paymentMethod);

  const paymentOptions: { key: 'cod' | 'bkash' | 'nagad'; label: string }[] = [
    { key: 'cod', label: 'Cash on Delivery' },
    { key: 'bkash', label: 'Bkash' },
    { key: 'nagad', label: 'Nagad' },
  ];

  const activeMethodLabel =
    activePaymentKey === 'cod'
      ? 'Cash on Delivery'
      : activePaymentKey === 'bkash'
        ? 'Bkash'
        : activePaymentKey === 'nagad'
          ? 'Nagad'
          : order.paymentMethod;

  const renderInvoiceCanvas = async (): Promise<HTMLCanvasElement | null> => {
    const SCALE = 3; // 300 DPI: 500x350 logical units -> 1500x1050 px (5" x 3.5")
    const W = 500;
    const padX = 16;
    const padY = 10;
    const innerW = W - padX * 2;
    const fontFamily = "'Plus Jakarta Sans', 'Hind Siliguri', Arial, sans-serif";

    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');
    if (!mCtx) return null;

    // Two-column FROM (left) & BILL TO (right, left-aligned) layout
    const billX = 198;
    const billColW = W - padX - billX;

    mCtx.font = `700 9.2px ${fontFamily}`;
    const addrLabel = 'Address: ';
    const addrLabelW = mCtx.measureText(addrLabel).width;

    mCtx.font = `600 9.2px ${fontFamily}`;
    const addrLines = wrapCanvasText(mCtx, fullAddress, billColW - addrLabelW - 4);

    mCtx.font = `700 9px ${fontFamily}`;
    const preparedItems = order.items.map((item, idx) => {
      const descLines = wrapCanvasText(mCtx, item.name, 200);
      const productId = resolveItemProductId(item);
      const productIdText = productId ? `Product ID: ${productId}` : '';
      const variantText =
        item.size || item.color
          ? [item.size ? `Size: ${item.size}` : '', item.color ? `Color: ${item.color}` : '']
              .filter(Boolean)
              .join(' · ')
          : '';
      const subLines: { text: string; isProductId: boolean }[] = [];
      if (productIdText) {
        subLines.push({ text: productIdText, isProductId: true });
      }
      if (variantText) {
        subLines.push({ text: variantText, isProductId: false });
      }
      const rowH = Math.max(16.5, descLines.length * 10 + subLines.length * 9 + 5);
      return { item, sl: String(idx + 1), descLines, subLines, rowH };
    });

    const headerH = 74;
    const billContentH = Math.max(50, 41 + addrLines.length * 11 + 6);
    const summaryHeaderH = 32;
    const itemsTotalH = preparedItems.reduce((sum, r) => sum + r.rowH, 0);
    const totalsBlockH = order.discount > 0 ? 56 : 46;
    const footerH = 42;
    const neededH =
      padY * 2 + headerH + billContentH + summaryHeaderH + itemsTotalH + totalsBlockH + footerH + 8;
    const H = Math.max(350, Math.ceil(neededH));

    const canvas = document.createElement('canvas');
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(SCALE, SCALE);

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // Load logo image
    const logoImg = await loadImageForCanvas(adminSettings.websiteLogo || '');

    let y = padY;

    // Top Left: Larger Website Logo + Slogan
    if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
      const targetH = 56;
      const aspect = logoImg.naturalWidth / logoImg.naturalHeight;
      const drawW = Math.min(205, targetH * aspect);
      const drawH = drawW / aspect;
      const drawY = y + Math.max(0, (targetH - drawH) / 2);
      ctx.drawImage(logoImg, padX, drawY, drawW, drawH);
    } else {
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(padX, y + 6, 40, 40, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 15px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RS', padX + 20, y + 26);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 18px ${fontFamily}`;
      ctx.fillText(adminSettings.websiteLogoText || 'RaSa Shop', padX + 48, y + 26);
    }

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#475569';
    ctx.font = `700 9.5px ${fontFamily}`;
    ctx.fillText('Everything Products You Love', padX, y + 58);

    // Top Right: INVOICE + ID + Date
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1d4ed8';
    ctx.font = `900 22px ${fontFamily}`;
    ctx.fillText('INVOICE', W - padX, y + 4);

    ctx.fillStyle = '#0f172a';
    ctx.font = `800 10.5px ${fontFamily}`;
    ctx.fillText(`Invoice ID: ${formattedInvoiceId}`, W - padX, y + 30);

    ctx.fillStyle = '#334155';
    ctx.font = `600 9.8px ${fontFamily}`;
    ctx.fillText(`Invoice Date: ${formattedDate}`, W - padX, y + 44);

    y += headerH;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(W - padX, y);
    ctx.stroke();

    // Second Row: Bold FROM (Left) & Bold BILL TO (Right column, left-aligned for neat address layout)
    y += 6;
    const fromTopY = y;

    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.roundRect(padX, fromTopY - 2, innerW, billContentH - 2, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(billX - 10, fromTopY + 3);
    ctx.lineTo(billX - 10, fromTopY + billContentH - 8);
    ctx.stroke();

    // Left: FROM (Bold)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 11px ${fontFamily}`;
    ctx.fillText('FROM:', padX + 8, fromTopY + 3);

    ctx.fillStyle = '#0f172a';
    ctx.font = `800 10.5px ${fontFamily}`;
    ctx.fillText('RaSa.com', padX + 8, fromTopY + 18);

    ctx.fillStyle = '#334155';
    ctx.font = `700 9.5px ${fontFamily}`;
    ctx.fillText('+880 1400433260', padX + 8, fromTopY + 30.5);

    // Right: BILL TO (Bold + structured left-aligned address)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 11px ${fontFamily}`;
    ctx.fillText('BILL TO:', billX, fromTopY + 3);

    ctx.font = `800 9.2px ${fontFamily}`;
    ctx.fillStyle = '#0f172a';
    const nameLabel = 'Name: ';
    const nameLabelW = ctx.measureText(nameLabel).width;
    ctx.fillText(nameLabel, billX, fromTopY + 17.5);
    ctx.font = `600 9.2px ${fontFamily}`;
    ctx.fillStyle = '#1e293b';
    ctx.fillText(order.customer.name, billX + nameLabelW, fromTopY + 17.5);

    ctx.font = `800 9.2px ${fontFamily}`;
    ctx.fillStyle = '#0f172a';
    const phoneLabel = 'Phone: ';
    const phoneLabelW = ctx.measureText(phoneLabel).width;
    ctx.fillText(phoneLabel, billX, fromTopY + 29);
    ctx.font = `600 9.2px ${fontFamily}`;
    ctx.fillStyle = '#1e293b';
    ctx.fillText(order.customer.phone, billX + phoneLabelW, fromTopY + 29);

    ctx.font = `800 9.2px ${fontFamily}`;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(addrLabel, billX, fromTopY + 40.5);
    ctx.font = `600 9.2px ${fontFamily}`;
    ctx.fillStyle = '#334155';
    addrLines.forEach((line, idx) => {
      ctx.fillText(line, billX + addrLabelW, fromTopY + 40.5 + idx * 11);
    });

    y = fromTopY + billContentH + 3;

    // INVOICE SUMMARY Heading
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 10px ${fontFamily}`;
    ctx.fillText('INVOICE SUMMARY', padX, y);

    // Table Header
    y += 13;
    const colSlX = padX + 5;
    const colDescX = padX + 42;
    const colQtyX = padX + 292;
    const colUnitX = padX + 382;
    const colAmtX = W - padX - 5;

    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(padX, y, innerW, 16.5);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(W - padX, y);
    ctx.moveTo(padX, y + 16.5);
    ctx.lineTo(W - padX, y + 16.5);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.font = `800 8.8px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText('Sl.No.', colSlX, y + 4);
    ctx.fillText('Item Description', colDescX, y + 4);
    ctx.textAlign = 'center';
    ctx.fillText('Qty', colQtyX, y + 4);
    ctx.textAlign = 'right';
    ctx.fillText('Unit Price', colUnitX, y + 4);
    ctx.fillText('Amount', colAmtX, y + 4);

    y += 16.5;

    // Table Rows
    preparedItems.forEach((row, idx) => {
      const rowTop = y;
      ctx.fillStyle = '#334155';
      ctx.font = `700 8.8px ${fontFamily}`;
      ctx.textAlign = 'left';
      ctx.fillText(row.sl, colSlX, rowTop + 3.5);

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 8.8px ${fontFamily}`;
      row.descLines.forEach((line, lIdx) => {
        ctx.fillText(line, colDescX, rowTop + 3.5 + lIdx * 10);
      });

      row.subLines.forEach((sub, sIdx) => {
        if (sub.isProductId) {
          ctx.fillStyle = '#475569';
          ctx.font = `600 7.6px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
        } else {
          ctx.fillStyle = '#64748b';
          ctx.font = `500 7.8px ${fontFamily}`;
        }
        ctx.fillText(sub.text, colDescX, rowTop + 3.5 + row.descLines.length * 10 + sIdx * 9, 200);
      });

      ctx.fillStyle = '#0f172a';
      ctx.font = `700 8.8px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(row.item.quantity), colQtyX, rowTop + 3.5);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#334155';
      ctx.font = `600 8.8px ${fontFamily}`;
      ctx.fillText(formatBDT(row.item.price), colUnitX, rowTop + 3.5);

      ctx.fillStyle = '#0f172a';
      ctx.font = `800 8.8px ${fontFamily}`;
      ctx.fillText(formatBDT(row.item.price * row.item.quantity), colAmtX, rowTop + 3.5);

      y += row.rowH;
      if (idx < preparedItems.length - 1) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(W - padX, y);
        ctx.stroke();
      }
    });

    // Totals Block (Right-aligned with LARGER Total Amount)
    y += 5;
    const totLabelX = W - padX - 192;
    const totValX = W - padX;
    let ty = y;

    ctx.font = `600 9px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.fillText('Subtotal:', totLabelX, ty);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(formatBDT(order.subtotal), totValX, ty);
    ty += 11;

    if (order.discount > 0) {
      const discountLabel = order.couponCode
        ? `Discount: ${order.couponCode}`
        : 'Discount:';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#047857';
      ctx.fillText(discountLabel, totLabelX, ty, 134);
      ctx.textAlign = 'right';
      ctx.fillText(`-${formatBDT(order.discount)}`, totValX, ty);
      ty += 11;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.fillText('Delivery Charge:', totLabelX, ty);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(
      order.deliveryCharge === 0 ? 'Free' : formatBDT(order.deliveryCharge),
      totValX,
      ty
    );
    ty += 12.5;

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(totLabelX, ty);
    ctx.lineTo(totValX, ty);
    ctx.stroke();
    ty += 4;

    // Larger Total Amount line
    ctx.font = `900 12.5px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Total Amount:', totLabelX, ty + 1);
    ctx.font = `900 14.5px ${fontFamily}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1d4ed8';
    ctx.fillText(formatBDT(order.totalAmount), totValX, ty);

    // Footer: Payment Methods
    const sectionBottom = ty + 18;
    const footerTop = Math.max(sectionBottom + 4, H - padY - 34);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, footerTop);
    ctx.lineTo(W - padX, footerTop);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e293b';
    ctx.font = `900 8.8px ${fontFamily}`;
    ctx.fillText('PAYMENT METHODS', padX, footerTop + 5);

    let optX = padX;
    const optY = footerTop + 17;
    const allOptions =
      activePaymentKey === 'other'
        ? [...paymentOptions, { key: 'other' as const, label: order.paymentMethod }]
        : paymentOptions;

    allOptions.forEach((opt) => {
      const isSelected = activePaymentKey === opt.key;
      ctx.font = `${isSelected ? '800' : '600'} 8.5px ${fontFamily}`;
      const labelW = ctx.measureText(opt.label).width;
      const boxW = labelW + 22;

      ctx.fillStyle = isSelected ? '#eff6ff' : '#ffffff';
      ctx.strokeStyle = isSelected ? '#2563eb' : '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(optX, optY, boxW, 15, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isSelected ? '#2563eb' : '#ffffff';
      ctx.strokeStyle = isSelected ? '#2563eb' : '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(optX + 4, optY + 3.5, 8, 8, 1.5);
      ctx.fill();
      ctx.stroke();

      if (isSelected) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(optX + 5.8, optY + 7.5);
        ctx.lineTo(optX + 7.4, optY + 9.3);
        ctx.lineTo(optX + 10.4, optY + 5.7);
        ctx.stroke();
      }

      ctx.fillStyle = isSelected ? '#1d4ed8' : '#94a3b8';
      ctx.textAlign = 'left';
      ctx.fillText(opt.label, optX + 15, optY + 3.5);

      optX += boxW + 6;
    });

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 8.5px ${fontFamily}`;
    ctx.fillText(`Paid Via: ${activeMethodLabel}`, W - padX, footerTop + 6);

    ctx.fillStyle = '#475569';
    ctx.font = `600 8px ${fontFamily}`;
    ctx.fillText(`Status: ${order.paymentStatus}`, W - padX, footerTop + 16);

    if (order.transactionId) {
      ctx.fillStyle = '#334155';
      ctx.font = `600 7.8px monospace`;
      ctx.fillText(`TrxID: ${order.transactionId}`, W - padX, footerTop + 26);
    }

    return canvas;
  };

  const openInteractivePrintPreview = async () => {
    setIsPreparingPrint(true);
    try {
      const canvas = await renderInvoiceCanvas();
      if (!canvas) return;

      const pdfBlob = buildPdfBlobFromJpegCanvas(canvas);
      const pdfUrl = URL.createObjectURL(pdfBlob);

      const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.96);
      const printHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>INVOICE ${formattedInvoiceId}</title>
  <style>
    @page { size: 5in 3.5in; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .toolbar {
      display: flex;
      gap: 10px;
      background: #ffffff;
      padding: 10px 16px;
      border-radius: 10px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.08);
    }
    .btn {
      background: #2563eb;
      color: #ffffff;
      border: 0;
      padding: 8px 16px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
    .sheet {
      width: 5in;
      height: auto;
      background: #ffffff;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.12);
      display: block;
    }
    @media print {
      body { margin: 0; padding: 0; background: #ffffff; display: block; }
      .toolbar { display: none !important; }
      .sheet { width: 5in; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">Print Invoice</button>
  </div>
  <img class="sheet" src="${jpgDataUrl}" alt="Invoice ${formattedInvoiceId}" />
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.focus(); window.print(); }, 200);
    });
  </script>
</body>
</html>`;
      const htmlBlob = new Blob([printHtml], { type: 'text/html' });
      const htmlPrintUrl = URL.createObjectURL(htmlBlob);

      setPrintPreviewUrls((prev) => {
        if (prev) {
          URL.revokeObjectURL(prev.pdfUrl);
          URL.revokeObjectURL(prev.htmlPrintUrl);
        }
        return { pdfUrl, htmlPrintUrl };
      });
    } finally {
      setIsPreparingPrint(false);
    }
  };

  const handlePrint = () => {
    let beforePrintFired = false;

    const handleBeforePrint = () => {
      beforePrintFired = true;
    };

    window.addEventListener('beforeprint', handleBeforePrint, { once: true });

    try {
      window.focus();
      window.print();
    } catch {
      // Blocked by iframe sandbox — handled below
    }

    // If native browser printer dialog was suppressed by an embedded preview iframe sandbox,
    // show the embedded Printer Preview (with Chrome PDF Printer button & New Tab Print Dialog link)
    window.setTimeout(() => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      if (!beforePrintFired) {
        void openInteractivePrintPreview();
      }
    }, 550);
  };

  const handleDownloadJpg = async () => {
    if (isDownloadingJpg) return;
    setIsDownloadingJpg(true);

    try {
      const canvas = await renderInvoiceCanvas();
      if (!canvas) return;
      const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.96);
      const link = document.createElement('a');
      const safeId = formattedInvoiceId.replace(/[^a-zA-Z0-9_-]/g, '');
      link.download = `Invoice-${safeId}.jpg`;
      link.href = jpgDataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloadingJpg(false);
    }
  };

  const renderInvoiceBody = (elementId: string) => (
    <div
      id={elementId}
      className="w-[5in] min-h-[3.5in] bg-white border border-slate-200 shadow-xs px-4 py-2.5 text-slate-900 flex flex-col justify-between box-border"
    >
      <div>
        {/* Top Row: Left (Larger Website Logo + Slogan) | Right (INVOICE, Invoice ID, Invoice Date) */}
        <div className="flex items-start justify-between gap-3 pb-2 border-b border-slate-300">
          <div className="flex flex-col items-start">
            {adminSettings.websiteLogo ? (
              <img
                src={adminSettings.websiteLogo}
                alt={adminSettings.websiteLogoText || 'RaSa.com'}
                className="h-[68px] w-auto max-w-[220px] object-contain"
              />
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-lg">
                  RS
                </div>
                <span className="font-black text-2xl text-slate-900 tracking-tight">
                  {adminSettings.websiteLogoText || 'RaSa Shop'}
                </span>
              </div>
            )}
            <p className="mt-1 text-[10.5px] font-bold text-slate-600 tracking-tight">
              Everything Products You Love
            </p>
          </div>

          <div className="text-right shrink-0 pt-1">
            <h1 className="text-2xl font-black tracking-wider text-blue-700 leading-none">
              INVOICE
            </h1>
            <p className="mt-1.5 text-[11px] font-bold text-slate-800">
              Invoice ID:{' '}
              <span className="font-mono font-extrabold text-slate-950">{formattedInvoiceId}</span>
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-700">
              Invoice Date:{' '}
              <span className="font-bold text-slate-900">{formattedDate}</span>
            </p>
          </div>
        </div>

        {/* Second Row: Bold FROM (Left) & Bold BILL TO (Right) */}
        <div className="my-2 px-2.5 py-2 rounded-lg bg-slate-50/90 border border-slate-200 grid grid-cols-[0.8fr_1.4fr] gap-3 leading-snug">
          <div className="pr-2 border-r border-slate-200">
            <p className="text-xs font-black uppercase tracking-wider text-slate-950 mb-0.5">
              FROM:
            </p>
            <p className="font-extrabold text-slate-950 text-xs">RaSa.com</p>
            <p className="font-bold text-slate-700 text-[11px] mt-0.5">+880 1400433260</p>
          </div>

          <div className="text-left">
            <p className="text-xs font-black uppercase tracking-wider text-slate-950 mb-0.5">
              BILL TO:
            </p>
            <p className="text-[11px] text-slate-800">
              <span className="font-extrabold text-slate-950">Name:</span>{' '}
              <span className="font-semibold">{order.customer.name}</span>
            </p>
            <p className="text-[11px] text-slate-800 mt-0.5">
              <span className="font-extrabold text-slate-950">Phone:</span>{' '}
              <span className="font-semibold">{order.customer.phone}</span>
            </p>
            <div className="text-[10.5px] text-slate-700 mt-0.5 leading-snug flex items-start gap-1">
              <span className="font-extrabold text-slate-950 shrink-0">Address:</span>
              <span className="font-medium text-slate-700">{fullAddress}</span>
            </div>
          </div>
        </div>

        {/* INVOICE SUMMARY Table */}
        <div className="pt-0.5">
          <h2 className="text-[10.5px] font-black uppercase tracking-wider text-slate-900 mb-1">
            INVOICE SUMMARY
          </h2>

          <table className="w-full text-left border-collapse text-[10px]">
            <thead>
              <tr className="bg-slate-100 border-y border-slate-300 text-slate-800 font-extrabold">
                <th className="py-1 px-1.5 w-10">Sl.No.</th>
                <th className="py-1 px-1.5">Item Description</th>
                <th className="py-1 px-1.5 text-center w-9">Qty</th>
                <th className="py-1 px-1.5 text-right w-16">Unit Price</th>
                <th className="py-1 px-1.5 text-right w-16">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {order.items.map((item, idx) => {
                const productId = resolveItemProductId(item);
                return (
                  <tr key={idx}>
                    <td className="py-1 px-1.5 font-semibold text-slate-700 tabular-nums align-top">
                      {idx + 1}
                    </td>
                    <td className="py-1 px-1.5 align-top">
                      <p className="font-bold text-slate-900 leading-tight">{item.name}</p>
                      {productId && (
                        <p className="text-[8.5px] font-mono font-semibold text-slate-600 leading-tight mt-0.5 tabular-nums">
                          Product ID: {productId}
                        </p>
                      )}
                      {(item.size || item.color) && (
                        <p className="text-[8.5px] text-slate-500 mt-0.5">
                          {item.size && `Size: ${item.size}`}
                          {item.size && item.color && ' · '}
                          {item.color && `Color: ${item.color}`}
                        </p>
                      )}
                    </td>
                    <td className="py-1 px-1.5 text-center font-bold text-slate-800 tabular-nums align-top">
                      {item.quantity}
                    </td>
                    <td className="py-1 px-1.5 text-right text-slate-700 tabular-nums align-top">
                      {formatBDT(item.price)}
                    </td>
                    <td className="py-1 px-1.5 text-right font-bold text-slate-900 tabular-nums align-top">
                      {formatBDT(item.price * item.quantity)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Totals Summary with LARGER Total Amount */}
          <div className="mt-1.5 flex justify-end">
            <div className="w-48 space-y-0.5 text-[9.5px] pt-0.5">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-semibold text-slate-800 tabular-nums">
                  {formatBDT(order.subtotal)}
                </span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between gap-2 text-emerald-700">
                  <span className="truncate">
                    Discount:
                    {order.couponCode && (
                      <strong className="ml-1 font-mono font-bold">{order.couponCode}</strong>
                    )}
                  </span>
                  <span className="font-semibold tabular-nums shrink-0">
                    -{formatBDT(order.discount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge:</span>
                <span className="font-semibold text-slate-800 tabular-nums">
                  {order.deliveryCharge === 0 ? 'Free' : formatBDT(order.deliveryCharge)}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-1 mt-0.5 border-t-2 border-slate-300">
                <span className="text-sm font-black text-slate-950">Total Amount:</span>
                <span className="text-base font-black tabular-nums text-blue-700">
                  {formatBDT(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Payment Methods */}
      <div className="pt-2 mt-1.5 border-t border-slate-300">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[9.5px] font-black uppercase tracking-wider text-slate-800 mb-1">
              Payment Methods
            </p>
            <div className="flex flex-wrap items-center gap-2 text-[9.5px]">
              {paymentOptions.map((option) => {
                const isSelected = activePaymentKey === option.key;
                return (
                  <div
                    key={option.key}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                      isSelected
                        ? 'bg-blue-50 border-blue-600 text-blue-700 font-extrabold'
                        : 'bg-white border-slate-200 text-slate-400 font-medium'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-xs flex items-center justify-center border ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <span>{option.label}</span>
                  </div>
                );
              })}
              {activePaymentKey === 'other' && (
                <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border bg-blue-50 border-blue-600 text-blue-700 font-extrabold">
                  <span className="w-3 h-3 rounded-xs flex items-center justify-center bg-blue-600 border border-blue-600 text-white">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span>{order.paymentMethod}</span>
                </div>
              )}
            </div>
          </div>

          <div className="text-right text-[9px] leading-tight">
            <p className="font-bold text-slate-800">
              Paid Via:{' '}
              <span className="text-blue-700 font-extrabold">{activeMethodLabel}</span>
            </p>
            <p className="text-slate-500 mt-0.5">
              Status: <span className="font-semibold text-slate-700">{order.paymentStatus}</span>
            </p>
            {order.transactionId && (
              <p className="text-slate-600 font-mono mt-0.5">
                TrxID: {order.transactionId}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Interactive Modal Preview (hidden during browser printing) */}
      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/75 dark:bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 no-print">
        <div className="relative w-full max-w-[calc(5in+4rem)] bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-neutral-800">
          {/* Modal Controls */}
          <div className="px-4 py-3 bg-slate-100 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600 dark:text-neutral-200" />
              <span className="text-sm font-black text-slate-900 dark:text-neutral-100 tracking-tight">
                INVOICE · {formattedInvoiceId}
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 text-[10px] font-bold text-blue-700 dark:text-neutral-300">
                Width 5&quot; × Height 3.5&quot;
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadJpg}
                disabled={isDownloadingJpg}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:border dark:border-neutral-700 disabled:opacity-60 text-white dark:text-neutral-100 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isDownloadingJpg ? 'Saving JPG...' : 'Download JPG'}</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={isPreparingPrint}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white disabled:opacity-60 text-white dark:text-neutral-950 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isPreparingPrint ? 'Opening Printer...' : 'Print Invoice'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-100 rounded-lg hover:bg-slate-200 dark:hover:bg-neutral-800 cursor-pointer"
                aria-label="Close invoice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {printPreviewUrls ? (
            <div className="p-4 bg-slate-50 dark:bg-neutral-900 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50 dark:bg-neutral-800 border border-blue-200 dark:border-neutral-700 rounded-xl px-3.5 py-2.5">
                <div className="text-xs font-semibold text-blue-950 dark:text-neutral-200">
                  Use the <strong>Print (Printer) icon</strong> in the top-right toolbar of the print sheet below, or open the printer dialog in a dedicated tab:
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={printPreviewUrls.htmlPrintUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 dark:bg-neutral-100 dark:hover:bg-white text-white dark:text-neutral-950 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Printer Dialog</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPrintPreviewUrls(null)}
                    className="px-2.5 py-1.5 bg-white dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-700 border border-slate-300 dark:border-neutral-600 text-slate-700 dark:text-neutral-200 text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                </div>
              </div>
              <div className="rounded-xl overflow-hidden border border-slate-300 dark:border-neutral-700 bg-white">
                <iframe
                  src={printPreviewUrls.pdfUrl}
                  title={`Print Invoice ${formattedInvoiceId}`}
                  className="w-full h-[420px] border-0"
                />
              </div>
            </div>
          ) : (
            /* Printable Paper Preview Canvas */
            <div className="p-4 bg-slate-50 dark:bg-neutral-900 flex justify-center overflow-x-auto">
              {renderInvoiceBody('printable-invoice')}
            </div>
          )}
        </div>
      </div>

      {/* Dedicated Clean Print Portal (visible only in @media print) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="invoice-print-sheet" className="hidden print:block bg-white">
            {renderInvoiceBody('printable-invoice-print')}
          </div>,
          document.body
        )}
    </>
  );
};
