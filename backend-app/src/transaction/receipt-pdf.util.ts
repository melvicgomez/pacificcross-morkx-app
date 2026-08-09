import PDFDocument = require('pdfkit');

export interface ReceiptData {
  merchantOrderId: string;
  occNo: string;
  startTrip: string;
  destinations: string;
  endTrip: string;
  coverageStart: Date;
  coverageEnd: Date;
  amount: number;
  currency: string;
  paymentLink: string;
}

export function buildReceiptPdf(data: ReceiptData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).text('Transaction Receipt', { align: 'center' });
    doc.moveDown(1.5);

    doc.fontSize(12);
    doc.text(`Order Reference: ${data.merchantOrderId}`);
    doc.text(`OCC No: ${data.occNo}`);
    doc.moveDown();
    doc.text(`Trip: ${data.startTrip} -> ${data.destinations} -> ${data.endTrip}`);
    doc.text(
      `Coverage: ${data.coverageStart.toDateString()} - ${data.coverageEnd.toDateString()}`,
    );
    doc.moveDown();
    doc.text(`Amount: ${data.currency} ${data.amount}`);
    doc.text(`Payment Link: ${data.paymentLink}`);

    doc.end();
  });
}
