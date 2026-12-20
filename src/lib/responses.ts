import type { Counts } from "./people";
import { jsonStore } from "./storage";

export type RsvpResponse = Counts & {
  attending: boolean;
  updatedAt: string;
};

export const responses = jsonStore<RsvpResponse>("rsvp-responses");
