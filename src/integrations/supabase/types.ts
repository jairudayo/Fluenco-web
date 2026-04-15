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
    PostgrestVersion: "14.5"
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
      cenarios: {
        Row: {
          ativo: boolean
          descricao: string | null
          id: string
          ordem: number
          slug: string
          titulo: string
        }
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
          conteudo: Json
          id: string
          ordem: number
          tipo: string
        }
        Insert: {
          cenario_id: string
          conteudo: Json
          id?: string
          ordem: number
          tipo: string
        }
        Update: {
          cenario_id?: string
          conteudo?: Json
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
      profiles: {
        Row: {
          criado_em: string
          francs: number
          id: string
          nome: string
          role: string
          streak: number
          turma_id: string | null
          ultimo_acesso: string | null
        }
        Insert: {
          criado_em?: string
          francs?: number
          id: string
          nome?: string
          role?: string
          streak?: number
          turma_id?: string | null
          ultimo_acesso?: string | null
        }
        Update: {
          criado_em?: string
          francs?: number
          id?: string
          nome?: string
          role?: string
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
          criado_em: string
          id: string
          idioma: string
          nome: string
          professor_id: string | null
        }
        Insert: {
          criado_em?: string
          id?: string
          idioma?: string
          nome: string
          professor_id?: string | null
        }
        Update: {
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: { Args: { _user_id: string }; Returns: string }
      get_user_turma: { Args: { _user_id: string }; Returns: string }
      incrementar_francs: {
        Args: { aluno_id: string; quantidade: number }
        Returns: undefined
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
    Enums: {},
  },
} as const
