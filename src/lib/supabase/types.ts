export type UserRole = "USER" | "ADMIN";
export type PaymentStatus = "ACTIVE" | "REVERSED";
export type ThemePreference = "light" | "dark" | "system";

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  must_change_password: boolean;
  onboarding_completed: boolean;
  theme_preference: ThemePreference;
  created_at: string;
  updated_at: string;
};

export type HourlyRate = {
  id: string;
  user_id: string;
  amount_cents: number;
  effective_from: string;
  created_at: string;
};

export type OvertimeEntry = {
  id: string;
  user_id: string;
  work_date: string;
  start_at: string;
  end_at: string;
  duration_minutes: number;
  reason: string;
  hourly_rate_id: string | null;
  hourly_rate_snapshot_cents: number;
  amount_cents: number;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Payment = {
  id: string;
  user_id: string;
  payment_date: string;
  total_amount_cents: number;
  total_duration_minutes: number;
  notes: string | null;
  status: PaymentStatus;
  idempotency_key: string | null;
  created_at: string;
  reversed_at: string | null;
  reversal_reason: string | null;
};

export type PaymentEntry = {
  id: string;
  user_id: string;
  payment_id: string;
  overtime_entry_id: string;
  amount_snapshot_cents: number;
  duration_snapshot_minutes: number;
  created_at: string;
  released_at: string | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & {
          id: string;
          username: string;
          full_name: string;
        };
        Update: Partial<Profile>;
        Relationships: [];
      };
      hourly_rates: {
        Row: HourlyRate;
        Insert: Omit<HourlyRate, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<HourlyRate>;
        Relationships: [];
      };
      overtime_entries: {
        Row: OvertimeEntry;
        Insert: Omit<
          OvertimeEntry,
          "id" | "created_at" | "updated_at" | "deleted_at"
        > & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: Partial<OvertimeEntry>;
        Relationships: [];
      };
      payments: {
        Row: Payment;
        Insert: Omit<Payment, "id" | "created_at" | "reversed_at" | "reversal_reason"> & {
          id?: string;
          created_at?: string;
          reversed_at?: string | null;
          reversal_reason?: string | null;
        };
        Update: Partial<Payment>;
        Relationships: [];
      };
      payment_entries: {
        Row: PaymentEntry;
        Insert: Omit<PaymentEntry, "id" | "created_at" | "released_at"> & {
          id?: string;
          created_at?: string;
          released_at?: string | null;
        };
        Update: Partial<PaymentEntry>;
        Relationships: [];
      };
      personal_audit_logs: {
        Row: {
          id: string;
          user_id: string;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<{
          action: string;
          metadata: Record<string, unknown>;
        }>;
        Relationships: [];
      };
      admin_audit_logs: {
        Row: {
          id: string;
          actor_user_id: string;
          target_user_id: string | null;
          action: string;
          metadata: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_user_id: string;
          target_user_id?: string | null;
          action: string;
          metadata?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Partial<{
          action: string;
          metadata: Record<string, unknown>;
        }>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      complete_password_change: {
        Args: Record<string, never>;
        Returns: Profile;
      };
      create_overtime_entry: {
        Args: {
          p_work_date: string;
          p_start_at: string;
          p_end_at: string;
          p_reason: string;
          p_idempotency_key?: string;
        };
        Returns: OvertimeEntry;
      };
      update_overtime_entry: {
        Args: {
          p_id: string;
          p_work_date: string;
          p_start_at: string;
          p_end_at: string;
          p_reason: string;
        };
        Returns: OvertimeEntry;
      };
      soft_delete_overtime_entry: {
        Args: { p_id: string };
        Returns: OvertimeEntry;
      };
      create_payment_for_entries: {
        Args: {
          p_entry_ids: string[];
          p_payment_date: string;
          p_notes?: string;
          p_idempotency_key?: string;
        };
        Returns: Payment;
      };
      reverse_payment: {
        Args: {
          p_payment_id: string;
          p_reason: string;
        };
        Returns: Payment;
      };
      admin_set_user_active: {
        Args: {
          p_user_id: string;
          p_is_active: boolean;
        };
        Returns: Profile;
      };
      admin_set_user_role: {
        Args: {
          p_user_id: string;
          p_role: UserRole;
        };
        Returns: Profile;
      };
      admin_update_full_name: {
        Args: {
          p_user_id: string;
          p_full_name: string;
        };
        Returns: Profile;
      };
      admin_force_password_change: {
        Args: { p_user_id: string };
        Returns: Profile;
      };
    };
    Enums: {
      user_role: UserRole;
      payment_status: PaymentStatus;
      theme_preference: ThemePreference;
    };
    CompositeTypes: Record<string, never>;
  };
};
