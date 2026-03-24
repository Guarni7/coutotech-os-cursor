import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: { id: string; empresa_id: string | null; nome: string; email: string } | null;
  roles: string[];
  empresaId: string | null;
  loading: boolean;
  isSuperAdmin: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null, session: null, profile: null, roles: [], empresaId: null,
  loading: true, isSuperAdmin: false, signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthState["profile"]>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const processingRef = useRef(false);

  const loadUserData = useCallback(async (u: User) => {
    if (processingRef.current) return;
    processingRef.current = true;

    try {
      const { data: prof } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", u.id)
        .maybeSingle();

      if (!prof) {
        const meta = u.user_metadata;
        if (meta?.empresa_nome || meta?.nome) {
          await supabase.rpc("register_empresa" as any, {
            _nome_empresa: meta.empresa_nome || "",
            _user_id: u.id,
            _user_email: u.email || "",
            _user_nome: meta.nome || "",
            _plano_slug: meta.plano_slug || "basico",
            _telefone: meta.telefone || "",
            _cnpj: meta.cnpj || "",
            _tipo_empresa: meta.tipo_empresa || "assistencia_tecnica",
          });

          const { data: newProf } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
          const { data: newRoles } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
          const roleList = (newRoles || []).map((r: any) => r.role);
          setProfile(newProf as any);
          setRoles(roleList);
        } else {
          setProfile(null);
          setRoles([]);
        }
      } else {
        setProfile(prof as any);
        const { data: userRoles } = await supabase.from("user_roles").select("role").eq("user_id", u.id);
        setRoles((userRoles || []).map((r: any) => r.role));
      }
    } catch (err) {
      console.error("Error loading user data:", err);
    } finally {
      processingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Set up listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, sess) => {
        setSession(sess);
        setUser(sess?.user ?? null);

        if (sess?.user) {
          // Defer async work to avoid deadlock
          setTimeout(() => loadUserData(sess.user), 0);
        } else {
          setProfile(null);
          setRoles([]);
          setLoading(false);
        }
      }
    );

    // THEN check existing session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        loadUserData(s.user);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadUserData]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setRoles([]);
  }, []);

  const empresaId = profile?.empresa_id || null;
  const isSuperAdmin = roles.includes("super_admin");

  return (
    <AuthContext.Provider value={{ user, session, profile, roles, empresaId, loading, isSuperAdmin, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
