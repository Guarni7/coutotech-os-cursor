import { useState, useRef, useEffect, useCallback } from "react";
import { Settings, Building2, Upload, Eye, Loader2, Save, Image as ImageIcon, QrCode, Blocks, Type, Pencil, Store, Wrench as WrenchIcon, Bell, MessageCircle, Mail, Check, GripVertical, Monitor, RotateCcw, Briefcase, GraduationCap, Calculator, MoreHorizontal } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { useEmpresa, useUpdateEmpresa, uploadLogo, TipoEmpresa, normalizeTipoEmpresa, TIPOS_EMPRESA } from "@/hooks/useEmpresa";
import { useModulos, useToggleModulo, useUpdateModuloNome, useUpdateModuloOrdem, DEFAULT_MODULES, MODULE_CATEGORIES } from "@/hooks/useModulos";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";
import { useNomenclaturas, useUpsertNomenclatura, useBulkUpsertNomenclaturas, TERMOS_PADRAO, PRESETS_POR_TIPO } from "@/hooks/useNomenclatura";
import { useNotificacaoConfig, NOTIF_STATUS_GATILHOS, NOTIF_CANAIS } from "@/hooks/useNotificacaoConfig";
import { useSidebarPreferences, type SidebarSpacing } from "@/hooks/useSidebarPreferences";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { DocumentoPreviewDialog } from "@/components/config/DocumentoPreviewDialog";
import { InterfaceSettings } from "@/components/config/InterfaceSettings";

const estadosBR = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
  "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"
];

const Configuracoes = () => {
  const { data: empresa, isLoading } = useEmpresa();
  const updateEmpresa = useUpdateEmpresa();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Módulos
  const { modulos, getSortedSlugs } = useModulos();
  const { config: tipoConfig } = useTipoEmpresaConfig();
  const toggleModulo = useToggleModulo();
  const updateModuloNome = useUpdateModuloNome();
  const updateModuloOrdem = useUpdateModuloOrdem();
  const [editingModulo, setEditingModulo] = useState<string | null>(null);
  const [moduloNomeTemp, setModuloNomeTemp] = useState("");
  const [orderedSlugs, setOrderedSlugs] = useState<string[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  // Sync ordered slugs from DB
  useEffect(() => {
    const sorted = getSortedSlugs();
    if (sorted.length > 0) setOrderedSlugs(sorted);
  }, [modulos]);

  // Nomenclaturas
  const { nomenclaturas } = useNomenclaturas();
  const upsertNomenclatura = useUpsertNomenclatura();
  const bulkUpsertNomenclaturas = useBulkUpsertNomenclaturas();
  const [nomenclaturaForm, setNomenclaturaForm] = useState<Record<string, string>>({});

  // Notificações
  const { config: notifConfig, saveConfig: saveNotifConfig, isPending: notifPending } = useNotificacaoConfig();

  useEffect(() => {
    if (nomenclaturas.length > 0) {
      const map: Record<string, string> = {};
      nomenclaturas.forEach((n) => {
        map[n.termo_original] = n.termo_custom;
      });
      setNomenclaturaForm(map);
    }
  }, [nomenclaturas]);

  useEffect(() => {
    if (!empresa) {
      setForm({});
      return;
    }

    setForm({
      nome: empresa.nome || "",
      nome_fantasia: empresa.nome_fantasia || "",
      cnpj: empresa.cnpj || "",
      inscricao_estadual: empresa.inscricao_estadual || "",
      telefone: empresa.telefone || "",
      celular: empresa.celular || "",
      email: empresa.email || "",
      endereco: empresa.endereco || "",
      bairro: empresa.bairro || "",
      cidade: empresa.cidade || "",
      estado: empresa.estado || "",
      cep: empresa.cep || "",
      logo_url: empresa.logo_url || "",
      site: empresa.site || "",
      redes_sociais: empresa.redes_sociais || "",
      observacoes: empresa.observacoes || "",
      rodape_documento: empresa.rodape_documento || "",
      chave_pix: empresa.chave_pix || "",
      qrcode_pix_url: empresa.qrcode_pix_url || "",
      tipo_empresa: normalizeTipoEmpresa((empresa as any).tipo_empresa),
    });
  }, [empresa?.id]);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = () => {
    if (!empresa) return;
    updateEmpresa.mutate({ id: empresa.id, ...form } as any);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadLogo(file);
      setForm((f) => ({ ...f, logo_url: url }));
      if (empresa) {
        updateEmpresa.mutate({ id: empresa.id, logo_url: url } as any);
      }
    } catch {
      toast.error("Erro ao enviar logotipo");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveModuloNome = (slug: string) => {
    updateModuloNome.mutate({ moduloSlug: slug, nomeCustom: moduloNomeTemp.trim() || null });
    setEditingModulo(null);
    setModuloNomeTemp("");
  };

  const handleSaveNomenclaturas = () => {
    TERMOS_PADRAO.forEach((termo) => {
      const custom = nomenclaturaForm[termo.original] || "";
      const existing = nomenclaturas.find((n) => n.termo_original === termo.original);
      if (custom !== (existing?.termo_custom || "")) {
        upsertNomenclatura.mutate({ termoOriginal: termo.original, termoCustom: custom });
      }
    });
  };

  const [tipoLoading, setTipoLoading] = useState(false);
  const queryClient = useQueryClient();

  const handleTipoEmpresaChange = useCallback(async (tipo: TipoEmpresa) => {
    if (tipoLoading || !empresa || form.tipo_empresa === tipo) return;

    setTipoLoading(true);
    setForm((f) => ({ ...f, tipo_empresa: tipo }));

    try {
      // 1. Update tipo_empresa
      const { error: errTipo } = await supabase
        .from("empresa")
        .update({ tipo_empresa: tipo } as any)
        .eq("id", empresa.id);
      if (errTipo) throw errTipo;

      // 2. Apply nomenclaturas based on preset
      const presets = PRESETS_POR_TIPO[tipo] || {};
      const hasPresets = Object.keys(presets).length > 0;

      if (hasPresets) {
        const toUpsert = TERMOS_PADRAO
          .filter((t) => presets[t.original])
          .map((t) => ({
            empresa_id: empresa.id,
            termo_original: t.original,
            termo_custom: presets[t.original],
          }));

        const newForm: Record<string, string> = {};
        toUpsert.forEach((i) => { newForm[i.termo_original] = i.termo_custom; });
        setNomenclaturaForm((prev) => ({ ...prev, ...newForm }));

        const { error: errNom } = await supabase
          .from("empresa_nomenclaturas")
          .upsert(toUpsert as any[], { onConflict: "empresa_id,termo_original" });
        if (errNom) throw errNom;
      } else {
        setNomenclaturaForm({});
        const { error: errDel } = await supabase
          .from("empresa_nomenclaturas")
          .delete()
          .eq("empresa_id", empresa.id);
        if (errDel) throw errDel;
      }

      // 3. Single cache refresh
      await queryClient.invalidateQueries({ queryKey: ["empresa"] });
      await queryClient.invalidateQueries({ queryKey: ["empresa_nomenclaturas"] });

      const info = TIPOS_EMPRESA.find(t => t.slug === tipo);
      toast.success(`Tipo alterado para ${info?.nome || tipo}!`);
    } catch (err) {
      console.error("[TipoEmpresa] Erro:", err);
      toast.error("Erro ao alterar tipo de empresa. Tente novamente.");
    } finally {
      setTipoLoading(false);
    }
  }, [tipoLoading, empresa, form.tipo_empresa, queryClient]);

  if (isLoading) {
    return (
      <PageShell title="Configurações" description="Configurações da empresa e do sistema" icon={<Settings className="h-5 w-5" />}>
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      </PageShell>
    );
  }

  if (!empresa) {
    return (
      <PageShell title="Configurações" description="Configurações da empresa e do sistema" icon={<Settings className="h-5 w-5" />}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Empresa não vinculada</CardTitle>
            <CardDescription>
              Seu usuário não possui empresa vinculada no momento. Entre com um usuário administrador da empresa para editar esses dados.
            </CardDescription>
          </CardHeader>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell title="Configurações" description="Configurações da empresa e do sistema" icon={<Settings className="h-5 w-5" />}>
      <Tabs defaultValue="empresa" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="empresa" className="gap-1.5">
            <Building2 className="h-3.5 w-3.5" /> Empresa
          </TabsTrigger>
          <TabsTrigger value="modulos" className="gap-1.5">
            <Blocks className="h-3.5 w-3.5" /> Módulos
          </TabsTrigger>
          <TabsTrigger value="nomenclaturas" className="gap-1.5">
            <Type className="h-3.5 w-3.5" /> Nomenclaturas
          </TabsTrigger>
          <TabsTrigger value="interface" className="gap-1.5">
            <Monitor className="h-3.5 w-3.5" /> Interface
          </TabsTrigger>
          <TabsTrigger value="notificacoes" className="gap-1.5">
            <Bell className="h-3.5 w-3.5" /> Notificações
          </TabsTrigger>
        </TabsList>

        {/* ==================== EMPRESA TAB ==================== */}
        <TabsContent value="empresa">
          <div className="space-y-6">
            {/* Logo */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><ImageIcon className="h-4 w-4 text-primary" /> Logotipo</CardTitle>
                <CardDescription>O logotipo aparecerá no cabeçalho dos documentos e PDFs</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="h-24 w-24 rounded-xl border-2 border-dashed border-border flex items-center justify-center bg-muted/50 overflow-hidden">
                    {form.logo_url ? (
                      <img src={form.logo_url} alt="Logo" className="h-full w-full object-contain" />
                    ) : (
                      <Building2 className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                    <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading} className="gap-1.5">
                      {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      {uploading ? "Enviando..." : "Enviar logotipo"}
                    </Button>
                    <p className="text-xs text-muted-foreground">PNG, JPG ou SVG. Recomendado: 300×100px</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Business Type */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Store className="h-4 w-4 text-primary" /> Tipo de Empresa</CardTitle>
                <CardDescription>Escolha o segmento da sua empresa. Isso ajusta automaticamente as nomenclaturas e o fluxo do sistema.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {TIPOS_EMPRESA.map((tipo) => {
                    const isSelected = form.tipo_empresa === tipo.slug;
                    const isLoadingThis = tipoLoading && isSelected;
                    const iconMap: Record<string, React.ReactNode> = {
                      assistencia_tecnica: <WrenchIcon className="h-5 w-5" />,
                      comercio_varejo: <Store className="h-5 w-5" />,
                      servicos: <Briefcase className="h-5 w-5" />,
                      educacao: <GraduationCap className="h-5 w-5" />,
                      contabilidade: <Calculator className="h-5 w-5" />,
                      outro: <MoreHorizontal className="h-5 w-5" />,
                    };
                    return (
                      <button
                        key={tipo.slug}
                        type="button"
                        disabled={tipoLoading}
                        onClick={() => handleTipoEmpresaChange(tipo.slug)}
                        className={`flex items-center gap-3 rounded-xl border-2 p-3.5 transition-all disabled:opacity-60 text-left ${
                          isSelected
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "border-border hover:border-primary/40"
                        }`}
                      >
                        <div className={`p-2 rounded-lg flex-shrink-0 ${isSelected ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                          {isLoadingThis ? <Loader2 className="h-5 w-5 animate-spin" /> : iconMap[tipo.slug]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{tipo.nome}</p>
                          <p className="text-xs text-muted-foreground truncate">{tipo.descricao}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Company Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4 text-primary" /> Informações da Empresa</CardTitle>
                <CardDescription>Esses dados serão usados nos documentos, PDFs e ordens de serviço</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Razão Social</Label>
                    <Input value={form.nome || ""} onChange={set("nome")} placeholder="Razão social da empresa" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Nome Fantasia</Label>
                    <Input value={form.nome_fantasia || ""} onChange={set("nome_fantasia")} placeholder="Nome fantasia" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>CNPJ</Label>
                    <Input value={form.cnpj || ""} onChange={set("cnpj")} placeholder="00.000.000/0001-00" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Inscrição Estadual</Label>
                    <Input value={form.inscricao_estadual || ""} onChange={set("inscricao_estadual")} placeholder="Opcional" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Contact */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Contato</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Telefone</Label>
                    <Input value={form.telefone || ""} onChange={set("telefone")} placeholder="(00) 0000-0000" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Celular / WhatsApp</Label>
                    <Input value={form.celular || ""} onChange={set("celular")} placeholder="(00) 00000-0000" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>E-mail</Label>
                    <Input value={form.email || ""} onChange={set("email")} placeholder="empresa@email.com" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Site</Label>
                    <Input value={form.site || ""} onChange={set("site")} placeholder="https://www.empresa.com.br" />
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <Label>Instagram / Redes Sociais</Label>
                    <Input value={form.redes_sociais || ""} onChange={set("redes_sociais")} placeholder="@empresa" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Address */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Endereço</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label>Endereço</Label>
                    <Input value={form.endereco || ""} onChange={set("endereco")} placeholder="Rua, número, complemento" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Bairro</Label>
                    <Input value={form.bairro || ""} onChange={set("bairro")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Cidade</Label>
                    <Input value={form.cidade || ""} onChange={set("cidade")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Estado</Label>
                    <select
                      value={form.estado || ""}
                      onChange={set("estado")}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <option value="">Selecione...</option>
                      {estadosBR.map((uf) => <option key={uf} value={uf}>{uf}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>CEP</Label>
                    <Input value={form.cep || ""} onChange={set("cep")} placeholder="00000-000" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* PIX */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2"><QrCode className="h-4 w-4 text-primary" /> Dados PIX</CardTitle>
                <CardDescription>Configure sua chave PIX para exibir nos recibos quando o cliente pagar via PIX</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Chave PIX</Label>
                    <Input value={form.chave_pix || ""} onChange={set("chave_pix")} placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>QR Code PIX (URL da imagem)</Label>
                    <div className="flex gap-2">
                      <Input value={form.qrcode_pix_url || ""} onChange={set("qrcode_pix_url")} placeholder="Cole a URL da imagem do QR Code" className="flex-1" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        id="qrcode-upload"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const url = await uploadLogo(file);
                            setForm((f) => ({ ...f, qrcode_pix_url: url }));
                          } catch {
                            toast.error("Erro ao enviar QR Code");
                          }
                        }}
                      />
                      <Button variant="outline" size="sm" onClick={() => document.getElementById("qrcode-upload")?.click()}>
                        <Upload className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                  {form.qrcode_pix_url && (
                    <div className="md:col-span-2">
                      <p className="text-xs text-muted-foreground mb-2">Pré-visualização do QR Code:</p>
                      <img src={form.qrcode_pix_url} alt="QR Code PIX" className="h-32 w-32 rounded-lg border border-border object-contain bg-white p-1" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Documentos & Impressão */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Eye className="h-4 w-4 text-primary" /> Documentos e Impressão
                </CardTitle>
                <CardDescription>
                  Configure os textos que aparecerão nos PDFs, ordens de serviço e recibos gerados pelo sistema.
                  Use a pré-visualização para conferir como o documento ficará com os dados cadastrados.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Rodapé personalizado para documentos</Label>
                  <Input value={form.rodape_documento || ""} onChange={set("rodape_documento")} placeholder="Ex: Garantia de 90 dias para serviços realizados" />
                </div>
                <div className="space-y-1.5">
                  <Label>Observações da empresa</Label>
                  <Textarea value={form.observacoes || ""} onChange={set("observacoes")} placeholder="Informações adicionais que aparecerão nos documentos..." rows={3} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-dashed border-border/70 bg-muted/30 p-4">
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">Prévia do documento</p>
                    <p className="text-xs text-muted-foreground">Veja como ficará a OS/PDF com os dados da empresa</p>
                  </div>
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setPreviewOpen(true)}>
                    <Eye className="h-3.5 w-3.5" /> Pré-visualizar
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex items-center gap-3 justify-end">
              <Button onClick={handleSave} disabled={updateEmpresa.isPending} className="gap-1.5">
                {updateEmpresa.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Salvar dados da empresa
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* ==================== MÓDULOS TAB ==================== */}
        <TabsContent value="modulos">
          <div className="space-y-6">
            {MODULE_CATEGORIES.map((cat) => {
              const categoryModules = DEFAULT_MODULES.filter(d => d.categoria === cat.key);
              const categorySlugs = orderedSlugs.filter(slug => categoryModules.some(cm => cm.slug === slug));
              // Also add any category modules not yet in orderedSlugs
              const missingSlugs = categoryModules.filter(cm => !orderedSlugs.includes(cm.slug)).map(cm => cm.slug);
              const allCatSlugs = [...categorySlugs, ...missingSlugs];

              if (allCatSlugs.length === 0) return null;

              return (
                <Card key={cat.key}>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Blocks className="h-4 w-4 text-primary" /> {cat.label}
                    </CardTitle>
                    <CardDescription>
                      Ative, desative ou renomeie os módulos desta categoria.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {allCatSlugs.map((slug) => {
                        const defMod = DEFAULT_MODULES.find((d) => d.slug === slug);
                        if (!defMod) return null;
                        const mod = modulos.find((m) => m.modulo_slug === slug);
                        const isActive = mod?.ativo ?? true;
                        const customName = mod?.nome_custom;
                        // Use tipo-aware label as default, falling back to generic label
                        const tipoLabel = tipoConfig.moduleLabels[slug as keyof typeof tipoConfig.moduleLabels] || defMod.label;
                        const displayName = customName || tipoLabel;
                        // Show hint if tipo label differs from generic
                        const showTipoHint = !customName && tipoLabel !== defMod.label;

                        return (
                          <div
                            key={slug}
                            className={`flex items-center justify-between rounded-lg border p-4 transition-all ${
                              isActive
                                ? "border-border bg-card"
                                : "border-border/50 bg-muted/30 opacity-60"
                            }`}
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className="flex flex-col min-w-0">
                                {editingModulo === slug ? (
                                  <div className="flex items-center gap-2">
                                    <Input
                                      value={moduloNomeTemp}
                                      onChange={(e) => setModuloNomeTemp(e.target.value)}
                                      placeholder={tipoLabel}
                                      className="h-8 text-sm w-48"
                                      autoFocus
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") handleSaveModuloNome(slug);
                                        if (e.key === "Escape") { setEditingModulo(null); setModuloNomeTemp(""); }
                                      }}
                                    />
                                    <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => handleSaveModuloNome(slug)}>
                                      <Save className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">
                                      {displayName}
                                    </span>
                                    {customName && (
                                      <span className="text-[10px] text-muted-foreground">
                                        (padrão: {tipoLabel})
                                      </span>
                                    )}
                                    {showTipoHint && (
                                      <span className="text-[10px] text-primary/60">
                                        (genérico: {defMod.label})
                                      </span>
                                    )}
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingModulo(slug);
                                        setModuloNomeTemp(customName || "");
                                      }}
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                            <Switch
                              checked={isActive}
                              onCheckedChange={(checked) => {
                                toggleModulo.mutate({ moduloSlug: slug, ativo: checked });
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* ==================== NOMENCLATURAS TAB ==================== */}
        <TabsContent value="nomenclaturas">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Type className="h-4 w-4 text-primary" /> Nomenclaturas Personalizadas
                </CardTitle>
                <CardDescription>
                  Personalize os termos usados no sistema, documentos e PDFs.
                  Deixe em branco para usar o nome padrão.
                  Exemplo: "Ordem de Serviço" → "Pedido", "Técnico" → "Entregador".
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {TERMOS_PADRAO.map((termo) => (
                    <div key={termo.original} className="space-y-1.5">
                      <Label className="text-xs">
                        {termo.label}
                        <span className="text-muted-foreground ml-1">(padrão)</span>
                      </Label>
                      <Input
                        value={nomenclaturaForm[termo.original] || ""}
                        onChange={(e) =>
                          setNomenclaturaForm((prev) => ({ ...prev, [termo.original]: e.target.value }))
                        }
                        placeholder={termo.label}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-end mt-6">
                  <Button onClick={handleSaveNomenclaturas} disabled={upsertNomenclatura.isPending} className="gap-1.5">
                    {upsertNomenclatura.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    Salvar nomenclaturas
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ==================== NOTIFICAÇÕES TAB ==================== */}
        <TabsContent value="notificacoes">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Bell className="h-4 w-4 text-primary" /> Notificações Automáticas
                </CardTitle>
                <CardDescription>
                  Configure o envio automático de mensagens ao cliente quando a OS mudar de status.
                  Reduza trabalho manual e deixe o atendimento mais profissional.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Toggle principal */}
                <div className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <Label className="text-sm font-medium">Ativar notificações automáticas</Label>
                    <p className="text-xs text-muted-foreground">
                      Ao ativar, o sistema enviará notificações quando a OS mudar para os status selecionados abaixo.
                    </p>
                  </div>
                  <Switch
                    checked={notifConfig.ativo}
                    onCheckedChange={(checked) => saveNotifConfig({ ativo: checked })}
                    disabled={notifPending}
                  />
                </div>

                {/* Canal de envio */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Canal de envio preferido</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {NOTIF_CANAIS.map((canal) => {
                      const isSelected = notifConfig.canal === canal.value;
                      const Icon = canal.value === "whatsapp" ? MessageCircle : canal.value === "email" ? Mail : Bell;
                      return (
                        <button
                          key={canal.value}
                          type="button"
                          onClick={() => saveNotifConfig({ canal: canal.value })}
                          disabled={notifPending}
                          className={`flex items-center gap-3 rounded-lg border-2 p-4 transition-all text-left ${
                            isSelected
                              ? "border-primary bg-primary/5 shadow-sm"
                              : "border-border hover:border-primary/40"
                          }`}
                        >
                          <div className={`p-2 rounded-lg ${isSelected ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{canal.label}</p>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 text-primary ml-auto" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    <strong>WhatsApp:</strong> abre a conversa com mensagem pronta (semi-automático).
                    <br />
                    <strong>E-mail:</strong> envia automaticamente se o cliente tiver e-mail cadastrado.
                  </p>
                </div>

                {/* Status gatilho */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium">Enviar notificação quando mudar para:</Label>
                  <div className="space-y-2">
                    {NOTIF_STATUS_GATILHOS.map((status) => {
                      const isChecked = notifConfig.gatilhos.includes(status.value);
                      return (
                        <label
                          key={status.value}
                          className={`flex items-center gap-3 rounded-lg border p-4 cursor-pointer transition-colors ${
                            isChecked ? "border-primary/50 bg-primary/5" : "border-border hover:bg-muted/30"
                          }`}
                        >
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={(checked) => {
                              const newGatilhos = checked
                                ? [...notifConfig.gatilhos, status.value]
                                : notifConfig.gatilhos.filter((g) => g !== status.value);
                              saveNotifConfig({ gatilhos: newGatilhos });
                            }}
                            disabled={notifPending}
                          />
                          <span className="text-sm font-medium">{status.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Info */}
                <div className="rounded-lg bg-muted/50 border border-border/50 p-4 text-xs text-muted-foreground space-y-2">
                  <p className="font-semibold text-foreground">Como funciona:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Ao alterar o status da OS para um dos selecionados, o sistema dispara a notificação.</li>
                    <li><strong>WhatsApp:</strong> abre automaticamente com a mensagem pronta. Se o popup for bloqueado, um botão manual aparece.</li>
                    <li><strong>E-mail:</strong> é enviado automaticamente se o cliente tiver e-mail cadastrado.</li>
                    <li>A mensagem contém: nome do cliente, número da OS, equipamento, status, valor e link público.</li>
                    <li>Histórico de envios fica registrado na tabela de notificações.</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ==================== INTERFACE TAB ==================== */}
        <TabsContent value="interface">
          <InterfaceSettings />
        </TabsContent>
      </Tabs>

      <DocumentoPreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} empresa={form} />
    </PageShell>
  );
};

export default Configuracoes;
