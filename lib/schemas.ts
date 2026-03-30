import { z } from "zod";

// Validação do body de /api/gemini/search
export const SearchRequestSchema = z.object({
  icp: z.string().min(2).max(100).trim(),
  service: z.string().min(2).max(100).trim(),
  state: z.string().length(2).regex(/^[A-Za-z]{2}$/).transform((v) => v.toUpperCase()),
  city: z.string().max(100).trim().optional(),
});

export type SearchRequest = z.infer<typeof SearchRequestSchema>;

// Validação do body de /api/gemini/report
const ReviewSchema = z.object({
  rating: z.number().min(0).max(5),
  text: z.object({ text: z.string().optional() }).optional(),
});

export const ReportRequestSchema = z.object({
  lead: z.object({
    name: z.string().min(1).max(200).trim(),
    address: z.string().max(300).trim(),
    rating: z.number().min(0).max(5),
    userRatingCount: z.number().min(0),
    websiteUri: z.string().url().optional().nullable(),
    nationalPhoneNumber: z.string().max(30).optional().nullable(),
    types: z.array(z.string()).optional(),
    reviews: z.array(ReviewSchema).optional(),
  }),
  service: z.string().min(2).max(100).trim(),
});

export type ReportRequest = z.infer<typeof ReportRequestSchema>;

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
