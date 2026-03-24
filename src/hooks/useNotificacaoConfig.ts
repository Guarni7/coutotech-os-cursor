import { useEmpresa, useUpdateEmpresa } from "@/hooks/useEmpresa";

export const NOTIF_STATUS_GATILHOS = [
  { value: "finalizado", label: "Finalizado" },
  { value: "entregue", label: "Entregue" },
  { value: "pronto_retirada", label: "Pronto para Retirada" },
];

export const NOTIF_CANAIS = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "E-mail" },
  { value: "ambos", label: "WhatsApp + E-mail" },
];

export function useNotificacaoConfig() {
  const { data: empresa } = useEmpresa();
  const updateEmpresa = useUpdateEmpresa();

  const config = {
    ativo: empresa?.notif_ativo ?? false,
    canal: (empresa?.notif_canal as string) ?? "whatsapp",
    gatilhos: (empresa?.notif_status_gatilhos as string[]) ?? ["finalizado"],
  };

  const saveConfig = (patch: { ativo?: boolean; canal?: string; gatilhos?: string[] }) => {
    if (!empresa) return;
    updateEmpresa.mutate({
      id: empresa.id,
      ...(patch.ativo !== undefined ? { notif_ativo: patch.ativo } : {}),
      ...(patch.canal !== undefined ? { notif_canal: patch.canal } : {}),
      ...(patch.gatilhos !== undefined ? { notif_status_gatilhos: patch.gatilhos } : {}),
    } as any);
  };

  return { config, saveConfig, isPending: updateEmpresa.isPending };
}

/** Returns true if the given status change should trigger a notification */
export function useDeveNotificar(novoStatus: string | null) {
  const { config } = useNotificacaoConfig();
  if (!novoStatus || !config.ativo) return false;
  return config.gatilhos.includes(novoStatus);
}
