export type CreateMeetingInput = {
  title: string;
  startTime: Date;
  durationMinutes: number;
  loungeId: string;
};

export type MeetingResult = {
  joinUrl: string;
  provider: string;
  externalId: string;
};

export interface VideoProvider {
  createMeeting(input: CreateMeetingInput): Promise<MeetingResult>;
  cancelMeeting(externalId: string): Promise<void>;
}
