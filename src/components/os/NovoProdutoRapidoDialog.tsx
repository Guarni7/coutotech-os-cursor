import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onCreated: (produto: { id: string; nome: string; preco_venda: number }) => void;
}

export function NovoProdutoRapidoDialog({ open, onOpenChange, onCreated }: Props) {
  const [nome, setNome] = useState("");
  const [codigo, setCodigo] = useState("");
  const [categoria, setCategoria] = useState("");
  const [precoVenda, setPrecoVenda] = useState("");
  const [precoCusto, setPrecoCusto] = useState("");
  const [estoque, setEstoque] = useState("");
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { empresaId } = useAuth();

  const reset = () => { setNome(""); setCodigo(""); setCategoria(""); setPrecoVenda(""); setPrecoCusto(""); setEstoque(""); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("produtos")
        .insert({
          nome,
          codigo: codigo || null,
          categoria: categoria || null,
          preco_venda: parseFloat(precoVenda) || 0,
          preco_custo: parseFloat(precoCusto) || 0,
          estoque: parseInt(estoque) || 0,
          empresa_id: empresaId,
        } as any)
        .select()
        .single();
      if (error) throw error;

      await qc.invalidateQueries({ queryKey: ["produtos"] });
      toast({ title: "Produto cadastrado!", description: `"${nome}" foi salvo e já está disponível.` });
      onCreated({ id: data.id, nome: data.nome, preco_venda: data.preco_venda || 0 });
      reset();
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: "Erro ao salvar produto", description: err.message, variant: "destructive" });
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
          <DialogTitle>Cadastro Rápido de Produto</DialogTitle>
          <DialogDescription>Cadastre um novo produto sem sair da ordem de serviço.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={nome} onChange={e => setNome(e.target.value)} placeholder="Ex: Tela LCD" required /></div>
            <div className="space-y-1.5"><Label>Código</Label><Input value={codigo} onChange={e => setCodigo(e.target.value)} placeholder="PRD-001" /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Categoria</Label><Input value={categoria} onChange={e => setCategoria(e.target.value)} placeholder="Telas" /></div>
            <div className="space-y-1.5"><Label>Preço venda *</Label><Input inputMode="decimal" value={precoVenda} onChange={e => setPrecoVenda(e.target.value)} placeholder="0,00" required /></div>
            <div className="space-y-1.5"><Label>Estoque</Label><Input inputMode="numeric" value={estoque} onChange={e => setEstoque(e.target.value)} placeholder="0" /></div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleClose(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />}
              Salvar Produto
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
