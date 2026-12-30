Worksheet PDF browser bundle

Contains jsPDF 4.2.1 and html2canvas 1.4.1, bundled with esbuild 0.28.2 for local, client-side PDF generation. The entry point is scripts/pdf-vendor-entry.mjs; rebuild with these package versions and esbuild --bundle --format=iife --platform=browser --minify --legal-comments=eof. Third-party license notices are in worksheet-pdf-LICENSES.txt. The bundle runs in the browser; worksheet contents are not uploaded to a PDF service.
