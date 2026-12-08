"use client";

import { useState, FormEvent, useRef } from "react";
import { uploadReceipt, deleteReceipt } from "@/features/receipts/actions";

interface Receipt {
  id: string;
  storageKey: string;
  contentType: string;
  byteSize: number;
  createdAt: Date;
}

interface ReceiptUploadProps {
  transactionId: string;
  initialReceipt: Receipt | null;
}

export function ReceiptUpload({ transactionId, initialReceipt }: ReceiptUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState(initialReceipt);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setUploading(true);

    const formData = new FormData(formRef.current!);
    const result = await uploadReceipt(transactionId, formData);

    if (result.success) {
      formRef.current?.reset();
      window.location.reload();
    } else {
      setError(result.error ?? "Upload failed");
    }
    setUploading(false);
  }

  async function handleDelete() {
    if (!confirm("Remove this receipt?")) return;
    setDeleteError(null);
    setDeleting(true);

    const result = await deleteReceipt(transactionId);

    if (result.success) {
      setReceipt(null);
    } else {
      setDeleteError(result.error ?? "Delete failed");
    }
    setDeleting(false);
  }

  if (receipt) {
    return (
      <div className="receipt-section">
        <h3 className="eyebrow">Receipt</h3>
        <div className="receipt-preview">
          {receipt.contentType.startsWith("image/") ? (
            <img
              src={`/api/receipts/${receipt.id}`}
              alt="Receipt"
              className="receipt-image"
              loading="lazy"
            />
          ) : (
            <a
              href={`/api/receipts/${receipt.id}`}
              className="receipt-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg className="pdf-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <line x1="10" y1="9" x2="8" y2="9" />
              </svg>
              <span>View PDF ({Math.round(receipt.byteSize / 1024)} KB)</span>
            </a>
          )}
          <button
            type="button"
            className="text-button"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Removing..." : "Remove receipt"}
          </button>
          {deleteError && <p className="field-error">{deleteError}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="receipt-section">
      <h3 className="eyebrow">Add receipt</h3>
      <form ref={formRef} onSubmit={handleUpload} className="receipt-form" encType="multipart/form-data">
        <label className="form-field">
          <input type="file" name="receipt" accept="image/jpeg,image/png,image/gif,image/webp,application/pdf" required disabled={uploading} />
          <p className="field-hint">JPEG, PNG, GIF, WebP, or PDF · Max 5 MB</p>
        </label>
        <button type="submit" className="primary-button" disabled={uploading}>
          {uploading ? "Uploading..." : "Upload receipt"}
        </button>
        {error && <p className="field-error">{error}</p>}
      </form>
    </div>
  );
}