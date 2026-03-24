import { useState, useRef, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";

/**
 * Hook for safe record deletion that avoids Radix UI portal conflicts.
 * 
 * The key insight: when a DropdownMenuItem triggers a delete confirmation dialog,
 * the DropdownMenu portal is still closing/animating. If we open the AlertDialog
 * immediately and then remove the table row, Radix's portal cleanup tries to
 * removeChild on nodes that React already removed → DOM crash.
 * 
 * Solution: 
 * 1. Store the pending delete target in a ref (not state)
 * 2. Use requestAnimationFrame to let the DropdownMenu fully close
 * 3. Only THEN set state to open the AlertDialog
 * 4. On confirm, close dialog first, wait a frame, then execute deletion
 */
export function useSafeDelete<T extends { id: string; nome?: string; nome_fantasia?: string }>() {
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  const pendingRef = useRef<T | null>(null);
  const { toast } = useToast();

  // Called from DropdownMenuItem - schedules the dialog to open
  // AFTER the dropdown has fully unmounted
  const requestDelete = useCallback((item: T) => {
    pendingRef.current = item;
    // Use double rAF to ensure Radix dropdown portal is fully cleaned up
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (pendingRef.current) {
          setDeleteTarget(pendingRef.current);
          pendingRef.current = null;
        }
      });
    });
  }, []);

  // Called when AlertDialog is confirmed
  const confirmDelete = useCallback(async (
    deleteFn: (id: string) => Promise<void>,
    getLabel?: (item: T) => string
  ) => {
    if (!deleteTarget) return;
    const label = getLabel ? getLabel(deleteTarget) : (deleteTarget.nome || deleteTarget.nome_fantasia || "Registro");
    const id = deleteTarget.id;
    
    // Close dialog first and clear state
    setDeleteTarget(null);
    
    // Wait for dialog to fully unmount before executing deletion
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    
    try {
      await deleteFn(id);
      // Toast after DOM has settled
      setTimeout(() => toast({ title: `${label} excluído com sucesso` }), 50);
    } catch (err: any) {
      const msg = err.message || "Erro desconhecido";
      setTimeout(() => {
        // Check for FK constraint errors (linked records)
        if (msg.includes("violates foreign key") || msg.includes("foreign key constraint")) {
          toast({
            title: "Não é possível excluir",
            description: `${label} possui registros vinculados. Remova os vínculos primeiro ou desative o registro.`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Erro ao excluir",
            description: msg,
            variant: "destructive",
          });
        }
      }, 50);
    }
  }, [deleteTarget, toast]);

  const cancelDelete = useCallback(() => {
    setDeleteTarget(null);
    pendingRef.current = null;
  }, []);

  return {
    deleteTarget,
    requestDelete,
    confirmDelete,
    cancelDelete,
    isDeleteOpen: !!deleteTarget,
  };
}
