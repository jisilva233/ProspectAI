import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Gemini API key not configured." },
      { status: 500 }
    );
  }

  let body: {
    lead: {
      name: string;
      address: string;
      rating: number;
      userRatingCount: number;
      websiteUri?: string;
      nationalPhoneNumber?: string;
      types?: string[];
      reviews?: { rating: number; text?: { text?: string } }[];
    };
    service: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { lead, service } = body;
  if (!lead || !service) {
    return NextResponse.json(
      { error: "Missing required fields: lead, service." },
      { status: 400 }
    );
  }

  const reportPrompt = `
    Você é um consultor de vendas B2B especialista em IA.
    O usuário está tentando vender o seguinte serviço: "${service}".

    Aqui estão os dados do lead (empresa):
    Nome: ${lead.name}
    Endereço: ${lead.address}
    Avaliação: ${lead.rating} (${lead.userRatingCount} avaliações)
    Website: ${lead.websiteUri ? "Sim" : "Não"}
    Telefone: ${lead.nationalPhoneNumber ? "Sim" : "Não"}
    Tipos: ${lead.types?.join(", ") ?? "Não informado"}

    Avaliações recentes:
    ${
      lead.reviews
        ?.map((r) => `- ${r.rating} estrelas: "${r.text?.text}"`)
        .join("\n") ?? "Nenhuma avaliação detalhada disponível."
    }

    Gere um relatório de oportunidade de vendas completo em formato Markdown (pt-BR).
    O relatório DEVE conter as seguintes seções (use headers h2 ##):

    ## Diagnóstico Digital
    (Analise o que está faltando ou fraco na presença online deles com base nos dados acima)

    ## Análise de Avaliações
    (Resumo do sentimento das avaliações e reclamações comuns, se houver)

    ## Por que esta empresa precisa de IA
    (Conecte as dores específicas deles com o serviço de IA oferecido pelo usuário)

    ## Abordagem de Vendas Sugerida
    (Como o usuário deve abordar este lead, o que dizer na primeira mensagem/ligação)

    ## Impacto Estimado
    (O que a IA poderia melhorar para eles em termos de negócios/faturamento/tempo)
  `;

  try {
    const ai = new GoogleGenAI({ apiKey });

    const reportResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: reportPrompt,
    });

    return NextResponse.json({
      report: reportResponse.text || "Relatório não gerado.",
    });
  } catch (err: any) {
    console.error("Gemini report error:", err);
    return NextResponse.json(
      { error: err.message || "Unexpected error calling Gemini API." },
      { status: 500 }
    );
  }
}
