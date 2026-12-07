import { jsPDF } from 'jspdf';
import { formatPrice } from '../data/i18n.ts';
import { toDateSafe } from '../data/orderWorkflow.ts';
import type { CurrencyCode, DiningMode, DiningOrder, PaymentMethod } from '../types/luxora.ts';

function formatModeLabel(mode: DiningMode): string {
  switch (mode) {
    case 'room_service':
      return 'In-Room Dining';
    case 'table_ordering':
      return 'Table QR Ordering';
    case 'takeaway':
      return 'Express Takeaway';
    case 'dine_in':
    default:
      return 'Main Dining Room';
  }
}

function formatPaymentLabel(method: PaymentMethod): string {
  switch (method) {
    case 'room_charge':
      return 'Hotel Room Folio Charge';
    case 'card_at_table':
      return 'Card Settlement at Table';
    case 'pay_at_counter':
    default:
      return 'Settled at Hospitality Desk';
  }
}

function formatInvoiceTimestamp(date: Date): string {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Normalizes strings for standard PDF WinAnsi fonts while keeping ASCII punctuation clean.
 */
function sanitizePdfText(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .trim();
}

export function downloadOrderReceiptPdf(
  order: DiningOrder,
  currency: CurrencyCode = 'LKR'
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 18;
  const contentWidth = pageWidth - marginX * 2; // 174mm
  const bottomLimit = pageHeight - 28;

  const gold: [number, number, number] = [154, 123, 62];
  const obsidian: [number, number, number] = [16, 16, 16];
  const charcoal: [number, number, number] = [23, 23, 23];
  const muted: [number, number, number] = [107, 101, 92];
  const ivoryTint: [number, number, number] = [248, 245, 239];
  const rowAltTint: [number, number, number] = [252, 250, 246];
  const hairline: [number, number, number] = [226, 220, 209];

  const issuedDate = toDateSafe(order.updatedAt) ?? toDateSafe(order.createdAt) ?? new Date();
  const placedDate = toDateSafe(order.createdAt) ?? issuedDate;
  const invoiceNumber = `LUX-${order.id.replace(/[^a-zA-Z0-9]/g, '').slice(-10).toUpperCase()}`;

  const fmt = (amountLkr: number) => formatPrice(amountLkr, currency, 'en');

  const drawTopAccent = () => {
    doc.setFillColor(...gold);
    doc.rect(0, 0, pageWidth, 2.2, 'F');
  };

  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm <= bottomLimit) return;
    doc.addPage();
    drawTopAccent();
    y = 18;
  };

  // Page 1 Header
  drawTopAccent();

  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...obsidian);
  doc.text('LUXORA', marginX, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...gold);
  doc.text('FIVE-STAR LUXURY DINING  |  COLOMBO', marginX, y + 5.2);

  doc.setFont('times', 'italic');
  doc.setFontSize(9.5);
  doc.setTextColor(...muted);
  doc.text('An Extraordinary Taste of Luxury.', marginX, y + 10.5);

  // Right-aligned Invoice Meta
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...obsidian);
  doc.text('GUEST DINING INVOICE', pageWidth - marginX, y - 0.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...muted);
  doc.text(`Invoice No: ${invoiceNumber}`, pageWidth - marginX, y + 5, { align: 'right' });
  doc.text(`Order Ref: ${order.id}`, pageWidth - marginX, y + 9.5, { align: 'right' });
  doc.text(`Settled: ${formatInvoiceTimestamp(issuedDate)}`, pageWidth - marginX, y + 14, {
    align: 'right',
  });

  y += 20;
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.45);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  // Guest & Venue Details Panel
  const panelHeight = 31;
  doc.setFillColor(...ivoryTint);
  doc.setDrawColor(...hairline);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, contentWidth, panelHeight, 2, 2, 'FD');

  const colLeftX = marginX + 5;
  const colRightX = marginX + contentWidth / 2 + 4;
  let metaY = y + 6.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...gold);
  doc.text('GUEST & SERVICE DETAILS', colLeftX, metaY);
  doc.text('VENUE & SETTLEMENT', colRightX, metaY);

  metaY += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...charcoal);
  doc.text(sanitizePdfText(order.guestName || 'Distinguished Guest'), colLeftX, metaY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...charcoal);
  doc.text(`LUXORA Oceanfront Tower, Level 28`, colRightX, metaY);

  metaY += 5;
  const locationSuffix = order.tableNumber
    ? `  |  Table ${sanitizePdfText(order.tableNumber)}`
    : order.roomNumber
      ? `  |  Suite ${sanitizePdfText(order.roomNumber)}`
      : '';
  doc.setTextColor(...muted);
  doc.text(`${formatModeLabel(order.diningMode)}${locationSuffix}`, colLeftX, metaY);
  doc.text('Galle Face Waterfront, Colombo 03', colRightX, metaY);

  metaY += 5;
  doc.text(`Placed: ${formatInvoiceTimestamp(placedDate)}`, colLeftX, metaY);
  doc.text(`Payment: ${formatPaymentLabel(order.paymentMethod)}`, colRightX, metaY);

  y += panelHeight + 9;

  // Itemized Table Header
  const drawTableHeader = () => {
    doc.setFillColor(...charcoal);
    doc.rect(marginX, y, contentWidth, 8.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(248, 245, 239);
    doc.text('QTY', marginX + 4, y + 5.6);
    doc.text('COURSE DESCRIPTION', marginX + 18, y + 5.6);
    doc.text('UNIT PRICE', marginX + 132, y + 5.6, { align: 'right' });
    doc.text('TOTAL', pageWidth - marginX - 4, y + 5.6, { align: 'right' });
    y += 8.5;
  };

  drawTableHeader();

  // Itemized Rows
  order.items.forEach((item, idx) => {
    const cleanName = sanitizePdfText(item.name);
    const nameLines = doc.splitTextToSize(cleanName, 84) as string[];
    const extraParts: string[] = [];
    if (item.customization) extraParts.push(sanitizePdfText(item.customization));
    if (item.notes) extraParts.push(`Note: "${sanitizePdfText(item.notes)}"`);
    const extraText = extraParts.join('  |  ');
    const extraLines = extraText ? (doc.splitTextToSize(extraText, 84) as string[]) : [];

    const rowHeight = Math.max(10, nameLines.length * 4.5 + extraLines.length * 3.8 + 5.5);

    if (y + rowHeight > bottomLimit) {
      doc.addPage();
      drawTopAccent();
      y = 18;
      drawTableHeader();
    }

    if (idx % 2 === 1) {
      doc.setFillColor(...rowAltTint);
      doc.rect(marginX, y, contentWidth, rowHeight, 'F');
    }

    const textStartY = y + 5.8;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...gold);
    doc.text(`${item.quantity}x`, marginX + 4, textStartY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...charcoal);
    doc.text(nameLines, marginX + 18, textStartY);

    if (extraLines.length > 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.8);
      doc.setTextColor(...muted);
      doc.text(extraLines, marginX + 18, textStartY + nameLines.length * 4.5 + 0.5);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(...muted);
    doc.text(fmt(item.unitPriceLkr), marginX + 132, textStartY, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...charcoal);
    doc.text(fmt(item.lineTotalLkr), pageWidth - marginX - 4, textStartY, { align: 'right' });

    y += rowHeight;
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.2);
    doc.line(marginX, y, pageWidth - marginX, y);
  });

  y += 8;

  // Financial Summary Block
  const summaryWidth = 86;
  const summaryX = pageWidth - marginX - summaryWidth;
  const summaryRows: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: 'Culinary Subtotal', value: fmt(order.subtotalLkr) },
    { label: 'Hospitality Service Charge', value: fmt(order.serviceChargeLkr) },
    { label: 'Taxes & Levies', value: fmt(order.taxLkr) },
  ];

  if (order.discountLkr > 0) {
    summaryRows.push({
      label: order.discountCode ? `Privilege (${sanitizePdfText(order.discountCode)})` : 'Privilege Discount',
      value: `- ${fmt(order.discountLkr)}`,
      accent: true,
    });
  }

  const summaryBlockHeight = summaryRows.length * 6 + (currency !== 'LKR' ? 22 : 16);
  ensureSpace(summaryBlockHeight);

  summaryRows.forEach((row) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...(row.accent ? gold : muted));
    doc.text(row.label, summaryX, y);
    doc.setFont('helvetica', row.accent ? 'bold' : 'normal');
    doc.text(row.value, pageWidth - marginX, y, { align: 'right' });
    y += 6;
  });

  y += 1.5;
  doc.setDrawColor(...gold);
  doc.setLineWidth(0.5);
  doc.line(summaryX, y, pageWidth - marginX, y);
  y += 6.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...obsidian);
  doc.text('TOTAL SETTLED', summaryX, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(...gold);
  doc.text(fmt(order.totalLkr), pageWidth - marginX, y, { align: 'right' });

  if (currency !== 'LKR') {
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(
      `Base Sri Lankan Rupee Ledger: ${formatPrice(order.totalLkr, 'LKR', 'en')}`,
      pageWidth - marginX,
      y,
      { align: 'right' }
    );
  }

  // Optional Notes Block
  const noteEntries: string[] = [];
  if (order.deliveryInstructions) {
    noteEntries.push(`Delivery Note: ${sanitizePdfText(order.deliveryInstructions)}`);
  }
  if (order.specialInstructions) {
    noteEntries.push(`Culinary Note: ${sanitizePdfText(order.specialInstructions)}`);
  }

  if (noteEntries.length > 0) {
    y += 12;
    const noteLines = doc.splitTextToSize(noteEntries.join('  |  '), contentWidth - 8) as string[];
    const boxHeight = noteLines.length * 4.4 + 8;
    ensureSpace(boxHeight + 4);

    doc.setFillColor(...ivoryTint);
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.25);
    doc.roundedRect(marginX, y, contentWidth, boxHeight, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(noteLines, marginX + 4, y + 5.5);
    y += boxHeight;
  }

  // Consistent Footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...hairline);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 21, pageWidth - marginX, pageHeight - 21);

    doc.setFont('times', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(...charcoal);
    doc.text(
      'Thank you for dining with LUXORA Luxury Dining.',
      marginX,
      pageHeight - 15.5
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text(
      '+94 11 288 9000  |  concierge@luxora.lk  |  Galle Face Waterfront, Colombo 03',
      marginX,
      pageHeight - 11
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 11, {
      align: 'right',
    });
  }

  const filename = `LUXORA-Receipt-${invoiceNumber}.pdf`;
  doc.save(filename);
  return filename;
}
