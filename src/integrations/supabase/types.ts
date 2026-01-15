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
      politician_sources: {
        Row: {
          created_at: string
          id: string
          platform: Database["public"]["Enums"]["platform_type"]
          politician_id: string
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          platform: Database["public"]["Enums"]["platform_type"]
          politician_id: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: Database["public"]["Enums"]["platform_type"]
          politician_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "politician_sources_politician_id_fkey"
            columns: ["politician_id"]
            isOneToOne: false
            referencedRelation: "politicians"
            referencedColumns: ["id"]
          },
        ]
      }
      politicians: {
        Row: {
          id: string
          user_id: string
          nombre: string
          imagen_url: string | null
          imagen_portada_url: string | null
          biografia: string | null
          google_trends_nombre: string | null
          created_at: string
          pais: string | null
          cargo: string | null
          partido: string | null
          nivel_gobierno: string | null
          es_oficialismo: boolean | null
          anio_eleccion: number | null
          idioma_principal: string | null
          google_trends_region: string | null
          activo: boolean | null
        }
        Insert: {
          id?: string
          user_id: string
          nombre: string
          imagen_url?: string | null
          imagen_portada_url?: string | null
          biografia?: string | null
          google_trends_nombre?: string | null
          created_at?: string
          pais?: string | null
          cargo?: string | null
          partido?: string | null
          nivel_gobierno?: string | null
          es_oficialismo?: boolean | null
          anio_eleccion?: number | null
          idioma_principal?: string | null
          google_trends_region?: string | null
          activo?: boolean | null
        }
        Update: {
          id?: string
          user_id?: string
          nombre?: string
          imagen_url?: string | null
          imagen_portada_url?: string | null
          biografia?: string | null
          google_trends_nombre?: string | null
          created_at?: string
          pais?: string | null
          cargo?: string | null
          partido?: string | null
          nivel_gobierno?: string | null
          es_oficialismo?: boolean | null
          anio_eleccion?: number | null
          idioma_principal?: string | null
          google_trends_region?: string | null
          activo?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "politicians_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments_raw: {
        Row: {
          created_at: string
          date: string
          feeling: Database["public"]["Enums"]["feeling_type"] | null
          id: string
          platform: Database["public"]["Enums"]["platform_type"]
          politician_id: string
          sentiment: Database["public"]["Enums"]["sentiment_type"] | null
          source_url: string | null
          text: string
        }
        Insert: {
          created_at?: string
          date?: string
          feeling?: Database["public"]["Enums"]["feeling_type"] | null
          id?: string
          platform: Database["public"]["Enums"]["platform_type"]
          politician_id: string
          sentiment?: Database["public"]["Enums"]["sentiment_type"] | null
          source_url?: string | null
          text: string
        }
        Update: {
          created_at?: string
          date?: string
          feeling?: Database["public"]["Enums"]["feeling_type"] | null
          id?: string
          platform?: Database["public"]["Enums"]["platform_type"]
          politician_id?: string
          sentiment?: Database["public"]["Enums"]["sentiment_type"] | null
          source_url?: string | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_raw_politician_id_fkey"
            columns: ["politician_id"]
            isOneToOne: false
            referencedRelation: "politicians"
            referencedColumns: ["id"]
          },
        ]
      }
      metrics_snapshots: {
        Row: {
          created_at: string
          date: string
          id: string
          metric_type: Database["public"]["Enums"]["metric_type"]
          platform: Database["public"]["Enums"]["platform_type"]
          politician_id: string
          value: number
        }
        Insert: {
          created_at?: string
          date?: string
          id?: string
          metric_type: Database["public"]["Enums"]["metric_type"]
          platform: Database["public"]["Enums"]["platform_type"]
          politician_id: string
          value?: number
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          metric_type?: Database["public"]["Enums"]["metric_type"]
          platform?: Database["public"]["Enums"]["platform_type"]
          politician_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "metrics_snapshots_politician_id_fkey"
            columns: ["politician_id"]
            isOneToOne: false
            referencedRelation: "politicians"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      feeling_type: "nostalgia" | "hype" | "decepcion" | "neutral"
      metric_type: "subscribers" | "listeners" | "views" | "followers"
      platform_type: "youtube" | "instagram" | "facebook"
      sentiment_type: "positivo" | "negativo" | "neutral"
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
      feeling_type: ["nostalgia", "hype", "decepcion", "neutral"],
      metric_type: ["subscribers", "listeners", "views", "followers"],
      platform_type: ["youtube", "instagram", "facebook"],
      sentiment_type: ["positivo", "negativo", "neutral"],
    },
  },
} as const
