
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1'
  }
  "public": {
          Tables: {
            "card_item_secrets": {
                  Row: {
                    "author_id": string,"card_id": string,"item_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"card_id": string,"item_id": string,"title": string
                  }
                  Update: {
                    "author_id"?: string,"card_id"?: string,"item_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_item_secrets_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "card_item_secrets_item_id_fkey"
      columns: ["item_id"]
isOneToOne: true
      referencedRelation: "card_items"
      referencedColumns: ["id"]
    }
                  ]
                },"card_items": {
                  Row: {
                    "author_id": string,"card_id": string,"created_at": string,"id": string,"kind": string,"position": number,"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"card_id": string,"created_at"?: string,"id"?: string,"kind"?: string,"position": number,"title"?: string | null
                  }
                  Update: {
                    "author_id"?: string,"card_id"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"position"?: number,"title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_items_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "cards"
      referencedColumns: ["id"]
    }
                  ]
                },"card_members": {
                  Row: {
                    "card_id": string,"color": string,"display_name": string,"joined_at": string,"role": string,"seat": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"color"?: string,"display_name"?: string,"joined_at"?: string,"role"?: string,"seat": number,"user_id": string
                  }
                  Update: {
                    "card_id"?: string,"color"?: string,"display_name"?: string,"joined_at"?: string,"role"?: string,"seat"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "card_members_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "cards"
      referencedColumns: ["id"]
    }
                  ]
                },"cards": {
                  Row: {
                    "archived": boolean,"center_label": string,"color": string,"completion_rule": string,"created_at": string,"id": string,"kind": string,"max_members": number,"opens_on": string | null,"owner_id": string,"owner_role": string,"reward": string,"slots": number,"stamp": string,"starts_on": string | null,"theme": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"center_label"?: string,"color"?: string,"completion_rule": string,"created_at"?: string,"id"?: string,"kind": string,"max_members"?: number,"opens_on"?: string | null,"owner_id": string,"owner_role"?: string,"reward"?: string,"slots": number,"stamp"?: string,"starts_on"?: string | null,"theme"?: string,"title": string
                  }
                  Update: {
                    "archived"?: boolean,"center_label"?: string,"color"?: string,"completion_rule"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"max_members"?: number,"opens_on"?: string | null,"owner_id"?: string,"owner_role"?: string,"reward"?: string,"slots"?: number,"stamp"?: string,"starts_on"?: string | null,"theme"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"device_tokens": {
                  Row: {
                    "device_id": string,"platform": string,"sandbox": boolean,"token": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "device_id": string,"platform": string,"sandbox"?: boolean,"token": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "device_id"?: string,"platform"?: string,"sandbox"?: boolean,"token"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"entitlements": {
                  Row: {
                    "packs": (string)[],"plus": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "packs"?: (string)[],"plus"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "packs"?: (string)[],"plus"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invites": {
                  Row: {
                    "card_id": string,"code": string,"created_at": string,"created_by": string,"expires_at": string,"uses_left": number
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"code": string,"created_at"?: string,"created_by": string,"expires_at"?: string,"uses_left"?: number
                  }
                  Update: {
                    "card_id"?: string,"code"?: string,"created_at"?: string,"created_by"?: string,"expires_at"?: string,"uses_left"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "invites_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "cards"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "color": string,"created_at": string,"display_name": string,"id": string,"locale": string,"notify_partner": boolean,"notify_turn": boolean,"quiet_hours": boolean,"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"created_at"?: string,"display_name"?: string,"id": string,"locale"?: string,"notify_partner"?: boolean,"notify_turn"?: boolean,"quiet_hours"?: boolean,"timezone"?: string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"display_name"?: string,"id"?: string,"locale"?: string,"notify_partner"?: boolean,"notify_turn"?: boolean,"quiet_hours"?: boolean,"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"punches": {
                  Row: {
                    "card_id": string,"created_at": string,"note": string,"period": string,"slot": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"created_at"?: string,"note"?: string,"period"?: string,"slot": number,"user_id": string
                  }
                  Update: {
                    "card_id"?: string,"created_at"?: string,"note"?: string,"period"?: string,"slot"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "punches_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "cards"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards": {
                  Row: {
                    "author_id": string,"body": string,"card_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"card_id": string,"updated_at"?: string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"card_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "cards"
      referencedColumns: ["id"]
    }
                  ]
                },"seasons": {
                  Row: {
                    "days": number | null,"feature_from": string,"feature_to": string,"first_day": string | null,"id": number,"iftar_disabled_countries": (string)[],"pack": string,"regions": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "days"?: number | null,"feature_from": string,"feature_to": string,"first_day"?: string | null,"id"?: never,"iftar_disabled_countries"?: (string)[],"pack": string,"regions"?: (string)[]
                  }
                  Update: {
                    "days"?: number | null,"feature_from"?: string,"feature_to"?: string,"first_day"?: string | null,"id"?: never,"iftar_disabled_countries"?: (string)[],"pack"?: string,"regions"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "card_complete":
{ Args: { "p_card": string }; Returns: boolean
                           },
"card_unlocked":
{ Args: { "p_card": string }; Returns: boolean
                           },
"claim_notification":
{ Args: { "p_key": string }; Returns: boolean
                           },
"due_reminders":
{ Args: Record<PropertyKey, never>; Returns: {
              "card_id": string,"kind": string,"title": string,"user_id": string
            }[]
                           },
"hook_secret":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"invite_preview":
{ Args: { "p_code": string }; Returns: Json
                           },
"is_card_member":
{ Args: { "p_card": string }; Returns: boolean
                           },
"is_card_owner":
{ Args: { "p_card": string }; Returns: boolean
                           },
"join_card":
{ Args: { "p_code": string,"p_color"?: string,"p_name"?: string }; Returns: string
                           },
"prayer_cache_get":
{ Args: { "p_key": string,"p_max_age"?: string }; Returns: Json
                           },
"prayer_cache_put":
{ Args: { "p_key": string,"p_payload": Json }; Returns: undefined
                           },
"secret_revealed":
{ Args: { "p_item": string }; Returns: boolean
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
