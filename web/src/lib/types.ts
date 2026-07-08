export type User = {
  id: string;
  email: string;
  is_admin: boolean;
  is_verified: boolean;
  has_profile: boolean;
  document_status: "NONE" | "PENDING" | "APPROVED" | "REJECTED" | null;
};

export type Profile = {
  user_id: string;
  name: string;
  school?: string | null;
  bio?: string | null;
  company: string;
  internship_city: string;
  start_date: string;
  end_date: string;
  budget_min: number;
  budget_max: number;
  cleanliness: number;
  sleep_schedule: "EARLY_BIRD" | "FLEXIBLE" | "NIGHT_OWL";
  guests_preference: "OFTEN" | "RARELY" | "NEVER";
  smoking: boolean;
  drinking: "YES" | "OCCASIONALLY" | "NO";
  photo_urls: string[];
};

export type Candidate = {
  profile: Profile;
  score: number;
  reasons: string[];
};

export type Match = {
  id: string;
  other_profile: Profile;
  score: number;
  created_at: string;
  last_message?: string | null;
  last_message_at?: string | null;
  unread_count: number;
};

export type Message = {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at?: string | null;
};

export type AdminDoc = {
  id: string;
  user_email: string;
  user_name?: string | null;
  file_name: string;
  file_url: string;
  file_size: number;
  status: string;
  admin_note?: string | null;
  created_at: string;
};

export type AdminStats = {
  total_users: number;
  verified_users: number;
  pending_documents: number;
  total_matches: number;
  total_messages: number;
  total_swipes: number;
};
