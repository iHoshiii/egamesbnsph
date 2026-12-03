export type SurrenderStageValue =
  | "PENDING_VOTE"
  | "AWAITING_SUBMISSION"
  | "AWAITING_REVIEW"
  | "APPROVED"
  | "SKIPPED";

export type SurrenderVoteChoice = "NONE" | "BUYER" | "SELLER" | "BOTH";

export interface SurrenderPrivateDetails {
  fullName: string;
  idFrontUrl: string | null;
  idBackUrl: string | null;
  selfieWithIdUrl: string | null;
  locationLat: number;
  locationLng: number;
  locationLabel: string | null;
  locationAccuracyM: number | null;
  locationCapturedAt: string;
  locationTimezone: string | null;
  locationIpWarning: string | null;
  relative1FbUrl: string;
  relative1ConvoUrl: string | null;
  relative2FbUrl: string;
  relative2ConvoUrl: string | null;
  pledgeVideoUrl: string | null;
}

export interface SurrenderResubmitDraft {
  fullName: string;
  idFrontPath: string;
  idBackPath: string;
  selfieWithIdPath: string;
  locationLat: number;
  locationLng: number;
  locationLabel: string | null;
  locationAccuracyM: number | null;
  locationTimezone: string | null;
  relative1FbUrl: string;
  relative1ConvoPath: string;
  relative2FbUrl: string;
  relative2ConvoPath: string;
  pledgeVideoPath: string;
}

export interface RoomSurrenderItem {
  id: string;
  userId: string;
  userName: string;
  status: string;
  reviewNotes: string | null;
  submittedAt: string;
  // Populated ONLY for the assigned midman (or admin on a reported/disputed deal)
  details?: SurrenderPrivateDetails;
  // Populated ONLY for the submitter when status is REJECTED so resubmit keeps prior inputs
  resubmitDraft?: SurrenderResubmitDraft;
}

export interface RoomSurrenderState {
  stage: SurrenderStageValue;
  votes: Record<string, SurrenderVoteChoice>;
  requiredUserIds: string[];
  submissions: RoomSurrenderItem[];
}
