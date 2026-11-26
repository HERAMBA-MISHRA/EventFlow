import { createHmac, timingSafeEqual } from 'node:crypto';
import PDFDocument from 'pdfkit';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { publicAppUrl, fail } from './judging.js';

const branding = new URL('../../public/brand/eventflow-icon.png', import.meta.url);
const date = (value) => new Intl.DateTimeFormat('en', {
  dateStyle: 'long', timeZone: 'UTC',
}).format(new Date(value));

export const certificateType = (certificate) => certificate.rank ? 'Winner' : 'Participation';

export function claimCode(certificate) {
  const secret = process.env.CERTIFICATE_CLAIM_SECRET;
  if (!secret || secret.length < 32) fail(503, 'CLAIM_CONFIGURATION', 'Certificate email claiming requires a configured secret.');
  return createHmac('sha256', secret).update('certificate-claim:' + certificate.publicId).digest('hex');
}

export function checkClaimCode(certificate, code) {
  return timingSafeEqual(Buffer.from(claimCode(certificate), 'hex'), Buffer.from(code, 'hex'));
}

export function certificateClaimUrl(certificate) {
  const url = publicAppUrl('/certificates/claim');
  url.hash = certificate.publicId + '.' + claimCode(certificate);
  return url.href;
}

export async function certificatePdf(certificate) {
  const qr = await QRCode.toBuffer(certificate.verificationUrl, { errorCorrectionLevel: 'M', margin: 1, width: 180 });
  const document = new PDFDocument({
    size: 'A4', layout: 'landscape', margin: 0,
    info: { Title: 'EventFlow certificate', CreationDate: new Date(certificate.issuedAt) },
  });
  const font = process.env.CERTIFICATE_FONT_PATH;
  if (font) document.registerFont('Certificate', font);
  const chunks = [];
  const output = new Promise((resolve, reject) => {
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);
  });
  const { width, height } = document.page;
  const winner = Boolean(certificate.rank);
  const accent = winner ? '#9B691C' : '#E64B24';
  const heading = (content, y, maximum, boxHeight, color = '#091B39', bold = false) => {
    const options = { width: width - 144, align: 'center', height: boxHeight, ellipsis: true };
    document.font(font ? 'Certificate' : bold ? 'Helvetica-Bold' : 'Helvetica').fillColor(color);
    let size = maximum;
    while (size > 10 && document.fontSize(size).heightOfString(content, { ...options, height: Infinity }) > boxHeight) size -= 1;
    document.fontSize(size).text(content, 72, y, options);
  };
  document.rect(0, 0, width, height).fill(winner ? '#FFF9ED' : '#FCFAF8');
  document.roundedRect(22, 22, width - 44, height - 44, 12).lineWidth(2).stroke(accent);
  document.roundedRect(32, 32, width - 64, height - 64, 10).lineWidth(0.5).stroke(accent);
  document.image(fileURLToPath(branding), width / 2 - 19, 53, { fit: [38, 38] });
  heading(certificate.issuer, 105, 17, 30);
  heading(winner ? 'Certificate of Achievement' : 'Certificate of Participation', 139, 34, 45, accent, true);
  heading('Presented to', 198, 15, 23);
  heading(certificate.recipientName, 221, 38, 86, '#091B39', true);
  heading(certificate.wording, 313, 17, 65);
  heading(certificate.eventName, 382, 24, 55, '#091B39', true);
  heading((winner ? 'Rank ' + certificate.rank + '  •  ' : '') + date(certificate.eventDate), 442, 15, 29, accent, true);
  heading(certificate.signatory || certificate.issuer, 488, 13, 36);
  heading('Certificate ID  ' + certificate.publicId, 538, 9, 14);
  document.image(qr, width - 128, height - 132, { width: 75 });
  document.end();
  return output;
}
