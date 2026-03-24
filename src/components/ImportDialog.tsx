import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertTriangle, Loader2, X } from "lucide-react";
import * as XLSX from "xlsx";

export interface ImportField {
  key: string;
  label: string;
  required?: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  fields: ImportField[];
  templateFileName: string;
  onImport: (rows: Record<string, string>[]) => Promise<void>;
}

type Step = "upload" | "preview" | "done";

interface ParsedRow {
  data: Record<string, string>;
  errors: string[];
  valid: boolean;
}

function normalizeHeader(header: string): string {
  return header
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

export function ImportDialog({ open, onOpenChange, title, fields, templateFileName, onImport }: Props) {
  const [step, setStep] = useState<Step>("upload");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setStep("upload");
    setRows([]);
    setImporting(false);
    setImportedCount(0);
    setFileName("");
  };

  const handleClose = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([fields.map((f) => f.label)]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Modelo");
    // Set column widths
    ws["!cols"] = fields.map(() => ({ wch: 20 }));
    XLSX.writeFile(wb, `${templateFileName}.xlsx`);
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { defval: "" });

        if (jsonData.length === 0) {
          setRows([]);
          setStep("preview");
          return;
        }

        // Map headers from the spreadsheet to our field keys
        const firstRow = jsonData[0];
        const headerKeys = Object.keys(firstRow);
        const headerMap: Record<string, string> = {};

        for (const hk of headerKeys) {
          const normalized = normalizeHeader(hk);
          for (const field of fields) {
            const fieldNorm = normalizeHeader(field.label);
            const fieldKeyNorm = normalizeHeader(field.key);
            if (normalized === fieldNorm || normalized === fieldKeyNorm) {
              headerMap[hk] = field.key;
              break;
            }
          }
        }

        const parsed: ParsedRow[] = jsonData.map((row) => {
          const mapped: Record<string, string> = {};
          const errors: string[] = [];

          for (const [origKey, fieldKey] of Object.entries(headerMap)) {
            mapped[fieldKey] = String(row[origKey] || "").trim();
          }

          // Check required fields
          for (const field of fields) {
            if (field.required && !mapped[field.key]) {
              errors.push(`${field.label} é obrigatório`);
            }
          }

          return { data: mapped, errors, valid: errors.length === 0 };
        });

        setRows(parsed);
        setStep("preview");
      } catch {
        setRows([]);
        setStep("preview");
      }
    };
    reader.readAsArrayBuffer(file);
    // Reset input
    if (fileRef.current) fileRef.current.value = "";
  };

  const validRows = rows.filter((r) => r.valid);
  const invalidRows = rows.filter((r) => !r.valid);

  const handleImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      await onImport(validRows.map((r) => r.data));
      setImportedCount(validRows.length);
      setStep("done");
    } catch {
      // error handled by parent
    } finally {
      setImporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            {title}
          </DialogTitle>
          <DialogDescription>
            {step === "upload" && "Baixe o modelo, preencha e faça upload do arquivo."}
            {step === "preview" && "Revise os dados antes de importar."}
            {step === "done" && "Importação concluída com sucesso!"}
          </DialogDescription>
        </DialogHeader>

        {/* Step: Upload */}
        {step === "upload" && (
          <div className="space-y-6 py-2">
            {/* Step 1: Download template */}
            <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/30">
              <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm shrink-0">1</div>
              <div className="flex-1">
                <p className="font-medium text-sm">Baixar modelo de planilha</p>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                  O modelo contém os campos corretos: {fields.map((f) => f.label).join(", ")}
                </p>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={downloadTemplate}>
                  <Download className="h-3.5 w-3.5" /> Baixar Modelo (.xlsx)
                </Button>
              </div>
            </div>

            {/* Step 2: Fill data */}
            <div className="flex items-start gap-4 p-4 rounded-lg border border-border bg-muted/30">
              <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm shrink-0">2</div>
              <div className="flex-1">
                <p className="font-medium text-sm">Preencher os dados na planilha</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Campos obrigatórios: {fields.filter((f) => f.required).map((f) => f.label).join(", ") || "nenhum"}
                </p>
              </div>
            </div>

            {/* Step 3: Upload */}
            <div className="flex items-start gap-4 p-4 rounded-lg border-2 border-dashed border-primary/30 bg-primary/5">
              <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm shrink-0">3</div>
              <div className="flex-1">
                <p className="font-medium text-sm">Fazer upload do arquivo</p>
                <p className="text-xs text-muted-foreground mt-0.5 mb-3">Aceita arquivos .xlsx, .xls e .csv</p>
                <label className="inline-flex items-center gap-1.5 cursor-pointer px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
                  <Upload className="h-3.5 w-3.5" /> Selecionar Arquivo
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleFile}
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Step: Preview */}
        {step === "preview" && (
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="bg-primary/10 text-primary">{fileName}</Badge>
                <span className="text-sm text-muted-foreground">
                  {rows.length} registro{rows.length !== 1 ? "s" : ""} encontrado{rows.length !== 1 ? "s" : ""}
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={reset}>
                <X className="h-4 w-4 mr-1" /> Trocar arquivo
              </Button>
            </div>

            {rows.length === 0 ? (
              <div className="text-center py-8">
                <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Nenhum dado encontrado na planilha.</p>
              </div>
            ) : (
              <>
                {/* Summary */}
                <div className="flex gap-3">
                  <div className="flex-1 rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-800/50 p-3 text-center">
                    <p className="text-2xl font-bold text-emerald-600">{validRows.length}</p>
                    <p className="text-xs text-emerald-600/80">Válidos</p>
                  </div>
                  {invalidRows.length > 0 && (
                    <div className="flex-1 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800/50 p-3 text-center">
                      <p className="text-2xl font-bold text-red-600">{invalidRows.length}</p>
                      <p className="text-xs text-red-600/80">Com erro</p>
                    </div>
                  )}
                </div>

                {/* Invalid rows */}
                {invalidRows.length > 0 && (
                  <div className="rounded-md border border-red-200 dark:border-red-800/50 overflow-hidden">
                    <div className="bg-red-50 dark:bg-red-950/30 px-3 py-2 flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                      <span className="text-xs font-medium text-red-700 dark:text-red-400">Registros com erro (não serão importados)</span>
                    </div>
                    <div className="max-h-32 overflow-y-auto">
                      {invalidRows.slice(0, 5).map((r, i) => (
                        <div key={i} className="px-3 py-1.5 border-t border-red-100 dark:border-red-900/30 text-xs">
                          <span className="text-muted-foreground">{r.data[fields[0].key] || `Linha ${i + 1}`}:</span>{" "}
                          <span className="text-red-600">{r.errors.join(", ")}</span>
                        </div>
                      ))}
                      {invalidRows.length > 5 && (
                        <div className="px-3 py-1.5 border-t border-red-100 dark:border-red-900/30 text-xs text-muted-foreground">
                          ... e mais {invalidRows.length - 5} registro(s)
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Preview table */}
                {validRows.length > 0 && (
                  <div className="rounded-md border border-border overflow-hidden">
                    <div className="overflow-x-auto max-h-60">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-muted/50">
                            <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">#</th>
                            {fields.map((f) => (
                              <th key={f.key} className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">{f.label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {validRows.slice(0, 20).map((r, i) => (
                            <tr key={i} className="border-t border-border/30">
                              <td className="py-1.5 px-3 text-xs text-muted-foreground">{i + 1}</td>
                              {fields.map((f) => (
                                <td key={f.key} className="py-1.5 px-3 text-sm">{r.data[f.key] || "—"}</td>
                              ))}
                            </tr>
                          ))}
                          {validRows.length > 20 && (
                            <tr className="border-t border-border/30">
                              <td colSpan={fields.length + 1} className="py-2 px-3 text-xs text-muted-foreground text-center">
                                ... e mais {validRows.length - 20} registros
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => handleClose(false)}>Cancelar</Button>
              <Button
                onClick={handleImport}
                disabled={validRows.length === 0 || importing}
                className="gap-1.5"
              >
                {importing ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Importando...</>
                ) : (
                  <><Upload className="h-4 w-4" /> Importar {validRows.length} registro{validRows.length !== 1 ? "s" : ""}</>
                )}
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* Step: Done */}
        {step === "done" && (
          <div className="text-center py-8 space-y-4">
            <CheckCircle2 className="h-16 w-16 text-emerald-500 mx-auto" />
            <div>
              <h3 className="text-lg font-bold">Importação concluída!</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {importedCount} registro{importedCount !== 1 ? "s" : ""} importado{importedCount !== 1 ? "s" : ""} com sucesso.
              </p>
            </div>
            <Button onClick={() => handleClose(false)}>Fechar</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
