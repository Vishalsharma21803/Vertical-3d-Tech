import { jsPDF } from 'jspdf';
import { ALL_PANEL_IDS, PANEL_DISPLAY_LABELS } from '@/constants/panels';
import { getDefaultProduct, getProductById } from '@/products/registry';
import { buildPanelPantoneMap } from '@/services/shopifyService';
import type { ConfigurationState } from '@/types/configuration';
import type { PricingQuote } from '@/types/pricing';
import type { CapturedViews } from '@/types/shopify';
import { hexToRgb } from '@/utils/color';
import { formatCurrencyUsd } from '@/utils/uvGeometry';

export interface ProductionPdfPayload {
  readonly configuration: ConfigurationState;
  readonly quote: PricingQuote;
  readonly previews: CapturedViews;
}

/**
 * Generates a structured 2-page Production Summary & Shopify Order Attachment PDF.
 * Page 1: Order metadata, product specs, itemized dynamic pricing, and 4-angle 3D renders.
 * Page 2: Panel Pantone color schedule, text/image artwork manifest, notes, and flat 2D UV print proof.
 */
export function generateProductionSummaryPdf(payload: ProductionPdfPayload): jsPDF {
  const { configuration, quote, previews } = payload;
  const product = getProductById(configuration.productId) ?? getDefaultProduct();
  const variant = product.variants[configuration.size];
  const frameChoice = product.frameOptions.find((f) => f.id === configuration.frame);
  const sideChoice = product.sideWallOptions.find((s) => s.id === configuration.sideWalls);
  const halfChoice = product.halfWallOptions.find((h) => h.id === configuration.halfWalls);
  const pantoneMap = buildPanelPantoneMap(configuration.panelColors);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 14;
  const contentW = pageW - margin * 2;

  // ===================== PAGE 1 =====================
  // Header band
  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(241, 178, 65);
  doc.rect(0, 28, pageW, 1.5, 'F');

  doc.setTextColor(250, 250, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('PRODUCTION SPECIFICATION & ORDER PROOF', margin, 12.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 212, 216);
  doc.text(
    `Shopify Order Attachment Spec  |  ${variant.name}  |  Quote ${quote.quoteId}`,
    margin,
    20
  );

  // Right header metadata badge
  doc.setTextColor(241, 178, 65);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`ID: ${configuration.designId}`, pageW - margin, 12.5, { align: 'right' });
  doc.setTextColor(212, 212, 216);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Generated: ${new Date(configuration.updatedAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })}`,
    pageW - margin,
    20,
    { align: 'right' }
  );

  let y = 37;

  // Section 1: Configuration Specifications & Pricing (2 columns)
  const colGap = 6;
  const leftW = contentW * 0.48;
  const rightW = contentW - leftW - colGap;
  const rightX = margin + leftW + colGap;

  // Compute dynamic box height so ALL pricing line items fit without truncation
  const specRows: [string, string][] = [
    ['Product', variant.name],
    ['Dimensions', variant.dimensionsLabel],
    ['Fabric Spec', '600D Dye-Sub Polyester (NFPA-701)'],
    ['Frame Kit', frameChoice?.shortLabel ?? configuration.frame],
    ['Side Walls', sideChoice?.shortLabel ?? configuration.sideWalls],
    ['Half Walls', halfChoice?.shortLabel ?? configuration.halfWalls],
    ['Production', configuration.rushProduction ? '24-Hour Rush' : 'Standard (2 Business Days)'],
    ['Delivery Est.', quote.estimatedDeliveryWindow],
    ['Quantity', `${configuration.quantity} unit${configuration.quantity > 1 ? 's' : ''}`],
  ];

  const rowHeight = 5.4;
  const pricingContentHeight = quote.lineItems.length * rowHeight + 16;
  const specsContentHeight = specRows.length * rowHeight + 10;
  const topBoxHeight = Math.max(58, pricingContentHeight, specsContentHeight);

  // Left box: Hardware & Print Specs
  doc.setTextColor(24, 24, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Configuration Details', margin, y);

  doc.setDrawColor(228, 228, 231);
  doc.setFillColor(250, 250, 250);
  doc.roundedRect(margin, y + 3, leftW, topBoxHeight, 2, 2, 'FD');

  let specY = y + 9;
  doc.setFontSize(8);
  for (const [k, v] of specRows) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(82, 82, 91);
    doc.text(k, margin + 3.5, specY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(24, 24, 27);
    doc.text(v, margin + 28, specY, { maxWidth: leftW - 31 });
    specY += rowHeight;
  }

  // Right box: Dynamic Pricing Breakdown (ALL line items rendered, never truncated)
  doc.setTextColor(24, 24, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Dynamic Pricing Breakdown (USD)', rightX, y);

  doc.setDrawColor(228, 228, 231);
  doc.setFillColor(250, 250, 250);
  doc.roundedRect(rightX, y + 3, rightW, topBoxHeight, 2, 2, 'FD');

  let priceY = y + 9;
  doc.setFontSize(8);
  for (const item of quote.lineItems) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(
      item.category === 'discount' ? 21 : 39,
      item.category === 'discount' ? 128 : 39,
      item.category === 'discount' ? 61 : 42
    );
    doc.text(item.label, rightX + 3.5, priceY, { maxWidth: rightW - 28 });
    doc.setFont('helvetica', 'bold');
    const amountText =
      item.totalAmount < 0
        ? `-${formatCurrencyUsd(Math.abs(item.totalAmount))}`
        : formatCurrencyUsd(item.totalAmount);
    doc.text(amountText, rightX + rightW - 3.5, priceY, { align: 'right' });
    priceY += rowHeight;
  }

  // Total divider inside right box
  const totalBarY = y + topBoxHeight - 4.5;
  doc.setDrawColor(212, 212, 216);
  doc.line(rightX + 3.5, totalBarY - 5, rightX + rightW - 3.5, totalBarY - 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(24, 24, 27);
  doc.text(`Total (${quote.quantity}x @ ${formatCurrencyUsd(quote.unitPrice)})`, rightX + 3.5, totalBarY + 1);
  doc.text(formatCurrencyUsd(quote.totalPrice), rightX + rightW - 3.5, totalBarY + 1, {
    align: 'right',
  });

  // Section 2: 4-Angle 3D Preview Grid
  y += topBoxHeight + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(24, 24, 27);
  doc.text('3D Multi-Angle Visual Proof', margin, y);
  y += 4;

  const gridGap = 5;
  const imgW = (contentW - gridGap) / 2;
  const availableGridH = 282 - y;
  const imgH = Math.min(72, Math.floor((availableGridH - gridGap) / 2));
  const angles: { key: 'front' | 'back' | 'left' | 'right'; label: string }[] = [
    { key: 'front', label: 'Front View (+Z)' },
    { key: 'back', label: 'Back View (-Z)' },
    { key: 'left', label: 'Left View (-X)' },
    { key: 'right', label: 'Right View (+X)' },
  ];

  angles.forEach((angle, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const boxX = margin + col * (imgW + gridGap);
    const boxY = y + row * (imgH + gridGap);

    doc.setDrawColor(228, 228, 231);
    doc.setFillColor(244, 244, 245);
    doc.roundedRect(boxX, boxY, imgW, imgH, 2, 2, 'FD');

    const imgData = previews[angle.key];
    if (imgData.startsWith('data:image/')) {
      const squareSize = Math.min(imgW - 4, imgH - 11);
      const offsetX = boxX + (imgW - squareSize) / 2;
      try {
        doc.addImage(imgData, 'PNG', offsetX, boxY + 2, squareSize, squareSize);
      } catch {
        // Ignore malformed preview data gracefully
      }
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(82, 82, 91);
    doc.text(angle.label, boxX + imgW / 2, boxY + imgH - 3.5, { align: 'center' });
  });

  // Footer stamps applied across all pages dynamically at the end

  // ===================== PAGE 2 =====================
  doc.addPage();
  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, pageW, 18, 'F');
  doc.setTextColor(250, 250, 250);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`ARTWORK, PANTONE & PRINT LAYOUT  —  ${configuration.designId}`, margin, 11.5);

  let y2 = 26;

  // Panel Color & Pantone Table
  doc.setTextColor(24, 24, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Canopy Panel Color Schedule', margin, y2);
  y2 += 4;

  doc.setFillColor(244, 244, 245);
  doc.rect(margin, y2, contentW, 6.5, 'F');
  doc.setFontSize(8);
  doc.setTextColor(82, 82, 91);
  doc.text('Panel Zone', margin + 3, y2 + 4.5);
  doc.text('Swatch', margin + 52, y2 + 4.5);
  doc.text('Hex Value', margin + 72, y2 + 4.5);
  doc.text('Matched Pantone Coated', margin + 106, y2 + 4.5);
  y2 += 7;

  for (const panelId of ALL_PANEL_IDS) {
    const hex = configuration.panelColors[panelId];
    const pantone = pantoneMap[panelId];
    const rgb = hexToRgb(hex) ?? { r: 241, g: 178, b: 65 };

    doc.setDrawColor(235, 235, 238);
    doc.line(margin, y2 + 5.8, margin + contentW, y2 + 5.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(24, 24, 27);
    doc.text(PANEL_DISPLAY_LABELS[panelId], margin + 3, y2 + 4);

    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.setDrawColor(161, 161, 170);
    doc.rect(margin + 52, y2 + 1.2, 10, 3.8, 'FD');

    doc.setFont('courier', 'normal');
    doc.text(hex.toUpperCase(), margin + 72, y2 + 4);

    doc.setFont('helvetica', 'normal');
    doc.text(pantone.name, margin + 106, y2 + 4);

    y2 += 6.2;
  }

  // Layers Manifest
  y2 += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(24, 24, 27);
  doc.text(`Artwork & Typography Layers (${configuration.layers.length})`, margin, y2);
  y2 += 4.5;

  if (configuration.layers.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(113, 113, 122);
    doc.text('No custom text or logo layers added — solid dye-sublimated color canopy.', margin, y2 + 3);
    y2 += 9;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    for (const [idx, layer] of configuration.layers.slice(0, 8).entries()) {
      doc.setTextColor(24, 24, 27);
      const summary =
        layer.type === 'text'
          ? `${idx + 1}. [TEXT] "${layer.text}" — ${layer.fontFamily} ${layer.fontSize}px ${layer.bold ? 'Bold' : ''} ${layer.italic ? 'Italic' : ''} (${layer.color.toUpperCase()}) @ (${Math.round(layer.x * 100)}%, ${Math.round(layer.y * 100)}%) rot ${Math.round(layer.rotation)}°`
          : `${idx + 1}. [IMAGE] ${layer.name} (${Math.round(layer.fileSizeBytes / 1024)} KB) @ (${Math.round(layer.x * 100)}%, ${Math.round(layer.y * 100)}%) rot ${Math.round(layer.rotation)}°`;
      const wrapped = doc.splitTextToSize(summary, contentW - 4) as string[];
      doc.text(wrapped, margin + 2, y2 + 3.2);
      y2 += wrapped.length * 3.9 + 1.5;
    }
    if (configuration.layers.length > 8) {
      doc.setTextColor(113, 113, 122);
      doc.text(`+ ${configuration.layers.length - 8} additional layers included in JSON payload.`, margin + 2, y2 + 3);
      y2 += 5;
    }
  }

  if (configuration.designNotes.trim()) {
    y2 += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(24, 24, 27);
    doc.text('Customer Production Notes:', margin, y2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(63, 63, 70);
    const wrappedNotes = doc.splitTextToSize(configuration.designNotes.trim(), contentW) as string[];
    doc.text(wrappedNotes, margin, y2 + 4.2);
    y2 += wrappedNotes.length * 4 + 6;
  }

  // Flat 2D Print Layout Proof (auto-fit into remaining vertical space)
  y2 = Math.max(y2 + 4, 152);
  if (y2 > 220) {
    doc.addPage();
    y2 = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(24, 24, 27);
  doc.text('2D Unwrapped Canopy Print Template Proof', margin, y2);
  y2 += 4;

  const proofSize = Math.min(contentW, 282 - y2);
  const proofX = margin + (contentW - proofSize) / 2;
  doc.setDrawColor(212, 212, 216);
  doc.roundedRect(proofX - 1, y2 - 1, proofSize + 2, proofSize + 2, 2, 2, 'S');
  if (previews.uvLayout.startsWith('data:image/')) {
    try {
      doc.addImage(previews.uvLayout, 'PNG', proofX, y2, proofSize, proofSize);
    } catch {
      // Ignore malformed image
    }
  }

  // Stamp consistent page numbers across all generated pages (2 or 3 if notes overflowed)
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(113, 113, 122);
    doc.text(
      `Design ID: ${configuration.designId}  •  Shopify Attachment Ref: production-summary-${configuration.designId}.pdf  •  Page ${p} of ${totalPages}`,
      pageW / 2,
      290,
      { align: 'center' }
    );
  }

  return doc;
}

export function downloadProductionSummaryPdf(payload: ProductionPdfPayload): void {
  const doc = generateProductionSummaryPdf(payload);
  doc.save(`production-summary-${payload.configuration.designId}.pdf`);
}
