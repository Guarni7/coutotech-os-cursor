import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export type TipoEmpresa =
  | 'assistencia_tecnica'
  | 'comercio_varejo'
  | 'servicos'
  | 'educacao'
  | 'contabilidade'
  | 'outro';

// Backward compat: map legacy "distribuicao" to "comercio_varejo"
export function normalizeTipoEmpresa(raw: string | null | undefined): TipoEmpresa {
  if (raw === 'distribuicao') return 'comercio_varejo';
  const valid: TipoEmpresa[] = ['assistencia_tecnica', 'comercio_varejo', 'servicos', 'educacao', 'contabilidade', 'outro'];
  return valid.includes(raw as TipoEmpresa) ? (raw as TipoEmpresa) : 'assistencia_tecnica';
}

export interface TipoEmpresaInfo {
  slug: TipoEmpresa;
  nome: string;
  descricao: string;
  exemplos: string[];
}

export const TIPOS_EMPRESA: TipoEmpresaInfo[] = [
  { slug: 'assistencia_tecnica', nome: 'Assistência Técnica', descricao: 'Ordens de serviço, técnicos, equipamentos', exemplos: ['Assistências', 'Manutenção', 'Reparos'] },
  { slug: 'comercio_varejo', nome: 'Comércio / Varejo', descricao: 'Pedidos, vendas, entregas, estoque', exemplos: ['Lojas', 'Distribuidores', 'Supermercados'] },
  { slug: 'servicos', nome: 'Serviços', descricao: 'Prestação de serviços, contratos, atendimentos', exemplos: ['Advocacia', 'TI', 'Consultoria'] },
  { slug: 'educacao', nome: 'Educação', descricao: 'Turmas, alunos, matrículas, cursos', exemplos: ['Escolas', 'Cursos', 'Treinamentos'] },
  { slug: 'contabilidade', nome: 'Contabilidade', descricao: 'Escritório contábil, clientes, documentos', exemplos: ['Contadores', 'Escritórios', 'Assessoria'] },
  { slug: 'outro', nome: 'Outro', descricao: 'Segmento personalizado', exemplos: ['Qualquer segmento'] },
];

export interface Empresa {
  id: string;
  nome: string;
  nome_fantasia: string;
  cnpj: string;
  inscricao_estadual: string;
  telefone: string;
  celular: string;
  email: string;
  endereco: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  logo_url: string;
  site: string;
  redes_sociais: string;
  observacoes: string;
  rodape_documento: string;
  status: string;
  plano_id: string | null;
  chave_pix: string;
  qrcode_pix_url: string;
  tipo_empresa: TipoEmpresa;
  // Notification settings
  notif_ativo: boolean;
  notif_canal: string;
  notif_status_gatilhos: string[];
}

export function useEmpresa() {
  const { empresaId, isSuperAdmin, loading } = useAuth();

  return useQuery({
    queryKey: ["empresa", empresaId, isSuperAdmin],
    enabled: !loading,
    queryFn: async () => {
      // If user has an empresa_id, fetch that specific empresa
      if (empresaId) {
        const { data, error } = await supabase
          .from("empresa")
          .select("*")
          .eq("id", empresaId)
          .maybeSingle();
        if (error) throw error;
        return data as Empresa | null;
      }

      // Super admin without empresa_id: fetch the first empresa they manage
      if (isSuperAdmin) {
        const { data, error } = await supabase
          .from("empresa")
          .select("*")
          .order("created_at", { ascending: true })
          .limit(1)
          .maybeSingle();
        if (error) throw error;
        return data as Empresa | null;
      }

      return null;
    },
  });
}

export function useUpdateEmpresa() {
  const qc = useQueryClient();
  const { empresaId, isSuperAdmin } = useAuth();

  return useMutation({
    mutationFn: async (values: Partial<Empresa> & { id: string; _silent?: boolean }) => {
      const { id, _silent, ...rest } = values;
      const { error } = await supabase.from("empresa").update(rest as any).eq("id", id);
      if (error) throw error;
      return { _silent };
    },
    onMutate: async (values) => {
      const queryKey = ["empresa", empresaId, isSuperAdmin];
      await qc.cancelQueries({ queryKey });

      const previousEmpresa = qc.getQueryData<Empresa | null>(queryKey);

      if (previousEmpresa) {
        const { _silent, ...rest } = values;
        qc.setQueryData<Empresa | null>(queryKey, {
          ...previousEmpresa,
          ...rest,
          id: previousEmpresa.id,
        });
      }

      return { previousEmpresa, queryKey };
    },
    onError: (_err, _values, context) => {
      if (context?.queryKey) {
        qc.setQueryData(context.queryKey, context.previousEmpresa ?? null);
      }
      toast.error("Erro ao salvar dados da empresa");
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["empresa"] });
      if (!result?._silent) {
        toast.success("Dados da empresa salvos com sucesso!");
      }
    },
  });
}

export async function uploadLogo(file: File): Promise<string> {
  const ext = file.name.split(".").pop();
  const path = `logo-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("empresa-logo")
    .upload(path, file, { upsert: true });
  if (error) throw error;

  const { data } = supabase.storage.from("empresa-logo").getPublicUrl(path);
  return data.publicUrl;
}

export async function fetchEmpresaData(empresaId: string | null): Promise<Empresa | null> {
  if (!empresaId) return null;

  const { data, error } = await supabase
    .from("empresa")
    .select("*")
    .eq("id", empresaId)
    .maybeSingle();

  if (error) return null;
  return data as Empresa;
}
