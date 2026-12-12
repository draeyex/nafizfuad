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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      about_blocks: {
        Row: {
          content: string
          created_at: string
          font_family: string
          font_size: string
          font_weight: string
          id: string
          italic: boolean
          kind: string
          letter_spacing: string
          line_height: string
          link: string
          margin_bottom: string
          position: number
          text_align: string
          text_color: string
          underline: boolean
          uppercase: boolean
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          font_family?: string
          font_size?: string
          font_weight?: string
          id?: string
          italic?: boolean
          kind?: string
          letter_spacing?: string
          line_height?: string
          link?: string
          margin_bottom?: string
          position?: number
          text_align?: string
          text_color?: string
          underline?: boolean
          uppercase?: boolean
        }
        Update: {
          content?: string
          created_at?: string
          font_family?: string
          font_size?: string
          font_weight?: string
          id?: string
          italic?: boolean
          kind?: string
          letter_spacing?: string
          line_height?: string
          link?: string
          margin_bottom?: string
          position?: number
          text_align?: string
          text_color?: string
          underline?: boolean
          uppercase?: boolean
        }
        Relationships: []
      }
      about_section: {
        Row: {
          id: string
          image_alt: string
          image_grayscale: boolean
          image_public_id: string | null
          image_url: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_alt?: string
          image_grayscale?: boolean
          image_public_id?: string | null
          image_url?: string
          updated_at?: string
        }
        Update: {
          id?: string
          image_alt?: string
          image_grayscale?: boolean
          image_public_id?: string | null
          image_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      awards: {
        Row: {
          created_at: string
          description: string
          gallery: Json | null
          id: string
          image_public_id: string | null
          image_url: string | null
          organization: string
          position: number | null
          slug: string
          title: string
          year: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          gallery?: Json | null
          id?: string
          image_public_id?: string | null
          image_url?: string | null
          organization?: string
          position?: number | null
          slug: string
          title: string
          year?: string
        }
        Update: {
          created_at?: string
          description?: string
          gallery?: Json | null
          id?: string
          image_public_id?: string | null
          image_url?: string | null
          organization?: string
          position?: number | null
          slug?: string
          title?: string
          year?: string
        }
        Relationships: []
      }
      builder_components: {
        Row: {
          created_at: string
          id: string
          name: string
          node: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          node?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          node?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
        }
        Relationships: []
      }
      doc_categories: {
        Row: {
          created_at: string
          id: string
          position: number
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          position?: number
          slug: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          slug?: string
          title?: string
        }
        Relationships: []
      }
      doc_pages: {
        Row: {
          category_id: string | null
          content: string
          created_at: string
          id: string
          position: number
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          content?: string
          created_at?: string
          id?: string
          position?: number
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          content?: string
          created_at?: string
          id?: string
          position?: number
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doc_pages_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "doc_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      nav_links: {
        Row: {
          created_at: string
          href: string
          id: string
          label: string
          position: number
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          href: string
          id?: string
          label: string
          position?: number
          updated_at?: string
          visible?: boolean
        }
        Update: {
          created_at?: string
          href?: string
          id?: string
          label?: string
          position?: number
          updated_at?: string
          visible?: boolean
        }
        Relationships: []
      }
      page_section_drafts: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          live_section_id: string | null
          page_id: string
          position: number
          section_type: string
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          live_section_id?: string | null
          page_id: string
          position?: number
          section_type: string
          updated_at?: string
          visible?: boolean
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          live_section_id?: string | null
          page_id?: string
          position?: number
          section_type?: string
          updated_at?: string
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "page_section_drafts_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      page_sections: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          page_id: string
          position: number
          section_type: string
          updated_at: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          page_id: string
          position?: number
          section_type: string
          updated_at?: string
          visible?: boolean
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          page_id?: string
          position?: number
          section_type?: string
          updated_at?: string
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "page_sections_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      page_versions: {
        Row: {
          created_at: string
          id: string
          label: string
          page_id: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label?: string
          page_id: string
          snapshot?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          page_id?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "page_versions_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      page_views: {
        Row: {
          country: string | null
          created_at: string
          device: string | null
          id: number
          path: string
          referrer: string | null
          session_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          device?: string | null
          id?: number
          path: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          device?: string | null
          id?: number
          path?: string
          referrer?: string | null
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      pages: {
        Row: {
          created_at: string
          id: string
          position: number
          published: boolean
          seo_description: string | null
          slug: string
          system: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          position?: number
          published?: boolean
          seo_description?: string | null
          slug: string
          system?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          published?: boolean
          seo_description?: string | null
          slug?: string
          system?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      photography: {
        Row: {
          camera: string
          created_at: string
          description: string
          gallery: NonNullable<Json>
          id: string
          image_public_id: string | null
          image_url: string | null
          location: string
          position: number | null
          slug: string
          title: string
          year: string
        }
        ComputedFields: never
        Insert: {
          camera?: string
          created_at?: string
          description?: string
          gallery?: NonNullable<Json>
          id?: string
          image_public_id?: string | null
          image_url?: string | null
          location?: string
          position?: number | null
          slug: string
          title: string
          year?: string
        }
        Update: {
          camera?: string
          created_at?: string
          description?: string
          gallery?: NonNullable<Json>
          id?: string
          image_public_id?: string | null
          image_url?: string | null
          location?: string
          position?: number | null
          slug?: string
          title?: string
          year?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          category: string
          created_at: string
          credits: Json | null
          description: string
          gallery: Json | null
          id: string
          image_public_id: string | null
          image_url: string | null
          location: string
          long_description: string | null
          position: number | null
          size: string | null
          slug: string
          status: string | null
          title: string
          year: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          credits?: Json | null
          description?: string
          gallery?: Json | null
          id?: string
          image_public_id?: string | null
          image_url?: string | null
          location?: string
          long_description?: string | null
          position?: number | null
          size?: string | null
          slug: string
          status?: string | null
          title: string
          year?: string
        }
        Update: {
          category?: string
          created_at?: string
          credits?: Json | null
          description?: string
          gallery?: Json | null
          id?: string
          image_public_id?: string | null
          image_url?: string | null
          location?: string
          long_description?: string | null
          position?: number | null
          size?: string | null
          slug?: string
          status?: string | null
          title?: string
          year?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_permissions: {
        Row: {
          created_at: string
          id: string
          permission: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permission: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          permission?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      videos: {
        Row: {
          created_at: string
          description: string | null
          featured: boolean
          id: string
          position: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          youtube_id: string
          youtube_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          position?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          youtube_id: string
          youtube_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          position?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          youtube_id?: string
          youtube_url?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_permission: {
        Args: { _perm: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
