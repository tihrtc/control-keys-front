"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiArrowLeft, FiCompass, FiHome, FiKey } from "react-icons/fi";

export default function NotFound() {
  const router = useRouter();

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-12 flex items-center justify-center">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 border border-sky-100">
          <FiCompass className="h-7 w-7" />
        </div>

        <p className="text-xs font-semibold uppercase tracking-widest text-sky-700">
          Erro 404
        </p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Página não encontrada
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          A rota que você tentou acessar não existe, foi movida ou o endereço
          digitado está incorreto.
        </p>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
          >
            <FiArrowLeft className="h-4 w-4" />
            Voltar
          </button>

          <Link
            href="/keys"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sky-800"
          >
            <FiKey className="h-4 w-4" />
            Ir para Chaves
          </Link>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-200"
          >
            <FiHome className="h-4 w-4" />
            Início
          </Link>
        </div>
      </div>
    </main>
  );
}