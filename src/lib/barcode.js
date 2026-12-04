// Barcode reading on the device with zxing-wasm (works on iPhone and Android, no server, no cost).
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

let prepared = false;
function prepare() {
  if (prepared) return;
  prepareZXingModule({
    overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
    fireImmediately: true
  });
  prepared = true;
}

const FORMATS = ['EAN13', 'EAN8', 'UPCA', 'UPCE', 'QRCode', 'DataMatrix', 'Code128'];

/** Returns the first product barcode found in an image Blob/ImageData, or null. */
export async function scanBarcode(input) {
  prepare();
  const results = await readBarcodes(input, { formats: FORMATS, tryHarder: true, maxNumberOfSymbols: 3 });
  const valid = results.filter((r) => r.isValid && r.text);
  // Prefer retail codes (EAN/UPC) over QR codes, which are usually just marketing links.
  const retail = valid.find((r) => /^(EAN|UPC)/.test(r.format));
  return (retail || valid[0])?.text ?? null;
}
