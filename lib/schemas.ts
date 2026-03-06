import { z } from "zod";

export const LeadSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string().default(""),
  city: z.string().default(""),
  state: z.string().default(""),
  rating: z.number().default(0),
  userRatingCount: z.number().default(0),
  types: z.array(z.string()).default([]),
  primaryType: z.string().default(""),
  nationalPhoneNumber: z.string().nullable().optional(),
  websiteUri: z.string().nullable().optional(),
  regularOpeningHours: z.any().optional(),
  photos: z.array(z.any()).optional(),
  reviews: z.array(z.any()).optional(),
  businessStatus: z.string().optional(),
  googleMapsUri: z.string().nullable().optional(),
  digitalPainScore: z.number().min(0).max(100).default(0),
  aiSummary: z.string().default(""),
});

export const LeadsArraySchema = z.array(LeadSchema);

export type ValidatedLead = z.infer<typeof LeadSchema>;
