import type { Doctor, Customer, Appointment, WorkingHours, BlockedSlot, AppointmentStatus } from '@/types';

const STORAGE_KEYS = {
  DOCTORS: 'pawfect_doctors',
  CUSTOMERS: 'pawfect_customers',
  APPOINTMENTS: 'pawfect_appointments',
  WORKING_HOURS: 'pawfect_working_hours',
  BLOCKED_SLOTS: 'pawfect_blocked_slots',
  ADMIN_SESSION: 'pawfect_admin_session',
} as const;

// Mock Data
const MOCK_DOCTORS: Doctor[] = [
  { id: 'dr-1', name: 'Dr. Sarah Chen', specialty: 'Small Animals', avatar_initials: 'SC', color: '#14B8A6' },
  { id: 'dr-2', name: 'Dr. Marcus Webb', specialty: 'Exotic Pets', avatar_initials: 'MW', color: '#8B5CF6' },
  { id: 'dr-3', name: 'Dr. Emily Park', specialty: 'Surgery', avatar_initials: 'EP', color: '#F59E0B' },
  { id: 'dr-4', name: 'Dr. James Rodriguez', specialty: 'General Practice', avatar_initials: 'JR', color: '#3B82F6' },
  { id: 'dr-5', name: 'Dr. Aisha Patel', specialty: 'Dermatology', avatar_initials: 'AP', color: '#EC4899' },
];

function generateWorkingHours(doctorId: string): WorkingHours[] {
  const days: WorkingHours[] = [];
  for (let day = 0; day <= 6; day++) {
    if (day === 0) {
      days.push({
        id: `wh-${doctorId}-sun`,
        doctor_id: doctorId,
        day_of_week: 0,
        start_time: null,
        end_time: null,
        is_working: false,
      });
    } else if (day === 6) {
      days.push({
        id: `wh-${doctorId}-sat`,
        doctor_id: doctorId,
        day_of_week: 6,
        start_time: '09:00',
        end_time: '14:00',
        is_working: true,
      });
    } else {
      days.push({
        id: `wh-${doctorId}-weekday`,
        doctor_id: doctorId,
        day_of_week: day,
        start_time: '08:00',
        end_time: '18:00',
        is_working: true,
      });
    }
  }
  return days;
}

function getTodayDate(): string {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

function getSampleAppointments(): Appointment[] {
  const today = getTodayDate();
  return [
    {
      id: 'appt-1',
      doctor_id: 'dr-1',
      customer_id: 'cust-1',
      pet_name: 'Buddy',
      pet_type: 'Dog',
      reason: 'Annual checkup and vaccination',
      date: today,
      start_time: '09:00',
      end_time: '09:30',
      status: 'Confirmed',
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'appt-2',
      doctor_id: 'dr-1',
      customer_id: 'cust-2',
      pet_name: 'Whiskers',
      pet_type: 'Cat',
      reason: 'Dental cleaning follow-up',
      date: today,
      start_time: '10:00',
      end_time: '10:30',
      status: 'Completed',
      created_at: new Date(Date.now() - 172800000).toISOString(),
    },
    {
      id: 'appt-3',
      doctor_id: 'dr-2',
      customer_id: 'cust-3',
      pet_name: 'Rex',
      pet_type: 'Dog',
      reason: 'Skin allergy consultation',
      date: today,
      start_time: '11:00',
      end_time: '11:30',
      status: 'Confirmed',
      created_at: new Date(Date.now() - 90000000).toISOString(),
    },
    {
      id: 'appt-4',
      doctor_id: 'dr-3',
      customer_id: 'cust-4',
      pet_name: 'Luna',
      pet_type: 'Cat',
      reason: 'Post-surgery checkup',
      date: today,
      start_time: '14:00',
      end_time: '14:30',
      status: 'Cancelled',
      created_at: new Date(Date.now() - 200000000).toISOString(),
    },
    {
      id: 'appt-5',
      doctor_id: 'dr-4',
      customer_id: 'cust-5',
      pet_name: 'Charlie',
      pet_type: 'Dog',
      reason: 'Limping on back leg',
      date: today,
      start_time: '15:30',
      end_time: '16:00',
      status: 'Confirmed',
      created_at: new Date(Date.now() - 150000000).toISOString(),
    },
  ];
}

function getSampleCustomers(): Customer[] {
  return [
    { id: 'cust-1', owner_name: 'Jane Smith', email: 'jane@email.com', phone: '(555) 123-4567' },
    { id: 'cust-2', owner_name: 'Bob Jones', email: 'bob@email.com', phone: '(555) 234-5678' },
    { id: 'cust-3', owner_name: 'Alice Wong', email: 'alice@email.com', phone: '(555) 345-6789' },
    { id: 'cust-4', owner_name: 'Carol White', email: 'carol@email.com', phone: '(555) 456-7890' },
    { id: 'cust-5', owner_name: 'Dave Miller', email: 'dave@email.com', phone: '(555) 567-8901' },
  ];
}

function getInitialBlockedSlots(): BlockedSlot[] {
  const today = getTodayDate();
  return MOCK_DOCTORS.flatMap((doctor) => ({
    id: `block-${doctor.id}-lunch`,
    doctor_id: doctor.id,
    date: today,
    start_time: '12:00',
    end_time: '13:00',
    reason: 'Lunch break',
  }));
}

// Initialize data
function initializeData(): void {
  if (!localStorage.getItem(STORAGE_KEYS.DOCTORS)) {
    localStorage.setItem(STORAGE_KEYS.DOCTORS, JSON.stringify(MOCK_DOCTORS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.CUSTOMERS)) {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(getSampleCustomers()));
  }
  if (!localStorage.getItem(STORAGE_KEYS.APPOINTMENTS)) {
    localStorage.setItem(STORAGE_KEYS.APPOINTMENTS, JSON.stringify(getSampleAppointments()));
  }
  if (!localStorage.getItem(STORAGE_KEYS.WORKING_HOURS)) {
    const allHours = MOCK_DOCTORS.flatMap((d) => generateWorkingHours(d.id));
    localStorage.setItem(STORAGE_KEYS.WORKING_HOURS, JSON.stringify(allHours));
  }
  if (!localStorage.getItem(STORAGE_KEYS.BLOCKED_SLOTS)) {
    localStorage.setItem(STORAGE_KEYS.BLOCKED_SLOTS, JSON.stringify(getInitialBlockedSlots()));
  }
}

// Generic CRUD helpers
function getItems<T>(key: string): T[] {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

function setItems<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Doctor operations
export function getDoctors(): Doctor[] {
  initializeData();
  return getItems<Doctor>(STORAGE_KEYS.DOCTORS);
}

export function getDoctorById(id: string): Doctor | undefined {
  return getDoctors().find((d) => d.id === id);
}

// Customer operations
export function getCustomers(): Customer[] {
  return getItems<Customer>(STORAGE_KEYS.CUSTOMERS);
}

export function addCustomer(customer: Omit<Customer, 'id'>): Customer {
  const customers = getCustomers();
  // Check if customer with same email exists
  const existing = customers.find((c) => c.email === customer.email);
  if (existing) {
    return existing;
  }
  const newCustomer: Customer = {
    ...customer,
    id: generateId('cust'),
  };
  customers.push(newCustomer);
  setItems(STORAGE_KEYS.CUSTOMERS, customers);
  return newCustomer;
}

// Appointment operations
export function getAppointments(): Appointment[] {
  return getItems<Appointment>(STORAGE_KEYS.APPOINTMENTS);
}

export function getAppointmentsByDoctorAndDate(doctorId: string, date: string): Appointment[] {
  return getAppointments().filter(
    (a) => a.doctor_id === doctorId && a.date === date
  );
}

export function getAppointmentsByDate(date: string): Appointment[] {
  return getAppointments().filter((a) => a.date === date);
}

export function addAppointment(appointment: Omit<Appointment, 'id' | 'created_at'>): Appointment {
  const appointments = getAppointments();
  const newAppointment: Appointment = {
    ...appointment,
    id: generateId('appt'),
    created_at: new Date().toISOString(),
  };
  appointments.push(newAppointment);
  setItems(STORAGE_KEYS.APPOINTMENTS, appointments);
  console.log('Booking confirmed:', JSON.stringify(newAppointment, null, 2));
  return newAppointment;
}

export function updateAppointmentStatus(id: string, status: AppointmentStatus): Appointment | null {
  const appointments = getAppointments();
  const idx = appointments.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  appointments[idx] = { ...appointments[idx], status };
  setItems(STORAGE_KEYS.APPOINTMENTS, appointments);
  return appointments[idx];
}

export function rescheduleAppointment(id: string, newDate: string, newStartTime: string, newEndTime: string): Appointment | null {
  const appointments = getAppointments();
  const idx = appointments.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  appointments[idx] = { ...appointments[idx], date: newDate, start_time: newStartTime, end_time: newEndTime };
  setItems(STORAGE_KEYS.APPOINTMENTS, appointments);
  return appointments[idx];
}

// Working hours operations
export function getWorkingHours(): WorkingHours[] {
  return getItems<WorkingHours>(STORAGE_KEYS.WORKING_HOURS);
}

export function getWorkingHoursForDoctor(doctorId: string): WorkingHours[] {
  return getWorkingHours().filter((wh) => wh.doctor_id === doctorId);
}

// Blocked slot operations
export function getBlockedSlots(): BlockedSlot[] {
  return getItems<BlockedSlot>(STORAGE_KEYS.BLOCKED_SLOTS);
}

export function getBlockedSlotsForDoctorAndDate(doctorId: string, date: string): BlockedSlot[] {
  return getBlockedSlots().filter(
    (b) => b.doctor_id === doctorId && b.date === date
  );
}

export function addBlockedSlot(slot: Omit<BlockedSlot, 'id'>): BlockedSlot {
  const slots = getBlockedSlots();
  const newSlot: BlockedSlot = {
    ...slot,
    id: generateId('block'),
  };
  slots.push(newSlot);
  setItems(STORAGE_KEYS.BLOCKED_SLOTS, slots);
  return newSlot;
}

export function removeBlockedSlot(id: string): boolean {
  const slots = getBlockedSlots();
  const filtered = slots.filter((s) => s.id !== id);
  if (filtered.length === slots.length) return false;
  setItems(STORAGE_KEYS.BLOCKED_SLOTS, filtered);
  return true;
}

export function toggleBlockedSlot(doctorId: string, date: string, startTime: string, endTime: string, reason: string): { action: 'added' | 'removed'; slot?: BlockedSlot } {
  const existing = getBlockedSlots().find(
    (b) => b.doctor_id === doctorId && b.date === date && b.start_time === startTime && b.end_time === endTime
  );
  if (existing) {
    removeBlockedSlot(existing.id);
    return { action: 'removed' };
  }
  const newSlot = addBlockedSlot({ doctor_id: doctorId, date, start_time: startTime, end_time: endTime, reason });
  return { action: 'added', slot: newSlot };
}

// Admin session
export function isAdminLoggedIn(): boolean {
  const session = localStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);
  if (!session) return false;
  try {
    const parsed = JSON.parse(session);
    return parsed.loggedIn === true && parsed.expiresAt > Date.now();
  } catch {
    return false;
  }
}

export function loginAdmin(username: string, password: string): boolean {
  if (username === 'admin' && password === 'password123') {
    const session = {
      loggedIn: true,
      username,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    };
    localStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(session));
    return true;
  }
  return false;
}

export function logoutAdmin(): void {
  localStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
}

// Generate time slots for a doctor on a date
export function generateTimeSlots(doctorId: string, date: string): { time: string; displayTime: string; available: boolean; appointment?: Appointment; blocked?: BlockedSlot }[] {
  const dayOfWeek = new Date(date).getDay();
  const workingHours = getWorkingHoursForDoctor(doctorId).find((wh) => wh.day_of_week === dayOfWeek);
  
  if (!workingHours || !workingHours.is_working || !workingHours.start_time || !workingHours.end_time) {
    return [];
  }

  const appointments = getAppointmentsByDoctorAndDate(doctorId, date);
  const blockedSlots = getBlockedSlotsForDoctorAndDate(doctorId, date);

  const slots: { time: string; displayTime: string; available: boolean; appointment?: Appointment; blocked?: BlockedSlot }[] = [];

  const [startHour, startMin] = workingHours.start_time.split(':').map(Number);
  const [endHour, endMin] = workingHours.end_time.split(':').map(Number);

  let currentHour = startHour;
  let currentMin = startMin;

  while (currentHour < endHour || (currentHour === endHour && currentMin < endMin)) {
    const timeStr = `${String(currentHour).padStart(2, '0')}:${String(currentMin).padStart(2, '0')}`;
    
    // Format display time in 12h format
    const displayHour = currentHour % 12 || 12;
    const displayPeriod = currentHour >= 12 ? 'PM' : 'AM';
    const displayTime = `${displayHour}:${String(currentMin).padStart(2, '0')} ${displayPeriod}`;

    const appointment = appointments.find((a) => a.start_time === timeStr);
    const blocked = blockedSlots.find((b) => {
      const [bStartH, bStartM] = b.start_time.split(':').map(Number);
      const [bEndH, bEndM] = b.end_time.split(':').map(Number);
      const slotMinutes = currentHour * 60 + currentMin;
      const blockStartMinutes = bStartH * 60 + bStartM;
      const blockEndMinutes = bEndH * 60 + bEndM;
      return slotMinutes >= blockStartMinutes && slotMinutes < blockEndMinutes;
    });

    slots.push({
      time: timeStr,
      displayTime,
      available: !appointment && !blocked,
      appointment,
      blocked,
    });

    currentMin += 30;
    if (currentMin >= 60) {
      currentMin -= 60;
      currentHour += 1;
    }
  }

  return slots;
}

// Reset all data to initial mock state (useful for testing)
export function resetAllData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  initializeData();
}

// Initialize on module load
initializeData();
