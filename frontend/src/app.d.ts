import type { Session, SupabaseClient, User } from '@supabase/supabase-js';

declare global {
	namespace App {
		interface Locals {
			supabase: SupabaseClient | null;
			supabaseConfigured: boolean;
			safeGetSession: () => Promise<{ session: Session | null; user: User | null }>;
			session: Session | null;
			user: User | null;
		}
		interface PageData {
			user: {
				id: string;
				email: string | null;
			} | null;
			supabaseConfigured: boolean;
		}
	}
}

export {};
