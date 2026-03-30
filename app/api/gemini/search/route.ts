import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { LeadsArraySchema, SearchRequestSchema } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { allowed, remaining, retryAfterMs } = checkRateLimit(user.id, "search", 20);
  if (!allowed) {
    return NextResponse.json(
      { error: "Limite de buscas atingido. Tente novamente em breve." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil(retryAfterMs / 1000)),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Gemini API key not configured." },
      { status: 500 }
    );
  }

  const parsed = SearchRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos.", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { icp, service, state, city } = parsed.data;

  const locationStr = city ? `${city}, ${state}, Brasil` : `${state}, Brasil`;

  const prompt = `
    Você é um especialista em prospecção B2B.
    O usuário está procurando por leads com o seguinte Perfil de Cliente Ideal (ICP): "${icp}".
    A localização alvo é: "${locationStr}".
    O usuário oferece o seguinte serviço: "${service}".

    Use o Google Maps para encontrar cerca de 10 a 15 negócios reais que correspondam a este ICP nesta localização.

    Para cada negócio encontrado, forneça os seguintes dados em formato JSON estrito (uma array de objetos):
    [
      {
        "id": "um identificador único gerado por você",
        "name": "Nome do negócio",
        "address": "Endereço completo",
        "city": "Cidade",
        "state": "Estado",
        "rating": 4.5,
        "userRatingCount": 120,
        "primaryType": "Categoria principal",
        "nationalPhoneNumber": "Telefone se disponível, ou null",
        "websiteUri": "Website se disponível, ou null",
        "googleMapsUri": "Link do Google Maps se disponível, ou null",
        "digitalPainScore": um número de 0 a 100 (onde 100 é a maior oportunidade para vender o serviço. Dê pontos por falta de site, poucas fotos, nota baixa, poucas avaliações, sem telefone, etc),
        "aiSummary": "Resumo de oportunidade de no máximo 3 linhas em português (pt-BR), explicando por que este negócio é um bom lead para o serviço oferecido."
      }
    ]

    Retorne APENAS o JSON válido, sem blocos de código markdown (\`\`\`json) e sem texto adicional.
  `;

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleMaps: {} }],
        temperature: 0.2,
      },
    });

    let text = response.text || "[]";
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    let rawResults: unknown[];
    try {
      rawResults = JSON.parse(text);
    } catch {
      const match = text.match(/\[[\s\S]*\]/);
      if (match) {
        rawResults = JSON.parse(match[0]);
      } else {
        return NextResponse.json(
          { error: "Invalid JSON response from Gemini." },
          { status: 502 }
        );
      }
    }

    // Enrich with grounding chunks before validation
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && Array.isArray(rawResults)) {
      chunks.forEach((chunk: any) => {
        if (chunk.maps?.uri && chunk.maps?.title) {
          const matched = (rawResults as any[]).find(
            (r: any) =>
              r.name?.toLowerCase().includes(chunk.maps.title.toLowerCase()) ||
              chunk.maps.title.toLowerCase().includes(r.name?.toLowerCase())
          );
          if (matched && !matched.googleMapsUri) {
            matched.googleMapsUri = chunk.maps.uri;
          }
        }
      });
    }

    // Validate and sanitize each lead with Zod (strips unknown fields, applies defaults)
    const parsed = LeadsArraySchema.safeParse(rawResults);
    const results = parsed.success
      ? parsed.data
      : (rawResults as any[]).filter((r) => r?.name && r?.id);

    results.sort((a: any, b: any) => (b.digitalPainScore || 0) - (a.digitalPainScore || 0));

    return NextResponse.json({ results });
  } catch (err: any) {
    console.error("Gemini search error:", err);
    return NextResponse.json(
      { error: err.message || "Unexpected error calling Gemini API." },
      { status: 500 }
    );
  }
}
