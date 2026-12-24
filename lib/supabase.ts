import { createBrowserClient } from '@supabase/ssr'

export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export const getSupabaseClient = () => {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          company_name: string | null
          phone: string | null
          business_type: string | null
          onboarding_completed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          company_name?: string | null
          phone?: string | null
          business_type?: string | null
          onboarding_completed?: boolean
        }
        Update: {
          full_name?: string | null
          avatar_url?: string | null
          company_name?: string | null
          phone?: string | null
          business_type?: string | null
          onboarding_completed?: boolean
        }
      }
      leads: {
        Row: {
          id: string
          user_id: string
          name: string
          email: string | null
          phone: string | null
          source: string | null
          status: string
          score: number
          notes: string | null
          metadata: any
          created_at: string
          updated_at: string
        }
      }
      appointments: {
        Row: {
          id: string
          user_id: string
          lead_id: string | null
          title: string
          description: string | null
          appointment_type: string | null
          scheduled_at: string
          duration_minutes: number
          status: string
          reminder_sent: boolean
          notes: string | null
          created_at: string
          updated_at: string
        }
      }
      conversations: {
        Row: {
          id: string
          user_id: string
          lead_id: string | null
          channel: string
          status: string
          created_at: string
          updated_at: string
        }
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_type: string
          content: string
          metadata: any
          created_at: string
        }
      }
    }
  }
}
