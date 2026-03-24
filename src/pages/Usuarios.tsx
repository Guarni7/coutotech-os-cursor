import { UserCog } from "lucide-react";
import { PageShell } from "@/components/PageShell";

const Usuarios = () => (
  <PageShell
    title="Usuários"
    description="Gerencie usuários e permissões de acesso"
    icon={<UserCog className="h-5 w-5" />}
    actionLabel="Novo Usuário"
  />
);

export default Usuarios;
