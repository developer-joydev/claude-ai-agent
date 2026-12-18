export function validateUploadedFile(file) {
  if (!file?.buffer || !file.originalname) {
    throw new Error("Invalid uploaded file.");
  }

  const extension = file.originalname.split(".").pop().toLowerCase();

  if (extension === "pdf") {
    const signature = file.buffer.subarray(0, 5).toString("ascii");

    if (signature !== "%PDF-") {
      throw new Error("Invalid PDF file.");
    }

    return true;
  }

  if (extension === "txt") {
    if (file.buffer.includes(0)) {
      throw new Error("Invalid text file.");
    }

    return true;
  }

  throw new Error("Unsupported file extension.");
}
