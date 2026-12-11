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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      alternativas: {
        Row: {
          correta: boolean
          id: string
          questao_id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          correta?: boolean
          id?: string
          questao_id: string
          texto: string
        }
        Update: {
          correta?: boolean
          id?: string
          questao_id?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "alternativas_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "questoes"
            referencedColumns: ["id"]
          },
        ]
      }
      aluno_itens: {
        Row: {
          aluno_id: string
          ativo: boolean
          comprado_em: string
          id: string
          item_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          ativo?: boolean
          comprado_em?: string
          id?: string
          item_id: string
        }
        Update: {
          aluno_id?: string
          ativo?: boolean
          comprado_em?: string
          id?: string
          item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aluno_itens_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aluno_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "loja_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      atividades: {
        Row: {
          criado_em: string
          id: string
          prazo: string
          professor_id: string
          publicada: boolean
          titulo: string
          turma_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          prazo: string
          professor_id: string
          publicada?: boolean
          titulo: string
          turma_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          prazo?: string
          professor_id?: string
          publicada?: boolean
          titulo?: string
          turma_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "atividades_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "atividades_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          code: string
          created_at: string
          criteria_type: string
          description: string
          icon: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          criteria_type: string
          description: string
          icon: string
          id?: string
          title: string
        }
        Update: {
          code?: string
          created_at?: string
          criteria_type?: string
          description?: string
          icon?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      cenarios: {
        Row: {
          ativo: boolean
          descricao: string | null
          id: string
          ordem: number
          slug: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          descricao?: string | null
          id?: string
          ordem: number
          slug: string
          titulo: string
        }
        Update: {
          ativo?: boolean
          descricao?: string | null
          id?: string
          ordem?: number
          slug?: string
          titulo?: string
        }
        Relationships: []
      }
      entregas: {
        Row: {
          aluno_id: string
          atividade_id: string
          entregue_em: string | null
          id: string
          pontuacao_total: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atividade_id: string
          entregue_em?: string | null
          id?: string
          pontuacao_total?: number | null
          status?: string
        }
        Update: {
          aluno_id?: string
          atividade_id?: string
          entregue_em?: string | null
          id?: string
          pontuacao_total?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "entregas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "atividades"
            referencedColumns: ["id"]
          },
        ]
      }
      fases: {
        Row: {
          cenario_id: string
          conteudo: NonNullable<Json>
          id: string
          ordem: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cenario_id: string
          conteudo: NonNullable<Json>
          id?: string
          ordem: number
          tipo: string
        }
        Update: {
          cenario_id?: string
          conteudo?: NonNullable<Json>
          id?: string
          ordem?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "fases_cenario_id_fkey"
            columns: ["cenario_id"]
            isOneToOne: false
            referencedRelation: "cenarios"
            referencedColumns: ["id"]
          },
        ]
      }
      gabaritos_lacuna: {
        Row: {
          aceitar_sem_acento: boolean
          id: string
          questao_id: string
          resposta_correta: string
        }
        ComputedFields: never
        Insert: {
          aceitar_sem_acento?: boolean
          id?: string
          questao_id: string
          resposta_correta: string
        }
        Update: {
          aceitar_sem_acento?: boolean
          id?: string
          questao_id?: string
          resposta_correta?: string
        }
        Relationships: [
          {
            foreignKeyName: "gabaritos_lacuna_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "questoes"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          created_at: string
          id: string
          lesson_id: string
          phase_index: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id: string
          phase_index?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          id?: string
          lesson_id?: string
          phase_index?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      loja_itens: {
        Row: {
          ativo: boolean
          descricao: string | null
          id: string
          nome: string
          ordem: number
          preco: number
          preview: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          descricao?: string | null
          id?: string
          nome: string
          ordem: number
          preco: number
          preview: string
          tipo: string
        }
        Update: {
          ativo?: boolean
          descricao?: string | null
          id?: string
          nome?: string
          ordem?: number
          preco?: number
          preview?: string
          tipo?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_equipado: string
          criado_em: string
          current_level: string
          francs: number
          id: string
          moldura_equipada: string
          must_change_password: boolean
          nome: string
          protecoes_streak: number
          role: string
          status: string
          streak: number
          turma_id: string | null
          ultimo_acesso: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_equipado?: string
          criado_em?: string
          current_level?: string
          francs?: number
          id: string
          moldura_equipada?: string
          must_change_password?: boolean
          nome?: string
          protecoes_streak?: number
          role?: string
          status?: string
          streak?: number
          turma_id?: string | null
          ultimo_acesso?: string | null
        }
        Update: {
          avatar_equipado?: string
          criado_em?: string
          current_level?: string
          francs?: number
          id?: string
          moldura_equipada?: string
          must_change_password?: boolean
          nome?: string
          protecoes_streak?: number
          role?: string
          status?: string
          streak?: number
          turma_id?: string | null
          ultimo_acesso?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_profiles_turma"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      progresso_aluno: {
        Row: {
          aluno_id: string
          atualizado_em: string
          cenario_id: string
          concluido: boolean
          id: string
          ultima_fase_concluida: number
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          atualizado_em?: string
          cenario_id: string
          concluido?: boolean
          id?: string
          ultima_fase_concluida?: number
        }
        Update: {
          aluno_id?: string
          atualizado_em?: string
          cenario_id?: string
          concluido?: boolean
          id?: string
          ultima_fase_concluida?: number
        }
        Relationships: [
          {
            foreignKeyName: "progresso_aluno_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "progresso_aluno_cenario_id_fkey"
            columns: ["cenario_id"]
            isOneToOne: false
            referencedRelation: "cenarios"
            referencedColumns: ["id"]
          },
        ]
      }
      questoes: {
        Row: {
          atividade_id: string
          enunciado: string
          id: string
          ordem: number
          pontos: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          atividade_id: string
          enunciado: string
          id?: string
          ordem: number
          pontos?: number
          tipo: string
        }
        Update: {
          atividade_id?: string
          enunciado?: string
          id?: string
          ordem?: number
          pontos?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "questoes_atividade_id_fkey"
            columns: ["atividade_id"]
            isOneToOne: false
            referencedRelation: "atividades"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_semanal: {
        Row: {
          aluno_id: string
          id: string
          pontos: number
          posicao: number | null
          semana_inicio: string
          turma_id: string
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          id?: string
          pontos?: number
          posicao?: number | null
          semana_inicio: string
          turma_id: string
        }
        Update: {
          aluno_id?: string
          id?: string
          pontos?: number
          posicao?: number | null
          semana_inicio?: string
          turma_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ranking_semanal_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ranking_semanal_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      respostas: {
        Row: {
          correta: boolean | null
          entrega_id: string
          feedback_professor: string | null
          id: string
          pontos_obtidos: number
          questao_id: string
          respondido_em: string
          resposta_texto: string | null
        }
        ComputedFields: never
        Insert: {
          correta?: boolean | null
          entrega_id: string
          feedback_professor?: string | null
          id?: string
          pontos_obtidos?: number
          questao_id: string
          respondido_em?: string
          resposta_texto?: string | null
        }
        Update: {
          correta?: boolean | null
          entrega_id?: string
          feedback_professor?: string | null
          id?: string
          pontos_obtidos?: number
          questao_id?: string
          respondido_em?: string
          resposta_texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "respostas_entrega_id_fkey"
            columns: ["entrega_id"]
            isOneToOne: false
            referencedRelation: "entregas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "respostas_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "questoes"
            referencedColumns: ["id"]
          },
        ]
      }
      turmas: {
        Row: {
          base_level: string
          criado_em: string
          id: string
          idioma: string
          nome: string
          professor_id: string | null
        }
        ComputedFields: never
        Insert: {
          base_level?: string
          criado_em?: string
          id?: string
          idioma?: string
          nome: string
          professor_id?: string | null
        }
        Update: {
          base_level?: string
          criado_em?: string
          id?: string
          idioma?: string
          nome?: string
          professor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "turmas_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          id?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      alternativas_publicas: {
        Row: {
          id: string | null
          questao_id: string | null
          texto: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          questao_id?: string | null
          texto?: string | null
        }
        Update: {
          id?: string | null
          questao_id?: string | null
          texto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alternativas_questao_id_fkey"
            columns: ["questao_id"]
            isOneToOne: false
            referencedRelation: "questoes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_delete_professor: {
        Args: { p_professor_id: string }
        Returns: undefined
      }
      admin_get_professor_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          aluno_count: number
          professor_id: string
          turma_count: number
        }[]
      }
      atualizar_posicoes_ranking: {
        Args: { p_turma_id: string }
        Returns: undefined
      }
      award_badge: { Args: { p_code: string }; Returns: boolean }
      get_user_role: { Args: { _user_id: string }; Returns: string }
      get_user_turma: { Args: { _user_id: string }; Returns: string }
      incrementar_francs: {
        Args: { aluno_id: string; quantidade: number }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      registrar_pontos_ranking: {
        Args: { p_aluno_id: string; p_pontos: number; p_turma_id: string }
        Returns: undefined
      }
      subir_nivel_aluno: { Args: Record<PropertyKey, never>; Returns: string }
      submeter_atividade: {
        Args: { p_atividade_id: string; p_respostas: Json }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
