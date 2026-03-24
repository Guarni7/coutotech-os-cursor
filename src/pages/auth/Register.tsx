import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Zap, Loader2, Building2, User, Mail, Lock, CheckCircle, Phone, FileText, Check, ArrowLeft, Crown, Rocket, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { TIPOS_EMPRESA, type TipoEmpresa } from "@/hooks/useEmpresa";
import TipoEmpresaStep from "@/components/auth/TipoEmpresaStep";
import PlanoStep from "@/components/auth/PlanoStep";

export default function Register() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [empresaNome, setEmpresaNome] = useState("");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [tipoEmpresa, setTipoEmpresa] = useState<TipoEmpresa>("assistencia_tecnica");
  const [selectedPlano, setSelectedPlano] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [requiresEmailConfirmation, setRequiresEmailConfirmation] = useState(false);
  const { toast } = useToast();

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Senhas diferentes", description: "As senhas não coincidem.", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "Senha fraca", description: "A senha deve ter pelo menos 6 caracteres.", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data: byName } = await supabase.from("empresa").select("id, nome").ilike("nome", empresaNome.trim());
      if (byName && byName.length > 0) {
        toast({ title: "Empresa já cadastrada", description: `Já existe uma empresa com o nome "${empresaNome}". Caso seja sua, entre em contato com o suporte.`, variant: "destructive" });
        setLoading(false);
        return;
      }
      if (cnpj.trim()) {
        const { data: byCnpj } = await supabase.from("empresa").select("id").eq("cnpj", cnpj.trim());
        if (byCnpj && byCnpj.length > 0) {
          toast({ title: "CNPJ já cadastrado", description: "Já existe uma empresa com este CNPJ.", variant: "destructive" });
          setLoading(false);
          return;
        }
      }
      if (email.trim()) {
        const { data: byEmail } = await supabase.from("empresa").select("id").eq("email", email.trim());
        if (byEmail && byEmail.length > 0) {
          toast({ title: "E-mail já utilizado", description: "Já existe uma empresa com este e-mail.", variant: "destructive" });
          setLoading(false);
          return;
        }
      }
    } catch {
      // If we can't verify, allow to proceed
    }
    setLoading(false);
    setStep(2);
  };

  const handleSelectPlano = async (planoSlug: string) => {
    setSelectedPlano(planoSlug);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            nome,
            empresa_nome: empresaNome,
            telefone,
            cnpj,
            plano_slug: planoSlug,
            tipo_empresa: tipoEmpresa,
          },
        },
      });
      if (error) throw error;

      const createdUserId = data.user?.id;
      if (!createdUserId) {
        throw new Error("Não foi possível identificar o usuário criado.");
      }

      const { data: empresaId, error: registerError } = await supabase.rpc("register_empresa" as any, {
        _nome_empresa: empresaNome,
        _user_id: createdUserId,
        _user_email: email,
        _user_nome: nome,
        _plano_slug: planoSlug,
        _telefone: telefone,
        _cnpj: cnpj,
        _tipo_empresa: tipoEmpresa,
      });

      if (registerError) throw registerError;

      setRequiresEmailConfirmation(!data.user?.email_confirmed_at);
      setSuccess(true);
    } catch (err: any) {
      toast({ title: "Erro ao criar conta", description: err.message, variant: "destructive" });
      setSelectedPlano(null);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    const planosDisponiveis = [
      { slug: "basico", nome: "Básico" },
      { slug: "profissional", nome: "Profissional" },
      { slug: "empresarial", nome: "Empresarial" },
    ];
    const plano = planosDisponiveis.find(p => p.slug === selectedPlano);
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader className="space-y-3">
            <div className="flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
                <CheckCircle className="h-6 w-6 text-success" />
              </div>
            </div>
            <CardTitle className="text-xl">Conta criada com sucesso!</CardTitle>
            <CardDescription>
              {requiresEmailConfirmation ? (
                <>
                  Enviamos um link de confirmação para <strong>{email}</strong>.
                  <br />Verifique sua caixa de entrada e clique no link para ativar sua conta.
                </>
              ) : (
                <>
                  Sua conta foi ativada e provisionada com sucesso.
                  <br />Você já pode entrar no sistema com este e-mail.
                </>
              )}
              {plano && (
                <span className="block mt-3">
                  <Badge variant="secondary" className="text-sm">
                    Plano {plano.nome} · 14 dias grátis
                  </Badge>
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Link to="/login">
              <Button variant="outline">Ir para o login</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      {step === 1 ? (
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-3">
            <div className="flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary glow-primary">
                <Zap className="h-6 w-6 text-primary-foreground" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold gradient-text-primary font-mono">Coutotech-OS</CardTitle>
            <CardDescription>Cadastre sua empresa – Etapa 1 de 3</CardDescription>
          </CardHeader>
          <form onSubmit={handleStep1}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Nome da empresa</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Minha Assistência Técnica" className="pl-9" value={empresaNome} onChange={e => setEmpresaNome(e.target.value)} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Seu nome</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="João da Silva" className="pl-9" value={nome} onChange={e => setNome(e.target.value)} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>E-mail</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input type="email" placeholder="seu@email.com" className="pl-9" value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Telefone</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="(11) 99999-0000" className="pl-9" value={telefone} onChange={e => setTelefone(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>CNPJ <span className="text-muted-foreground text-xs">(opcional)</span></Label>
                  <div className="relative">
                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="00.000.000/0001-00" className="pl-9" value={cnpj} onChange={e => setCnpj(e.target.value)} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Senha</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input type="password" placeholder="••••••" className="pl-9" value={password} onChange={e => setPassword(e.target.value)} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Confirmar senha</Label>
                  <Input type="password" placeholder="••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Verificando...</> : "Continuar"}
              </Button>
              <p className="text-sm text-muted-foreground text-center">
                Já tem conta?{" "}
                <Link to="/login" className="text-primary font-medium hover:underline">Entrar</Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      ) : step === 2 ? (
        <TipoEmpresaStep
          tipoEmpresa={tipoEmpresa}
          onSelect={setTipoEmpresa}
          onBack={() => setStep(1)}
          onContinue={() => setStep(3)}
        />
      ) : (
        <PlanoStep
          loading={loading}
          selectedPlano={selectedPlano}
          onBack={() => setStep(2)}
          onSelectPlano={handleSelectPlano}
        />
      )}
    </div>
  );
}
