import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export interface PdfExportOptions {
  filename: string;
  orientation?: 'portrait' | 'landscape';
  marginMm?: number;
}

/**
 * Renders any transparent image source onto an offscreen canvas tinted to a
 * solid color (#FFFFFF or #000000) while preserving exact alpha transparency.
 * Eliminates CSS filters that browsers drop during PDF/canvas capture.
 */
export function tintLogoTransparent(src: string, tintHex: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = tintHex;
        ctx.fillRect(0, 0, w, h);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

interface ImageOverlayRecord {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  objectFit: string;
  borderRadius: number;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Renders a DOM node to a crisp multi-page PDF file using native browser
 * shaping (so Arabic RTL letters connect properly and match the UI exactly),
 * then composites every visible image directly on the 2D canvas so logos,
 * QR barcodes, and evidence photos NEVER disappear on iOS Safari or desktop.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  options: PdfExportOptions,
): Promise<boolean> {
  const { filename, orientation = 'portrait', marginMm = 10 } = options;

  try {
    // Wait briefly for web fonts (Cairo/Tajawal) to finish loading
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
    }

    // Wait for all visible embedded images (excluding .no-print) to finish decoding
    const visibleImgs = Array.from(element.querySelectorAll('img')).filter(
      (img) => !img.closest('.no-print'),
    );
    await Promise.all(
      visibleImgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
          setTimeout(resolve, 2500);
        });
      }),
    );

    // Measure exact image positions before capture so we can composite them directly onto the canvas
    const rootRect = element.getBoundingClientRect();
    const overlays: ImageOverlayRecord[] = visibleImgs
      .map((img) => {
        const rect = img.getBoundingClientRect();
        const style = window.getComputedStyle(img);
        const padL = parseFloat(style.paddingLeft) || 0;
        const padR = parseFloat(style.paddingRight) || 0;
        const padT = parseFloat(style.paddingTop) || 0;
        const padB = parseFloat(style.paddingBottom) || 0;
        const x = rect.left - rootRect.left + padL;
        const y = rect.top - rootRect.top + padT;
        const w = Math.max(0, rect.width - padL - padR);
        const h = Math.max(0, rect.height - padT - padB);
        const src = img.currentSrc || img.getAttribute('src') || '';
        const borderRadius = parseFloat(style.borderRadius) || 0;
        return { src, x, y, w, h, objectFit: style.objectFit || 'contain', borderRadius };
      })
      .filter((item) => item.src && item.w > 1 && item.h > 1);

    // Capture with native browser rendering; retry without font embedding if CORS blocks a font sheet
    let dataUrl: string;
    const captureOpts = {
      pixelRatio: 2,
      backgroundColor: '#FFFFFF',
      cacheBust: false,
      filter: (node: Node) => {
        if (node instanceof HTMLElement && node.classList.contains('no-print')) {
          return false;
        }
        return true;
      },
    };

    try {
      dataUrl = await toPng(element, captureOpts);
    } catch {
      dataUrl = await toPng(element, { ...captureOpts, skipFonts: true });
    }

    const baseImg = await loadHtmlImage(dataUrl);
    if (!baseImg) throw new Error('image decode failed');

    // Composite onto a master 2D canvas and stamp every visible image directly
    // so iOS Safari / WebKit foreignObject bugs can NEVER drop the MOE logo or QR codes.
    const masterCanvas = document.createElement('canvas');
    masterCanvas.width = baseImg.width;
    masterCanvas.height = baseImg.height;
    const mCtx = masterCanvas.getContext('2d');
    if (!mCtx) throw new Error('canvas context unavailable');

    mCtx.fillStyle = '#FFFFFF';
    mCtx.fillRect(0, 0, masterCanvas.width, masterCanvas.height);
    mCtx.drawImage(baseImg, 0, 0);

    if (rootRect.width > 0 && rootRect.height > 0 && overlays.length > 0) {
      const scaleX = masterCanvas.width / rootRect.width;
      const scaleY = masterCanvas.height / rootRect.height;
      const loadedOverlays = await Promise.all(
        overlays.map(async (item) => ({ item, img: await loadHtmlImage(item.src) })),
      );

      for (const { item, img: ovImg } of loadedOverlays) {
        if (!ovImg || !ovImg.naturalWidth || !ovImg.naturalHeight) continue;
        const boxX = item.x * scaleX;
        const boxY = item.y * scaleY;
        const boxW = item.w * scaleX;
        const boxH = item.h * scaleY;

        const natRatio = ovImg.naturalWidth / ovImg.naturalHeight;
        const boxRatio = boxW / boxH;

        let drawW = boxW;
        let drawH = boxH;
        let drawX = boxX;
        let drawY = boxY;

        if (item.objectFit === 'contain' || item.objectFit === 'scale-down') {
          if (natRatio > boxRatio) {
            drawH = boxW / natRatio;
            drawY = boxY + (boxH - drawH) / 2;
          } else {
            drawW = boxH * natRatio;
            drawX = boxX + (boxW - drawW) / 2;
          }
        }

        mCtx.save();
        if (item.borderRadius > 0) {
          drawRoundedRectPath(mCtx, boxX, boxY, boxW, boxH, item.borderRadius * scaleX);
          mCtx.clip();
        } else if (item.objectFit === 'cover') {
          mCtx.beginPath();
          mCtx.rect(boxX, boxY, boxW, boxH);
          mCtx.clip();
        }

        if (item.objectFit === 'cover') {
          if (natRatio > boxRatio) {
            drawW = boxH * natRatio;
            drawX = boxX + (boxW - drawW) / 2;
          } else {
            drawH = boxW / natRatio;
            drawY = boxY + (boxH - drawH) / 2;
          }
        }

        mCtx.drawImage(ovImg, drawX, drawY, drawW, drawH);
        mCtx.restore();
      }
    }

    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const usableW = pageW - marginMm * 2;
    const usableH = pageH - marginMm * 2;

    const imgRatio = masterCanvas.height / masterCanvas.width;
    const renderW = usableW;
    const renderH = renderW * imgRatio;

    if (renderH <= usableH) {
      const finalUrl = masterCanvas.toDataURL('image/png');
      const offsetY =
        orientation === 'landscape' ? Math.max(marginMm, (pageH - renderH) / 2) : marginMm;
      pdf.addImage(finalUrl, 'PNG', marginMm, offsetY, renderW, renderH, undefined, 'FAST');
    } else {
      // Slice tall reports cleanly across multiple A4 pages
      const pageCanvasPxH = Math.floor((masterCanvas.width * usableH) / usableW);
      let yPx = 0;
      let pageIndex = 0;

      while (yPx < masterCanvas.height) {
        const sliceH = Math.min(pageCanvasPxH, masterCanvas.height - yPx);
        const canvas = document.createElement('canvas');
        canvas.width = masterCanvas.width;
        canvas.height = sliceH;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(
          masterCanvas,
          0,
          yPx,
          masterCanvas.width,
          sliceH,
          0,
          0,
          masterCanvas.width,
          sliceH,
        );

        const sliceUrl = canvas.toDataURL('image/png');
        const sliceMmH = (sliceH * usableW) / masterCanvas.width;

        if (pageIndex > 0) pdf.addPage();
        pdf.addImage(sliceUrl, 'PNG', marginMm, marginMm, usableW, sliceMmH, undefined, 'FAST');

        yPx += sliceH;
        pageIndex++;
      }
    }

    const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    pdf.save(safeName);
    return true;
  } catch (err) {
    console.error('PDF export failed:', err);
    return false;
  }
}
