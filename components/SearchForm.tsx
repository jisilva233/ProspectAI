"use client";

import { useState, useRef } from "react";
import { BRAZILIAN_STATES } from "@/lib/constants";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { SearchParams } from "@/types";
import { Search, MapPin, Target, Briefcase } from "lucide-react";

const ICP_MAX = 500;
const SERVICE_MAX = 500;
const RATE_LIMIT_MS = 3000;

interface SearchFormProps {
  onSearch: (params: SearchParams) => void;
  isLoading: boolean;
}

export function SearchForm({ onSearch, isLoading }: SearchFormProps) {
  const [icp, setIcp] = useState("");
  const [service, setService] = useState("");
  const [state, setState] = useState("SP");
  const [city, setCity] = useState("");
  const [errors, setErrors] = useState<{ icp?: string; service?: string }>({});
  const lastSubmitRef = useRef<number>(0);

  const validate = () => {
    const next: { icp?: string; service?: string } = {};
    if (!icp.trim()) next.icp = "Descreva o perfil do cliente ideal.";
    if (!service.trim()) next.service = "Descreva o serviço que você oferece.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const now = Date.now();
    if (now - lastSubmitRef.current < RATE_LIMIT_MS) return;
    lastSubmitRef.current = now;

    onSearch({ icp: icp.trim(), service: service.trim(), state, city: city.trim() });
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          Encontre seus próximos clientes
        </h2>
        <p className="text-slate-500">
          A IA do ProspectAI encontra e qualifica leads baseados no seu serviço.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Target className="w-4 h-4 text-blue-500" />
            Descreva seu ICP (Perfil de Cliente Ideal)
          </label>
          <Textarea
            value={icp}
            onChange={(e) => {
              setIcp(e.target.value);
              if (errors.icp) setErrors((prev) => ({ ...prev, icp: undefined }));
            }}
            placeholder="Ex: Clínicas odontológicas com 3+ anos, faturamento médio, presença digital fraca"
            className={`resize-none ${errors.icp ? "border-rose-400 focus-visible:ring-rose-400" : ""}`}
            maxLength={ICP_MAX}
          />
          <div className="flex justify-between items-center">
            {errors.icp ? (
              <p className="text-xs text-rose-500">{errors.icp}</p>
            ) : (
              <span />
            )}
            <span className="text-xs text-slate-400 ml-auto">
              {icp.length}/{ICP_MAX}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-500" />
            Qual serviço você oferece?
          </label>
          <Textarea
            value={service}
            onChange={(e) => {
              setService(e.target.value);
              if (errors.service) setErrors((prev) => ({ ...prev, service: undefined }));
            }}
            placeholder="Ex: Sistemas de IA para automação de atendimento e agendamento via WhatsApp"
            className={`resize-none ${errors.service ? "border-rose-400 focus-visible:ring-rose-400" : ""}`}
            maxLength={SERVICE_MAX}
          />
          <div className="flex justify-between items-center">
            {errors.service ? (
              <p className="text-xs text-rose-500">{errors.service}</p>
            ) : (
              <span />
            )}
            <span className="text-xs text-slate-400 ml-auto">
              {service.length}/{SERVICE_MAX}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-500" />
              Estado
            </label>
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <option value="Todo o Brasil">Todo o Brasil</option>
              {BRAZILIAN_STATES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label} ({s.value})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">
              Cidade (Opcional)
            </label>
            <Input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex: São Paulo"
              maxLength={100}
            />
          </div>
        </div>

        <div className="pt-4">
          <Button
            type="submit"
            className="w-full h-12 text-lg"
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Buscando Leads...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Buscar Leads
              </span>
            )}
          </Button>
          <p className="text-center text-xs text-slate-400 mt-3">
            Busca alimentada pelo Google Maps via Gemini AI (Gratuito)
          </p>
        </div>
      </form>
    </div>
  );
}
