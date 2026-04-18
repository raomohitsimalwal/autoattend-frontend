export interface User {
  username: string;
  name: string;
  role: string;
}

export interface Student {
  student_id: string;
  name: string;
  class_name: string;
  email?: string;
  created_at: string;
}

export interface AttendanceRecord {
  student_id: string;
  name: string;
  class_name: string;
  date: string;
  time: string;
  status: string;
}

export interface DashboardStats {
  total_students: number;
  today_present: number;
  today_absent: number;
  total_attendance: number;
  today: string;
  daily_trend: Array<{ date: string; count: number }>;
}

export interface RecognizeResult {
  matched: boolean;
  already_marked?: boolean;
  student_id?: string;
  name?: string;
  class_name?: string;
  time?: string;
  distance?: number;
  message?: string;
}
