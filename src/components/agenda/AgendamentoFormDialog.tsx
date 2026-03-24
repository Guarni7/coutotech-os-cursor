import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Autocomplete } from "@/components/ui/autocomplete";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Agendamento {
  id?: string;
  cliente_id?: string | null;
  cliente_nome: string;
  cliente_telefone?: string;
  servico_id?: string | null;
  servico_nome: string;
  ordem_id?: string | null;
  data: string;
  horario: string;
  tecnico?: string;
  status: string;
  observacoes?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  agendamento?: Agendamento | null;
  defaultDate?: string;
  onSaved: () => void;
}

export function AgendamentoFormDialog({ open, onOpenChange, agendamento, defaultDate, onSaved }: Props) {
  const { empresaId } = useAuth();
  const isEdit = !!agendamento?.id;

  const [form, setForm] = useState<Agendamento>({
    cliente_nome: "",
    cliente_telefone: "",
    servico_nome: "",
    data: defaultDate || "",
    horario: "",
    tecnico: "",
    status: "pendente",
    observacoes: "",
  });

  const [clienteSearch, setClienteSearch] = useState("");
  const [clientes, setClientes] = useState<any[]>([]);
  const [servicoSearch, setServicoSearch] = useState("");
  const [servicos, setServicos] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (agendamento) {
        setForm({ ...agendamento });
        setClienteSearch(agendamento.cliente_nome);
        setServicoSearch(agendamento.servico_nome);
      } else {
        setForm({
          cliente_nome: "",
          cliente_telefone: "",
          servico_nome: "",
          data: defaultDate || "",
          horario: "",
          tecnico: "",
          status: "pendente",
          observacoes: "",
        });
        setClienteSearch("");
        setServicoSearch("");
      }
    }
  }, [open, agendamento, defaultDate]);

  useEffect(() => {
    if (!empresaId) return;
    supabase.from("clientes").select("id,nome,telefone").eq("empresa_id", empresaId).then(({ data }) => {
      if (data) setClientes(data);
    });
    supabase.from("servicos").select("id,nome,preco").eq("empresa_id", empresaId).then(({ data }) => {
      if (data) setServicos(data);
    });
  }, [empresaId, open]);

  const filteredClientes = clientes
    .filter(c => !clienteSearch || c.nome.toLowerCase().includes(clienteSearch.toLowerCase()))
    .slice(0, 20)
    .map(c => ({ id: c.id, label: c.nome, sublabel: c.telefone || "" }));

  const filteredServicos = servicos
    .filter(s => !servicoSearch || s.nome.toLowerCase().includes(servicoSearch.toLowerCase()))
    .slice(0, 20)
    .map(s => ({ id: s.id, label: s.nome, sublabel: s.preco ? `R$ ${Number(s.preco).toFixed(2)}` : "" }));

  const handleSave = async () => {
    if (!form.cliente_nome || !form.data || !form.horario) {
      toast.error("Preencha cliente, data e horário");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        empresa_id: empresaId,
        cliente_id: form.cliente_id || null,
        cliente_nome: form.cliente_nome,
        cliente_telefone: form.cliente_telefone || null,
        servico_id: form.servico_id || null,
        servico_nome: form.servico_nome || "",
        ordem_id: form.ordem_id || null,
        data: form.data,
        horario: form.horario,
        tecnico: form.tecnico || null,
        status: form.status,
        observacoes: form.observacoes || null,
      };

      if (isEdit && agendamento?.id) {
        const { error } = await supabase.from("agendamentos").update(payload).eq("id", agendamento.id);
        if (error) throw error;
        toast.success("Agendamento atualizado!");
      } else {
        const { error } = await supabase.from("agendamentos").insert(payload);
        if (error) throw error;
        toast.success("Agendamento criado!");
      }
      onSaved();
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar Agendamento" : "Novo Agendamento"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label>Cliente *</Label>
            <Autocomplete
              placeholder="Buscar cliente..."
              items={filteredClientes}
              value={clienteSearch}
              onChange={(v) => { setClienteSearch(v); setForm(f => ({ ...f, cliente_nome: v, cliente_id: undefined })); }}
              onSelect={(item) => {
                const c = clientes.find(x => x.id === item.id);
                setClienteSearch(c.nome);
                setForm(f => ({ ...f, cliente_nome: c.nome, cliente_id: c.id, cliente_telefone: c.telefone || f.cliente_telefone }));
              }}
            />
          </div>

          <div>
            <Label>Telefone</Label>
            <Input value={form.cliente_telefone || ""} onChange={e => setForm(f => ({ ...f, cliente_telefone: e.target.value }))} />
          </div>

          <div>
            <Label>Serviço</Label>
            <Autocomplete
              placeholder="Buscar serviço..."
              items={filteredServicos}
              value={servicoSearch}
              onChange={(v) => { setServicoSearch(v); setForm(f => ({ ...f, servico_nome: v, servico_id: undefined })); }}
              onSelect={(item) => {
                const s = servicos.find(x => x.id === item.id);
                setServicoSearch(s.nome);
                setForm(f => ({ ...f, servico_nome: s.nome, servico_id: s.id }));
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Data *</Label>
              <Input type="date" value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} />
            </div>
            <div>
              <Label>Horário *</Label>
              <Input type="time" value={form.horario} onChange={e => setForm(f => ({ ...f, horario: e.target.value }))} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Técnico</Label>
              <Input value={form.tecnico || ""} onChange={e => setForm(f => ({ ...f, tecnico: e.target.value }))} />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="confirmado">Confirmado</SelectItem>
                  <SelectItem value="concluido">Concluído</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Observações</Label>
            <Textarea value={form.observacoes || ""} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} rows={3} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? "Salvando..." : isEdit ? "Salvar" : "Criar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
