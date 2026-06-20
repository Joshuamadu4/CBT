// packages/db/src/database.types.ts
//
// HAND-WRITTEN PLACEHOLDER. Regenerate from the live schema once Docker is
// available:  npm run db:types   (runs `supabase gen types typescript --local`).
// Kept minimal-but-valid so the typed Supabase client compiles.

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

type Timestamptz = string;
type Uuid = string;

export interface Database {
  public: {
    Tables: {
      subjects: {
        Row: { id: Uuid; name: string; created_at: Timestamptz };
        Insert: { id?: Uuid; name: string; created_at?: Timestamptz };
        Update: { id?: Uuid; name?: string; created_at?: Timestamptz };
        Relationships: [];
      };
      topics: {
        Row: { id: Uuid; subject_id: Uuid; name: string; exam_weight: number; created_at: Timestamptz };
        Insert: { id?: Uuid; subject_id: Uuid; name: string; exam_weight?: number; created_at?: Timestamptz };
        Update: { id?: Uuid; subject_id?: Uuid; name?: string; exam_weight?: number; created_at?: Timestamptz };
        Relationships: [];
      };
      questions: {
        Row: {
          id: Uuid; topic_id: Uuid; stem: string; options: Json; answer: string;
          explanation: string; difficulty: 'easy' | 'medium' | 'hard';
          status: 'draft' | 'published'; created_at: Timestamptz;
        };
        Insert: {
          id?: Uuid; topic_id: Uuid; stem: string; options: Json; answer: string;
          explanation?: string; difficulty?: 'easy' | 'medium' | 'hard';
          status?: 'draft' | 'published'; created_at?: Timestamptz;
        };
        Update: {
          id?: Uuid; topic_id?: Uuid; stem?: string; options?: Json; answer?: string;
          explanation?: string; difficulty?: 'easy' | 'medium' | 'hard';
          status?: 'draft' | 'published'; created_at?: Timestamptz;
        };
        Relationships: [];
      };
      question_images: {
        Row: { id: Uuid; question_id: Uuid; storage_path: string };
        Insert: { id?: Uuid; question_id: Uuid; storage_path: string };
        Update: { id?: Uuid; question_id?: Uuid; storage_path?: string };
        Relationships: [];
      };
      profiles: {
        Row: { id: Uuid; full_name: string; target_subjects: Uuid[]; created_at: Timestamptz };
        Insert: { id: Uuid; full_name?: string; target_subjects?: Uuid[]; created_at?: Timestamptz };
        Update: { id?: Uuid; full_name?: string; target_subjects?: Uuid[]; created_at?: Timestamptz };
        Relationships: [];
      };
      attempts: {
        Row: {
          id: Uuid; student_id: Uuid; question_id: Uuid; chosen: string;
          correct: boolean; elapsed_ms: number; ts: Timestamptz;
        };
        Insert: {
          id?: Uuid; student_id: Uuid; question_id: Uuid; chosen: string;
          correct: boolean; elapsed_ms: number; ts?: Timestamptz;
        };
        Update: {
          id?: Uuid; student_id?: Uuid; question_id?: Uuid; chosen?: string;
          correct?: boolean; elapsed_ms?: number; ts?: Timestamptz;
        };
        Relationships: [];
      };
      topic_mastery: {
        Row: { student_id: Uuid; topic_id: Uuid; score: number; attempts: number; updated_at: Timestamptz };
        Insert: { student_id: Uuid; topic_id: Uuid; score: number; attempts?: number; updated_at?: Timestamptz };
        Update: { student_id?: Uuid; topic_id?: Uuid; score?: number; attempts?: number; updated_at?: Timestamptz };
        Relationships: [];
      };
      study_plans: {
        Row: { student_id: Uuid; plan: Json; generated_at: Timestamptz };
        Insert: { student_id: Uuid; plan?: Json; generated_at?: Timestamptz };
        Update: { student_id?: Uuid; plan?: Json; generated_at?: Timestamptz };
        Relationships: [];
      };
      mock_exams: {
        Row: { id: Uuid; subject_set: Uuid[]; config: Json; created_at: Timestamptz };
        Insert: { id?: Uuid; subject_set: Uuid[]; config?: Json; created_at?: Timestamptz };
        Update: { id?: Uuid; subject_set?: Uuid[]; config?: Json; created_at?: Timestamptz };
        Relationships: [];
      };
      mock_results: {
        Row: { id: Uuid; student_id: Uuid; mock_id: Uuid; score: number; breakdown: Json; ts: Timestamptz };
        Insert: { id?: Uuid; student_id: Uuid; mock_id: Uuid; score: number; breakdown?: Json; ts?: Timestamptz };
        Update: { id?: Uuid; student_id?: Uuid; mock_id?: Uuid; score?: number; breakdown?: Json; ts?: Timestamptz };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      difficulty: 'easy' | 'medium' | 'hard';
      question_status: 'draft' | 'published';
    };
    CompositeTypes: Record<string, never>;
  };
}
