export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      agendamentos: {
        Row: {
          cliente_id: string | null
          cliente_nome: string
          cliente_telefone: string | null
          created_at: string
          data: string
          empresa_id: string | null
          horario: string
          id: string
          observacoes: string | null
          ordem_id: string | null
          servico_id: string | null
          servico_nome: string
          status: string
          tecnico: string | null
          updated_at: string
        }
        Insert: {
          cliente_id?: string | null
          cliente_nome: string
          cliente_telefone?: string | null
          created_at?: string
          data: string
          empresa_id?: string | null
          horario: string
          id?: string
          observacoes?: string | null
          ordem_id?: string | null
          servico_id?: string | null
          servico_nome?: string
          status?: string
          tecnico?: string | null
          updated_at?: string
        }
        Update: {
          cliente_id?: string | null
          cliente_nome?: string
          cliente_telefone?: string | null
          created_at?: string
          data?: string
          empresa_id?: string | null
          horario?: string
          id?: string
          observacoes?: string | null
          ordem_id?: string | null
          servico_id?: string | null
          servico_nome?: string
          status?: string
          tecnico?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agendamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendamentos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "servicos"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          acao: string
          campos_alterados: string[] | null
          created_at: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          empresa_id: string | null
          id: string
          registro_id: string
          tabela: string
          usuario_email: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        Insert: {
          acao: string
          campos_alterados?: string[] | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          empresa_id?: string | null
          id?: string
          registro_id: string
          tabela: string
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          campos_alterados?: string[] | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          empresa_id?: string | null
          id?: string
          registro_id?: string
          tabela?: string
          usuario_email?: string | null
          usuario_id?: string | null
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          cpf_cnpj: string | null
          created_at: string
          email: string | null
          empresa_id: string | null
          endereco: string | null
          id: string
          nome: string
          telefone: string | null
          updated_at: string
        }
        Insert: {
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          endereco?: string | null
          id?: string
          nome: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          cpf_cnpj?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          endereco?: string | null
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa: {
        Row: {
          assinatura_inicio: string | null
          assinatura_status: string
          assinatura_vencimento: string | null
          bairro: string | null
          celular: string | null
          cep: string | null
          chave_pix: string | null
          cidade: string | null
          cnpj: string | null
          created_at: string
          email: string | null
          endereco: string | null
          estado: string | null
          id: string
          inscricao_estadual: string | null
          logo_url: string | null
          nome: string
          nome_fantasia: string | null
          notif_ativo: boolean
          notif_canal: string
          notif_status_gatilhos: string[]
          observacoes: string | null
          plano_id: string | null
          qrcode_pix_url: string | null
          redes_sociais: string | null
          rodape_documento: string | null
          site: string | null
          status: string
          telefone: string | null
          tipo_empresa: string
          trial_dias: number | null
          updated_at: string
        }
        Insert: {
          assinatura_inicio?: string | null
          assinatura_status?: string
          assinatura_vencimento?: string | null
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          chave_pix?: string | null
          cidade?: string | null
          cnpj?: string | null
          created_at?: string
          email?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          logo_url?: string | null
          nome?: string
          nome_fantasia?: string | null
          notif_ativo?: boolean
          notif_canal?: string
          notif_status_gatilhos?: string[]
          observacoes?: string | null
          plano_id?: string | null
          qrcode_pix_url?: string | null
          redes_sociais?: string | null
          rodape_documento?: string | null
          site?: string | null
          status?: string
          telefone?: string | null
          tipo_empresa?: string
          trial_dias?: number | null
          updated_at?: string
        }
        Update: {
          assinatura_inicio?: string | null
          assinatura_status?: string
          assinatura_vencimento?: string | null
          bairro?: string | null
          celular?: string | null
          cep?: string | null
          chave_pix?: string | null
          cidade?: string | null
          cnpj?: string | null
          created_at?: string
          email?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          logo_url?: string | null
          nome?: string
          nome_fantasia?: string | null
          notif_ativo?: boolean
          notif_canal?: string
          notif_status_gatilhos?: string[]
          observacoes?: string | null
          plano_id?: string | null
          qrcode_pix_url?: string | null
          redes_sociais?: string | null
          rodape_documento?: string | null
          site?: string | null
          status?: string
          telefone?: string | null
          tipo_empresa?: string
          trial_dias?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_modulos: {
        Row: {
          ativo: boolean
          created_at: string
          empresa_id: string
          id: string
          modulo_slug: string
          nome_custom: string | null
          posicao: number
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          empresa_id: string
          id?: string
          modulo_slug: string
          nome_custom?: string | null
          posicao?: number
        }
        Update: {
          ativo?: boolean
          created_at?: string
          empresa_id?: string
          id?: string
          modulo_slug?: string
          nome_custom?: string | null
          posicao?: number
        }
        Relationships: [
          {
            foreignKeyName: "empresa_modulos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_nomenclaturas: {
        Row: {
          created_at: string
          empresa_id: string
          id: string
          termo_custom: string
          termo_original: string
        }
        Insert: {
          created_at?: string
          empresa_id: string
          id?: string
          termo_custom: string
          termo_original: string
        }
        Update: {
          created_at?: string
          empresa_id?: string
          id?: string
          termo_custom?: string
          termo_original?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_nomenclaturas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      entradas_estoque: {
        Row: {
          created_at: string
          data_compra: string
          empresa_id: string | null
          fornecedor_id: string | null
          id: string
          numero_nota: string | null
          observacoes: string | null
          produto_id: string
          quantidade: number
          valor_compra: number
        }
        Insert: {
          created_at?: string
          data_compra?: string
          empresa_id?: string | null
          fornecedor_id?: string | null
          id?: string
          numero_nota?: string | null
          observacoes?: string | null
          produto_id: string
          quantidade?: number
          valor_compra?: number
        }
        Update: {
          created_at?: string
          data_compra?: string
          empresa_id?: string | null
          fornecedor_id?: string | null
          id?: string
          numero_nota?: string | null
          observacoes?: string | null
          produto_id?: string
          quantidade?: number
          valor_compra?: number
        }
        Relationships: [
          {
            foreignKeyName: "entradas_estoque_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_estoque_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entradas_estoque_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedores: {
        Row: {
          categoria: string | null
          cidade: string | null
          contato: string | null
          created_at: string
          email: string | null
          empresa_id: string | null
          id: string
          nome: string
          telefone: string | null
          updated_at: string
        }
        Insert: {
          categoria?: string | null
          cidade?: string | null
          contato?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id?: string
          nome: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          categoria?: string | null
          cidade?: string | null
          contato?: string | null
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedores_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      licencas: {
        Row: {
          ativada: boolean
          ativada_em: string | null
          chave: string
          cliente_email: string | null
          cliente_nome: string
          created_at: string
          hostname: string | null
          id: string
          machine_id: string | null
          manutencao_valida_ate: string | null
          max_usuarios: number | null
          observacoes: string | null
          revogada: boolean
          revogada_em: string | null
          tipo_licenca: string
          updated_at: string
          validade: string
        }
        Insert: {
          ativada?: boolean
          ativada_em?: string | null
          chave: string
          cliente_email?: string | null
          cliente_nome: string
          created_at?: string
          hostname?: string | null
          id?: string
          machine_id?: string | null
          manutencao_valida_ate?: string | null
          max_usuarios?: number | null
          observacoes?: string | null
          revogada?: boolean
          revogada_em?: string | null
          tipo_licenca?: string
          updated_at?: string
          validade: string
        }
        Update: {
          ativada?: boolean
          ativada_em?: string | null
          chave?: string
          cliente_email?: string | null
          cliente_nome?: string
          created_at?: string
          hostname?: string | null
          id?: string
          machine_id?: string | null
          manutencao_valida_ate?: string | null
          max_usuarios?: number | null
          observacoes?: string | null
          revogada?: boolean
          revogada_em?: string | null
          tipo_licenca?: string
          updated_at?: string
          validade?: string
        }
        Relationships: []
      }
      movimentacoes_financeiras: {
        Row: {
          categoria: string
          cliente_id: string | null
          created_at: string
          data: string
          data_pagamento: string | null
          data_vencimento: string | null
          descricao: string
          empresa_id: string | null
          forma_pagamento: string | null
          fornecedor_id: string | null
          id: string
          origem: string
          referencia_id: string | null
          referencia_tipo: string | null
          status: string
          tipo: string
          valor: number
        }
        Insert: {
          categoria?: string
          cliente_id?: string | null
          created_at?: string
          data?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string
          empresa_id?: string | null
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          id?: string
          origem?: string
          referencia_id?: string | null
          referencia_tipo?: string | null
          status?: string
          tipo: string
          valor?: number
        }
        Update: {
          categoria?: string
          cliente_id?: string | null
          created_at?: string
          data?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string
          empresa_id?: string | null
          forma_pagamento?: string | null
          fornecedor_id?: string | null
          id?: string
          origem?: string
          referencia_id?: string | null
          referencia_tipo?: string | null
          status?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_financeiras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_financeiras_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_financeiras_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      ordens_servico: {
        Row: {
          acessorios: string | null
          cliente_id: string | null
          cliente_nome: string
          cliente_telefone: string | null
          created_at: string
          data_conclusao: string | null
          data_entrada: string
          data_pagamento: string | null
          defeito: string
          desconto_tipo: string | null
          desconto_valor: number | null
          diagnostico: string | null
          empresa_id: string | null
          equipamento: string
          faturado: boolean
          forma_pagamento: string | null
          id: string
          marca: string | null
          modelo: string | null
          numero: string
          numero_serie: string | null
          observacoes: string | null
          orcamento_respondido_em: string | null
          orcamento_status: string | null
          previsao: string | null
          senha_equipamento: string | null
          status: string
          tecnico: string | null
          termo_garantia: string | null
          updated_at: string
          valor: number | null
        }
        Insert: {
          acessorios?: string | null
          cliente_id?: string | null
          cliente_nome: string
          cliente_telefone?: string | null
          created_at?: string
          data_conclusao?: string | null
          data_entrada?: string
          data_pagamento?: string | null
          defeito: string
          desconto_tipo?: string | null
          desconto_valor?: number | null
          diagnostico?: string | null
          empresa_id?: string | null
          equipamento: string
          faturado?: boolean
          forma_pagamento?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          numero: string
          numero_serie?: string | null
          observacoes?: string | null
          orcamento_respondido_em?: string | null
          orcamento_status?: string | null
          previsao?: string | null
          senha_equipamento?: string | null
          status?: string
          tecnico?: string | null
          termo_garantia?: string | null
          updated_at?: string
          valor?: number | null
        }
        Update: {
          acessorios?: string | null
          cliente_id?: string | null
          cliente_nome?: string
          cliente_telefone?: string | null
          created_at?: string
          data_conclusao?: string | null
          data_entrada?: string
          data_pagamento?: string | null
          defeito?: string
          desconto_tipo?: string | null
          desconto_valor?: number | null
          diagnostico?: string | null
          empresa_id?: string | null
          equipamento?: string
          faturado?: boolean
          forma_pagamento?: string | null
          id?: string
          marca?: string | null
          modelo?: string | null
          numero?: string
          numero_serie?: string | null
          observacoes?: string | null
          orcamento_respondido_em?: string | null
          orcamento_status?: string | null
          previsao?: string | null
          senha_equipamento?: string | null
          status?: string
          tecnico?: string | null
          termo_garantia?: string | null
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      os_notificacoes: {
        Row: {
          canal: string
          created_at: string
          destinatario: string | null
          empresa_id: string
          id: string
          mensagem: string | null
          ordem_id: string
          status: string
        }
        Insert: {
          canal: string
          created_at?: string
          destinatario?: string | null
          empresa_id: string
          id?: string
          mensagem?: string | null
          ordem_id: string
          status?: string
        }
        Update: {
          canal?: string
          created_at?: string
          destinatario?: string | null
          empresa_id?: string
          id?: string
          mensagem?: string | null
          ordem_id?: string
          status?: string
        }
        Relationships: []
      }
      os_produtos: {
        Row: {
          id: string
          nome: string
          ordem_id: string
          preco_unitario: number | null
          produto_id: string | null
          quantidade: number | null
        }
        Insert: {
          id?: string
          nome: string
          ordem_id: string
          preco_unitario?: number | null
          produto_id?: string | null
          quantidade?: number | null
        }
        Update: {
          id?: string
          nome?: string
          ordem_id?: string
          preco_unitario?: number | null
          produto_id?: string | null
          quantidade?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "os_produtos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      os_servicos: {
        Row: {
          id: string
          nome: string
          ordem_id: string
          preco: number | null
          servico_id: string | null
        }
        Insert: {
          id?: string
          nome: string
          ordem_id: string
          preco?: number | null
          servico_id?: string | null
        }
        Update: {
          id?: string
          nome?: string
          ordem_id?: string
          preco?: number | null
          servico_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "os_servicos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_servicos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "servicos"
            referencedColumns: ["id"]
          },
        ]
      }
      planos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          max_clientes: number | null
          max_ordens_mes: number | null
          max_usuarios: number | null
          nome: string
          preco: number
          recursos: Json | null
          slug: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          max_clientes?: number | null
          max_ordens_mes?: number | null
          max_usuarios?: number | null
          nome: string
          preco?: number
          recursos?: Json | null
          slug: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          max_clientes?: number | null
          max_ordens_mes?: number | null
          max_usuarios?: number | null
          nome?: string
          preco?: number
          recursos?: Json | null
          slug?: string
        }
        Relationships: []
      }
      produtos: {
        Row: {
          categoria: string | null
          codigo: string | null
          created_at: string
          empresa_id: string | null
          estoque: number | null
          estoque_minimo: number | null
          id: string
          nome: string
          preco_custo: number | null
          preco_venda: number | null
          updated_at: string
        }
        Insert: {
          categoria?: string | null
          codigo?: string | null
          created_at?: string
          empresa_id?: string | null
          estoque?: number | null
          estoque_minimo?: number | null
          id?: string
          nome: string
          preco_custo?: number | null
          preco_venda?: number | null
          updated_at?: string
        }
        Update: {
          categoria?: string | null
          codigo?: string | null
          created_at?: string
          empresa_id?: string | null
          estoque?: number | null
          estoque_minimo?: number | null
          id?: string
          nome?: string
          preco_custo?: number | null
          preco_venda?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          empresa_id: string | null
          id: string
          nome: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id: string
          nome?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          empresa_id?: string | null
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos: {
        Row: {
          created_at: string
          descricao: string | null
          duracao: string | null
          empresa_id: string | null
          id: string
          nome: string
          preco: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          descricao?: string | null
          duracao?: string | null
          empresa_id?: string | null
          id?: string
          nome: string
          preco?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          duracao?: string | null
          empresa_id?: string | null
          id?: string
          nome?: string
          preco?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "servicos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          user_id: string
          value: Json
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          user_id: string
          value?: Json
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          user_id?: string
          value?: Json
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      venda_itens: {
        Row: {
          id: string
          nome: string
          preco_unitario: number
          produto_id: string | null
          quantidade: number
          venda_id: string
        }
        Insert: {
          id?: string
          nome: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          venda_id: string
        }
        Update: {
          id?: string
          nome?: string
          preco_unitario?: number
          produto_id?: string | null
          quantidade?: number
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "venda_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venda_itens_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
        ]
      }
      vendas: {
        Row: {
          cliente_id: string | null
          cliente_nome: string
          created_at: string
          empresa_id: string | null
          id: string
          numero: string
          pagamento: string | null
          status: string
          status_entrega: string
          total: number
          updated_at: string
        }
        Insert: {
          cliente_id?: string | null
          cliente_nome: string
          created_at?: string
          empresa_id?: string | null
          id?: string
          numero: string
          pagamento?: string | null
          status?: string
          status_entrega?: string
          total?: number
          updated_at?: string
        }
        Update: {
          cliente_id?: string | null
          cliente_nome?: string
          created_at?: string
          empresa_id?: string | null
          id?: string
          numero?: string
          pagamento?: string | null
          status?: string
          status_entrega?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresa"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_os_publica: { Args: { p_numero: string }; Returns: Json }
      get_user_empresa_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      ordem_belongs_to_user_empresa: {
        Args: { _ordem_id: string }
        Returns: boolean
      }
      register_empresa:
        | {
            Args: {
              _cnpj?: string
              _nome_empresa: string
              _plano_slug?: string
              _telefone?: string
              _user_email: string
              _user_id: string
              _user_nome: string
            }
            Returns: string
          }
        | {
            Args: {
              _cnpj?: string
              _nome_empresa: string
              _plano_slug?: string
              _telefone?: string
              _tipo_empresa?: string
              _user_email: string
              _user_id: string
              _user_nome: string
            }
            Returns: string
          }
      registrar_audit_log: {
        Args: {
          _acao: string
          _campos_alterados?: string[]
          _dados_anteriores?: Json
          _dados_novos?: Json
          _empresa_id: string
          _registro_id: string
          _tabela: string
        }
        Returns: string
      }
      responder_orcamento: {
        Args: { p_aprovado: boolean; p_numero: string }
        Returns: boolean
      }
      validar_licenca_publica: {
        Args: { p_chave: string; p_hostname: string; p_machine_id: string }
        Returns: Json
      }
      venda_belongs_to_user_empresa: {
        Args: { _venda_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "tecnico" | "atendente"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "admin", "tecnico", "atendente"],
    },
  },
} as const
