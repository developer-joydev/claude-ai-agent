import { PDFParse } from "pdf-parse";

const validateFileSignature = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error("Uploaded file is empty or invalid.");
  }

  if (mimeType === "application/pdf") {
    const pdfSignature = buffer.subarray(0, 5).toString();

    if (pdfSignature !== "%PDF-") {
      throw new Error("Invalid PDF file signature.");
    }

    return;
  }

  if (mimeType === "text/plain") {
    // Reject binary content and null bytes.
    if (buffer.includes(0)) {
      throw new Error("Invalid text file.");
    }

    return;
  }

  throw new Error("Unsupported document type.");
};

export const extractDocumentText = async (file) => {
  validateFileSignature(file.buffer, file.mimetype);

  if (file.mimetype === "text/plain") {
    const text = new TextDecoder("utf-8", {
      fatal: true,
    }).decode(file.buffer);

    if (!text.trim()) {
      throw new Error("The uploaded text file contains no readable text.");
    }

    return {
      text,
      pageCount: null,
    };
  }

  const parser = new PDFParse({
    data: file.buffer,
  });

  try {
    const result = await parser.getText();

    if (!result.text || !result.text.trim()) {
      throw new Error(
        "No readable text found in the PDF. Scanned PDFs require OCR, which is not supported yet.",
      );
    }

    return {
      text: result.text,
      pageCount: result.total,
    };
  } finally {
    await parser.destroy();
  }
};
