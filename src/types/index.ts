export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  avatar_initials: string;
  color: string;
}

export interface Customer {
  id: string;
  owner_name: string;
  email: string;
  phone: string;
}

export type PetType = 'Dog' | 'Cat' | 'Other';
export type AppointmentStatus = 'Confirmed' | 'Completed' | 'Cancelled';

export interface Appointment {
  id: string;
  doctor_id: string;
  customer_id: string;
  pet_name: string;
  pet_type: PetType;
  reason: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM 24h
  end_time: string; // HH:MM 24h
  status: AppointmentStatus;
  created_at: string;
}

export interface WorkingHours {
  id: string;
  doctor_id: string;
  day_of_week: number; // 0=Sunday, 1=Monday, ..., 6=Saturday
  start_time: string | null;
  end_time: string | null;
  is_working: boolean;
}

export interface BlockedSlot {
  id: string;
  doctor_id: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:MM 24h
  end_time: string; // HH:MM 24h
  reason: string;
}

export interface TimeSlot {
  time: string; // HH:MM 24h
  displayTime: string; // 12h format
  available: boolean;
  appointment?: Appointment;
  blocked?: BlockedSlot;
}

export interface BookingFormData {
  ownerName: string;
  email: string;
  phone: string;
  petName: string;
  petType: PetType;
  reason: string;
}
