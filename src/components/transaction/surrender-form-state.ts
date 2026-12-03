"use client";

import type { SurrenderResubmitDraft } from "@/types/surrender";
import { uploadSurrenderFile, type CapturedGps } from "./surrender-upload-helpers";

export type SurrenderMediaSlot = File | string | null;

export interface SurrenderFormState {
  fullName: string;
  idFront: SurrenderMediaSlot;
  idBack: SurrenderMediaSlot;
  selfieWithId: SurrenderMediaSlot;
  gps: CapturedGps | null;
  relative1FbUrl: string;
  relative1Convo: SurrenderMediaSlot;
  relative2FbUrl: string;
  relative2Convo: SurrenderMediaSlot;
  pledgeVideo: SurrenderMediaSlot;
}

export function buildInitialSurrenderForm(draft?: SurrenderResubmitDraft): SurrenderFormState {
  if (!draft) {
    return {
      fullName: "",
      idFront: null,
      idBack: null,
      selfieWithId: null,
      gps: null,
      relative1FbUrl: "",
      relative1Convo: null,
      relative2FbUrl: "",
      relative2Convo: null,
      pledgeVideo: null,
    };
  }
  return {
    fullName: draft.fullName,
    idFront: draft.idFrontPath || null,
    idBack: draft.idBackPath || null,
    selfieWithId: draft.selfieWithIdPath || null,
    gps: {
      lat: draft.locationLat,
      lng: draft.locationLng,
      accuracyM: draft.locationAccuracyM,
      timezone: draft.locationTimezone,
      label: draft.locationLabel,
    },
    relative1FbUrl: draft.relative1FbUrl,
    relative1Convo: draft.relative1ConvoPath || null,
    relative2FbUrl: draft.relative2FbUrl,
    relative2Convo: draft.relative2ConvoPath || null,
    pledgeVideo: draft.pledgeVideoPath || null,
  };
}

export async function resolveMediaSlotPath(
  userId: string,
  slot: SurrenderMediaSlot,
  kind: "image" | "video",
  tag: string,
): Promise<string> {
  if (typeof slot === "string") return slot;
  if (!slot) throw new Error(`${tag}: Missing required file.`);
  return uploadSurrenderFile(userId, slot, kind, tag);
}
