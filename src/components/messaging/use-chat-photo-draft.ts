"use client";

import { useEffect, useMemo, useState } from "react";
import { encodeChatImageMessage, uploadChatPhoto } from "@/lib/utils/chat-image";

export function useChatPhotoDraft(currentUserId: string) {
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const photoPreviewUrl = useMemo(
    () => (pendingPhoto ? URL.createObjectURL(pendingPhoto) : null),
    [pendingPhoto],
  );

  useEffect(() => {
    if (!photoPreviewUrl) return;
    return () => URL.revokeObjectURL(photoPreviewUrl);
  }, [photoPreviewUrl]);

  async function buildPayload(caption: string): Promise<string> {
    if (!pendingPhoto) return caption;
    setUploadingPhoto(true);
    try {
      const publicUrl = await uploadChatPhoto(currentUserId, pendingPhoto);
      setPendingPhoto(null);
      return encodeChatImageMessage(publicUrl, caption);
    } finally {
      setUploadingPhoto(false);
    }
  }

  return {
    pendingPhoto,
    photoPreviewUrl,
    uploadingPhoto,
    setPendingPhoto,
    buildPayload,
  };
}
