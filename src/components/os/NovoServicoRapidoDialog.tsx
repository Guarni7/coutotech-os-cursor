import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: (servico: { id: string; nome: string; preco: number }) => void;
}

export function NovoServicoRapidoDialog({ open, onOpenChange, onCreated }: Props) {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [preco, setPreco] = useState("");
  const [duracao, setDuracao] = useState("");
  const [categoria, setCategoria] = useState("");
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { empresaId } = useAuth();

  const reset = () => {
    setNome("");
    setDescricao("");
    setPreco("");
    setDuracao("");
    setCategoria("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("servicos")
        .insert({
          nome,
          descricao: descricao || null,
          preco: parseFloat(preco) || 0,
          duracao: duracao || null,
          empresa_id: empresaId,
        } as any)
        .select()
        .single();
      if (error) throw error;

      await qc.invalidateQueries({ queryKey: ["servicos"] });
      toast({ title: "Serviço cadastrado!", description: `"${nome}" foi salvo e já está disponível.` });
      onCreated({ id: data.id, nome: data.nome, preco: data.preco || 0 });
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: "Erro ao salvar serviço", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleClose = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cadastro Rápido de Serviço</DialogTitle>
          <DialogDescription>Cadastre um novo serviço sem sair da ordem de serviço.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nome do serviço *</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Troca de Tela" required />
          </div>
          <div className="space-y-1.5">
            <Label>Descrição</Label>
            <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Descreva o serviço..." rows={2} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Preço (R$) *</Label>
              <Input inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="0,00" required />
            </div>
            <div className="space-y-1.5">
              <Label>Duração</Label>
              <Input value={duracao} onChange={(e) => setDuracao(e.target.value)} placeholder="Ex: 1h30" />
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Input value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Celular" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleClose(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Salvar Serviço
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
