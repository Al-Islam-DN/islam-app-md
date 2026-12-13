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
      beta_grants: {
        Row: {
          created_at: string
          email: string
          id: string
          tier: Database["public"]["Enums"]["plan_tier"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          tier?: Database["public"]["Enums"]["plan_tier"]
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          tier?: Database["public"]["Enums"]["plan_tier"]
        }
        Relationships: []
      }
      masjid_employee_requests: {
        Row: {
          created_at: string
          id: string
          masjid_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          masjid_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          masjid_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "masjid_employee_requests_masjid_id_fkey"
            columns: ["masjid_id"]
            isOneToOne: false
            referencedRelation: "masjids"
            referencedColumns: ["id"]
          },
        ]
      }
      masjid_employees: {
        Row: {
          id: string
          masjid_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          masjid_id: string
          user_id: string
        }
        Update: {
          id?: string
          masjid_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "masjid_employees_masjid_id_fkey"
            columns: ["masjid_id"]
            isOneToOne: false
            referencedRelation: "masjids"
            referencedColumns: ["id"]
          },
        ]
      }
      masjid_events: {
        Row: {
          created_at: string
          id: string
          masjid_id: string
          title: string
          when_text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          masjid_id: string
          title: string
          when_text: string
        }
        Update: {
          created_at?: string
          id?: string
          masjid_id?: string
          title?: string
          when_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "masjid_events_masjid_id_fkey"
            columns: ["masjid_id"]
            isOneToOne: false
            referencedRelation: "masjids"
            referencedColumns: ["id"]
          },
        ]
      }
      masjids: {
        Row: {
          address: string | null
          area: string
          contact: string | null
          custom_button_label: string | null
          custom_button_url: string | null
          donation_url: string | null
          jumuah_time: string | null
          latitude: number | null
          longitude: number | null
          created_at: string
          description: string | null
          event: string | null
          id: string
          image_url: string | null
          iqamah: NonNullable<Json>
          name: string
          status: string
          submitted_by: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          area: string
          contact?: string | null
          custom_button_label?: string | null
          custom_button_url?: string | null
          donation_url?: string | null
          jumuah_time?: string | null
          latitude?: number | null
          longitude?: number | null
          created_at?: string
          description?: string | null
          event?: string | null
          id?: string
          image_url?: string | null
          iqamah?: NonNullable<Json>
          name: string
          status?: string
          submitted_by?: string
          video_url?: string | null
        }
        Update: {
          address?: string | null
          area?: string
          contact?: string | null
          custom_button_label?: string | null
          custom_button_url?: string | null
          donation_url?: string | null
          jumuah_time?: string | null
          latitude?: number | null
          longitude?: number | null
          created_at?: string
          description?: string | null
          event?: string | null
          id?: string
          image_url?: string | null
          iqamah?: NonNullable<Json>
          name?: string
          status?: string
          submitted_by?: string
          video_url?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          phone: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          phone?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          username?: string | null
        }
        Relationships: []
      }
      push_devices: {
        Row: {
          id: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_queue: {
        Row: {
          attempts: number
          body: string
          claimed_at: string | null
          dedupe_key: string
          device_id: string
          due_at: string
          id: string
          kind: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body: string
          claimed_at?: string | null
          dedupe_key: string
          device_id: string
          due_at: string
          id?: string
          kind: string
          status?: string
          title: string
        }
        Update: {
          attempts?: number
          body?: string
          claimed_at?: string | null
          dedupe_key?: string
          device_id?: string
          due_at?: string
          id?: string
          kind?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_queue_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "push_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          current_period_end: string | null
          id: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          tier: Database["public"]["Enums"]["plan_tier"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_period_end?: string | null
          id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
          user_id: string
        }
        Update: {
          current_period_end?: string | null
          id?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tier?: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_push_batch: {
        Args: Record<PropertyKey, never>
        Returns: {
          attempts: number
          body: string
          claimed_at: string | null
          dedupe_key: string
          device_id: string
          due_at: string
          id: string
          kind: string
          status: string
          title: string
        }[]
        SetofOptions: {
          from: "*"
          to: "push_queue"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_my_tier: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_masjid_employee: { Args: { _masjid: string }; Returns: boolean }
      review_masjid_employee_request: {
        Args: { _approve: boolean; _id: string }
        Returns: string
      }
      sync_prayer_push: {
        Args: { _device: string; _items: Json }
        Returns: undefined
      }
      update_masjid_timings: {
        Args: { _id: string; _timings: Json }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "staff"
      plan_tier: "basic" | "nitro"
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
      app_role: ["staff"],
      plan_tier: ["basic", "nitro"],
    },
  },
} as const
