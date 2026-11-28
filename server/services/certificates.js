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

const localHost = /^(localhost|.*\.localhost|127\.|0\.|\[::)/i;
export function verificationUrl(publicId) {
  const url = publicAppUrl('/verify/' + publicId);
  if (process.env.NODE_ENV === 'production' && (localHost.test(url.hostname) || !url.hostname.includes('.'))) {
    fail(503, 'PUBLIC_URL_REQUIRED', 'Configure the stable public HTTPS domain before issuing certificates.');
  }
  return url.href;
}

export function validCertificateLogo(value) {
  if (!value) return true;
  try {
    const bytes = Buffer.from(value, 'base64');
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) return false;
    const image = new PDFDocument({ autoFirstPage: false }).openImage(bytes);
    return image.width > 0 && image.width <= 600 && image.height > 0 && image.height <= 600;
  } catch { return false; }
}

export async function certificatePdf(certificate, { preview = false } = {}) {
  const storedUrl = preview ? null : new URL(certificate.verificationUrl);
  const url = storedUrl && (process.env.NODE_ENV === 'production' && (storedUrl.protocol !== 'https:' || localHost.test(storedUrl.hostname) || /\.code\.run$/i.test(storedUrl.hostname))
    ? verificationUrl(certificate.publicId) : storedUrl.href);
  const qr = url && await QRCode.toBuffer(url, { errorCorrectionLevel: 'M', margin: 4, width: 300 });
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
  if (certificate.logo) document.image(Buffer.from(certificate.logo, 'base64'), width / 2 - 26, 53, { fit: [52, 38], align: 'center' });
  else document.image(fileURLToPath(branding), width / 2 - 19, 53, { fit: [38, 38] });
  heading(certificate.issuer, 105, 17, 30);
  heading(winner ? 'Certificate of Achievement' : 'Certificate of Participation', 139, 34, 45, accent, true);
  heading('Presented to', 198, 15, 23);
  heading(certificate.recipientName, 221, 38, 86, '#091B39', true);
  heading(certificate.wording, 313, 17, 65);
  heading(certificate.eventName, 382, 24, 55, '#091B39', true);
  heading((winner ? 'Rank ' + certificate.rank + '  •  ' : '') + date(certificate.eventDate), 442, 15, 29, accent, true);
  heading(certificate.signatory || certificate.issuer, 488, 13, 36);
  heading('Issued ' + date(certificate.issuedAt), 525, 10, 14);
  if (preview) heading('PREVIEW ? NOT ISSUED', 542, 13, 16, '#A30026', true);
  else {
    heading('Certificate ID  ' + certificate.publicId, 542, 9, 14);
    document.image(qr, width - 132, height - 155, { width: 88 });
    document.font('Helvetica').fontSize(8).fillColor('#091B39')
      .text('Scan with EventFlow Verify', width - 155, height - 62, { width: 132, align: 'center' });
  }
  if (certificate.status === 'revoked') heading('REVOKED', 47, 19, 30, '#A30026', true);
  document.end();
  return output;
}
