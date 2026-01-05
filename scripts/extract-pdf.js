/* eslint-disable */
// Simple PDF text extractor using pdf-parse
// Usage: node scripts/extract-pdf.js <path-to-pdf>

const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');

async function main() {
  const fileArg = process.argv[2];
  if (!fileArg) {
    console.error('Usage: node scripts/extract-pdf.js <path-to-pdf>');
    process.exit(1);
  }
  const pdfPath = path.resolve(process.cwd(), fileArg);
  if (!fs.existsSync(pdfPath)) {
    console.error(`File not found: ${pdfPath}`);
    process.exit(1);
  }
  try {
    const dataBuffer = fs.readFileSync(pdfPath);
    const data = await pdf(dataBuffer);
    // Print extracted text to stdout
    console.log(data.text);
  } catch (err) {
    console.error('Failed to extract PDF text:', err.message);
    process.exit(2);
  }
}

main();
