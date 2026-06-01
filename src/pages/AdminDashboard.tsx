import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import {
  format,
  addDays,
  subDays,
  startOfWeek,
  addWeeks,
  subWeeks,
  isSameDay,
} from 'date-fns';
import {
  PawPrint,
  Calendar,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock,
  MoreVertical,
  CalendarDays,
  Shield,
} from 'lucide-react';
import type { Appointment, AppointmentStatus, Doctor } from '@/types';
import {
  getDoctors,
  getAppointmentsByDate,
  updateAppointmentStatus,
  rescheduleAppointment,
  toggleBlockedSlot,
  logoutAdmin,
  isAdminLoggedIn,
  generateTimeSlots,
} from '@/lib/db';

const STATUS_CONFIG: Record<AppointmentStatus, { bg: string; border: string; text: string; dot: string }> = {
  Confirmed: {
    bg: 'bg-[var(--teal-50)]',
    border: 'border-l-[var(--teal-500)]',
    text: 'text-[var(--teal-700)]',
    dot: 'bg-[var(--teal-500)]',
  },
  Completed: {
    bg: 'bg-[var(--blue-50)]',
    border: 'border-l-[var(--blue-500)]',
    text: 'text-[var(--blue-700)]',
    dot: 'bg-[var(--blue-500)]',
  },
  Cancelled: {
    bg: 'bg-[var(--red-50)]',
    border: 'border-l-[var(--red-500)]',
    text: 'text-[var(--red-700)]',
    dot: 'bg-[var(--red-500)]',
  },
};

const HOURS = Array.from({ length: 21 }, (_, i) => {
  const hour = Math.floor(i / 2) + 8;
  const minute = (i % 2) * 30;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
});

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    appointment: Appointment;
  } | null>(null);
  const [showStatusSubmenu, setShowStatusSubmenu] = useState(false);
  const [showRescheduleSubmenu, setShowRescheduleSubmenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  // Check admin auth
  useEffect(() => {
    if (!isAdminLoggedIn()) {
      navigate('/admin');
    }
  }, [navigate]);

  // Load data
  useEffect(() => {
    setDoctors(getDoctors());
  }, []);

  useEffect(() => {
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    setAppointments(getAppointmentsByDate(dateStr));
  }, [currentDate]);

  // Close context menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
        setShowStatusSubmenu(false);
        setShowRescheduleSubmenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Toast auto-dismiss
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin');
  };

  const goToToday = () => setCurrentDate(new Date());
  const goPrev = () => {
    if (viewMode === 'day') {
      setCurrentDate((d) => subDays(d, 1));
    } else {
      setCurrentDate((d) => subWeeks(d, 1));
    }
  };
  const goNext = () => {
    if (viewMode === 'day') {
      setCurrentDate((d) => addDays(d, 1));
    } else {
      setCurrentDate((d) => addWeeks(d, 1));
    }
  };

  const handleAppointmentClick = (e: React.MouseEvent, appointment: Appointment) => {
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY, appointment });
    setShowStatusSubmenu(false);
    setShowRescheduleSubmenu(false);
  };

  const handleStatusChange = (status: AppointmentStatus) => {
    if (!contextMenu) return;
    updateAppointmentStatus(contextMenu.appointment.id, status);
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    setAppointments(getAppointmentsByDate(dateStr));
    setContextMenu(null);
    setShowStatusSubmenu(false);
    showToast(`Appointment marked as ${status}`);
  };

  const handleReschedule = (newDate: string, newTime: string) => {
    if (!contextMenu) return;
    const [h, m] = newTime.split(':').map(Number);
    const endDate = new Date();
    endDate.setHours(h, m + 30);
    const endTime = `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;
    rescheduleAppointment(contextMenu.appointment.id, newDate, newTime, endTime);
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    setAppointments(getAppointmentsByDate(dateStr));
    setContextMenu(null);
    setShowRescheduleSubmenu(false);
    showToast('Appointment rescheduled');
  };

  const handleToggleBlock = () => {
    if (!contextMenu) return;
    const appt = contextMenu.appointment;
    const result = toggleBlockedSlot(
      appt.doctor_id,
      appt.date,
      appt.start_time,
      appt.end_time,
      'Manual block'
    );
    setContextMenu(null);
    showToast(result.action === 'added' ? 'Slot blocked' : 'Block removed');
  };

  // Stats
  const todayStats = {
    total: appointments.length,
    confirmed: appointments.filter((a) => a.status === 'Confirmed').length,
    completed: appointments.filter((a) => a.status === 'Completed').length,
    cancelled: appointments.filter((a) => a.status === 'Cancelled').length,
  };

  // Get available slots for reschedule
  const getAvailableRescheduleSlots = (doctorId: string, currentApptId: string) => {
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    const slots = generateTimeSlots(doctorId, dateStr);
    return slots
      .filter((s) => s.available || (s.appointment && s.appointment.id === currentApptId))
      .slice(0, 6);
  };

  // Get week days for week view
  const getWeekDays = () => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  };

  const formatTimeDisplay = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    const hour = h % 12 || 12;
    const period = h >= 12 ? 'PM' : 'AM';
    return `${hour}:${String(m).padStart(2, '0')} ${period}`;
  };

  const getAppointmentForSlot = (doctorId: string, time: string) => {
    return appointments.find(
      (a) => a.doctor_id === doctorId && a.start_time === time
    );
  };

  const getAppointmentsForWeekDay = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return getAppointmentsByDate(dateStr);
  };

  return (
    <div className="min-h-screen bg-[var(--sage-50)] flex">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-[100] bg-[var(--sage-900)] text-white text-sm font-medium px-4 py-3 rounded-[10px] shadow-[0_8px_24px_rgba(45,51,40,0.12)] animate-in slide-in-from-right fade-in duration-200">
          {toast}
        </div>
      )}

      {/* Sidebar */}
      <aside
        className={`bg-[var(--sage-900)] flex-shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-[240px]'
        }`}
      >
        <div className="p-4 flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8 px-2">
            <div className="w-10 h-10 rounded-full bg-[var(--teal-500)] flex items-center justify-center flex-shrink-0">
              <PawPrint className="w-5 h-5 text-white" />
            </div>
            {!sidebarCollapsed && (
              <span className="text-white font-semibold text-base">Pawfect Care</span>
            )}
          </div>

          {/* Nav Items */}
          <nav className="flex-1 space-y-1">
            <button
              className="w-full flex items-center gap-3 px-4 py-3 rounded-[10px] bg-[var(--teal-500)] text-white transition-colors duration-150"
            >
              <Calendar className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="text-sm font-medium">Appointments</span>}
            </button>
            <button
              onClick={() => showToast('Doctors management coming soon')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[var(--sage-500)] hover:bg-white/5 hover:text-white transition-colors duration-150"
            >
              <Users className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="text-sm font-medium">Doctors</span>}
            </button>
            <button
              onClick={() => showToast('Settings coming soon')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[var(--sage-500)] hover:bg-white/5 hover:text-white transition-colors duration-150"
            >
              <Settings className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="text-sm font-medium">Settings</span>}
            </button>
          </nav>

          {/* Bottom */}
          <div className="mt-auto space-y-2">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[var(--sage-500)] hover:bg-white/5 hover:text-white transition-colors duration-150"
            >
              <ChevronLeft
                className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 ${
                  sidebarCollapsed ? 'rotate-180' : ''
                }`}
              />
              {!sidebarCollapsed && <span className="text-sm font-medium">Collapse</span>}
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-[10px] text-[var(--red-400)] hover:bg-white/5 transition-colors duration-150"
            >
              <LogOut className="w-5 h-5 flex-shrink-0" />
              {!sidebarCollapsed && <span className="text-sm font-medium">Logout</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-[var(--sage-100)] flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center gap-4">
            <h2 className="text-[20px] font-semibold text-[var(--sage-900)]">
              Appointment Schedule
            </h2>
            <span className="text-sm text-[var(--sage-500)]">
              {format(currentDate, 'MMMM d, yyyy')}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex bg-[var(--sage-100)] rounded-[10px] p-0.5">
              <button
                onClick={() => setViewMode('day')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-medium transition-all duration-150 ${
                  viewMode === 'day'
                    ? 'bg-[var(--teal-500)] text-white'
                    : 'text-[var(--sage-500)] hover:text-[var(--sage-700)]'
                }`}
              >
                Day
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-medium transition-all duration-150 ${
                  viewMode === 'week'
                    ? 'bg-[var(--teal-500)] text-white'
                    : 'text-[var(--sage-500)] hover:text-[var(--sage-700)]'
                }`}
              >
                Week
              </button>
            </div>

            {/* Navigation */}
            <button
              onClick={goToToday}
              className="px-3 py-1.5 border border-[var(--teal-500)] text-[var(--teal-600)] text-xs font-medium rounded-[10px] hover:bg-[var(--teal-50)] transition-colors duration-150"
            >
              Today
            </button>
            <div className="flex items-center gap-1">
              <button
                onClick={goPrev}
                className="w-8 h-8 flex items-center justify-center rounded-[8px] hover:bg-[var(--sage-100)] transition-colors duration-150"
              >
                <ChevronLeft className="w-4 h-4 text-[var(--sage-700)]" />
              </button>
              <button
                onClick={goNext}
                className="w-8 h-8 flex items-center justify-center rounded-[8px] hover:bg-[var(--sage-100)] transition-colors duration-150"
              >
                <ChevronRight className="w-4 h-4 text-[var(--sage-700)]" />
              </button>
            </div>
          </div>
        </header>

        {/* Stats Bar */}
        <div className="bg-white px-6 py-4 border-b border-[var(--sage-100)]">
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white border border-[var(--sage-100)] rounded-[10px] shadow-[0_1px_2px_rgba(45,51,40,0.05)] p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--teal-50)] flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-[var(--teal-500)]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--sage-900)]">{todayStats.total}</p>
                <p className="text-xs text-[var(--sage-500)]">Today's Appointments</p>
              </div>
            </div>
            <div className="bg-white border border-[var(--sage-100)] rounded-[10px] shadow-[0_1px_2px_rgba(45,51,40,0.05)] p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--teal-50)] flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-[var(--teal-500)]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--sage-900)]">{todayStats.confirmed}</p>
                <p className="text-xs text-[var(--sage-500)]">Confirmed</p>
              </div>
            </div>
            <div className="bg-white border border-[var(--sage-100)] rounded-[10px] shadow-[0_1px_2px_rgba(45,51,40,0.05)] p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--blue-50)] flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-[var(--blue-500)]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--sage-900)]">{todayStats.completed}</p>
                <p className="text-xs text-[var(--sage-500)]">Completed</p>
              </div>
            </div>
            <div className="bg-white border border-[var(--sage-100)] rounded-[10px] shadow-[0_1px_2px_rgba(45,51,40,0.05)] p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--red-50)] flex items-center justify-center">
                <XCircle className="w-5 h-5 text-[var(--red-500)]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--sage-900)]">{todayStats.cancelled}</p>
                <p className="text-xs text-[var(--sage-500)]">Cancelled</p>
              </div>
            </div>
          </div>
        </div>

        {/* Timeline Content */}
        <div className="flex-1 overflow-auto p-6">
          {viewMode === 'day' ? (
            /* Day View */
            <div className="min-w-[600px]">
              {/* Doctor Headers */}
              <div className="flex mb-2 ml-[80px]">
                {doctors.map((doctor) => (
                  <div key={doctor.id} className="flex-1 px-2 py-2 text-center">
                    <div
                      className="w-8 h-8 rounded-full mx-auto mb-1 flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: doctor.color }}
                    >
                      {doctor.avatar_initials}
                    </div>
                    <p className="text-xs font-medium text-[var(--sage-700)] truncate">
                      {doctor.name}
                    </p>
                  </div>
                ))}
              </div>

              {/* Timeline Grid */}
              <div className="relative">
                {HOURS.map((hour, idx) => {
                  const displayHour = (parseInt(hour.split(':')[0]) % 12) || 12;
                  const period = parseInt(hour.split(':')[0]) >= 12 ? 'PM' : 'AM';
                  return (
                    <div key={hour} className="flex" style={{ height: '80px' }}>
                      {/* Time Label */}
                      <div className="w-[80px] flex-shrink-0 pr-3 text-right">
                        <span className="font-mono-clinic text-xs font-medium text-[var(--sage-500)]">
                          {idx % 2 === 0 ? `${displayHour}:00 ${period}` : ''}
                        </span>
                      </div>
                      {/* Doctor Columns */}
                      <div className="flex-1 flex border-t border-[var(--sage-100)]">
                        {doctors.map((doctor) => {
                          const appt = getAppointmentForSlot(doctor.id, hour);
                          const isHalfHour = idx % 2 === 1;
                          return (
                            <div
                              key={doctor.id}
                              className={`flex-1 px-1 relative ${isHalfHour ? 'border-t border-dashed border-[var(--sage-100)]' : ''}`}
                            >
                              {appt && (
                                <button
                                  onClick={(e) => handleAppointmentClick(e, appt)}
                                  className={`absolute left-1 right-1 top-0.5 bottom-0.5 ${STATUS_CONFIG[appt.status].bg} border-l-4 ${STATUS_CONFIG[appt.status].border} rounded-[6px] px-3 py-2 text-left hover:shadow-[0_4px_12px_rgba(45,51,40,0.08)] hover:scale-[1.01] transition-all duration-150 cursor-pointer z-10`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className={`font-mono-clinic text-[11px] ${STATUS_CONFIG[appt.status].text} opacity-70`}>
                                      {formatTimeDisplay(appt.start_time)} - {formatTimeDisplay(appt.end_time)}
                                    </span>
                                    <MoreVertical className="w-3 h-3 text-[var(--sage-500)] opacity-50" />
                                  </div>
                                  <p className={`text-sm font-semibold ${STATUS_CONFIG[appt.status].text} truncate mt-0.5`}>
                                    {appt.pet_name} ({appt.pet_type})
                                  </p>
                                  <p className={`text-xs ${STATUS_CONFIG[appt.status].text} opacity-70 truncate`}>
                                    {appt.reason}
                                  </p>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Week View */
            <div className="min-w-[800px]">
              <div className="grid grid-cols-8 gap-1">
                {/* Header Row */}
                <div className="p-2" />
                {getWeekDays().map((day) => (
                  <div
                    key={day.toISOString()}
                    className={`p-2 text-center rounded-[6px] ${
                      isSameDay(day, new Date()) ? 'bg-[var(--teal-50)]' : ''
                    }`}
                  >
                    <p className="text-xs font-semibold text-[var(--sage-500)] uppercase">
                      {format(day, 'EEE')}
                    </p>
                    <p className={`text-lg font-bold ${isSameDay(day, new Date()) ? 'text-[var(--teal-600)]' : 'text-[var(--sage-900)]'}`}>
                      {format(day, 'd')}
                    </p>
                  </div>
                ))}

                {/* Time Rows */}
                {HOURS.filter((_, i) => i % 2 === 0).map((hour) => {
                  const displayHour = (parseInt(hour.split(':')[0]) % 12) || 12;
                  const period = parseInt(hour.split(':')[0]) >= 12 ? 'PM' : 'AM';
                  return (
                    <div key={hour} className="contents">
                      <div className="p-2 text-right">
                        <span className="font-mono-clinic text-xs font-medium text-[var(--sage-500)]">
                          {displayHour} {period}
                        </span>
                      </div>
                      {getWeekDays().map((day) => {
                        const dayAppointments = getAppointmentsForWeekDay(day).filter(
                          (a) => a.start_time === hour
                        );
                        return (
                          <div
                            key={day.toISOString()}
                            className="p-1 border-t border-[var(--sage-100)] min-h-[60px]"
                          >
                            {dayAppointments.map((appt) => {
                              const doctor = doctors.find((d) => d.id === appt.doctor_id);
                              return (
                                <button
                                  key={appt.id}
                                  onClick={(e) => handleAppointmentClick(e, appt)}
                                  className={`w-full ${STATUS_CONFIG[appt.status].bg} border-l-2 ${STATUS_CONFIG[appt.status].border} rounded-[4px] px-2 py-1 mb-1 text-left hover:shadow-md transition-all duration-150 cursor-pointer`}
                                >
                                  <p className={`text-xs font-semibold ${STATUS_CONFIG[appt.status].text} truncate`}>
                                    {appt.pet_name}
                                  </p>
                                  {doctor && (
                                    <p className="text-[10px] text-[var(--sage-500)] truncate">
                                      {doctor.avatar_initials}
                                    </p>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="bg-white border-t border-[var(--sage-100)] px-6 py-3 flex items-center gap-6 flex-shrink-0">
          <span className="text-xs font-medium text-[var(--sage-500)]">Legend:</span>
          {Object.entries(STATUS_CONFIG).map(([status, config]) => (
            <div key={status} className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${config.dot}`} />
              <span className="text-xs text-[var(--sage-700)]">{status}</span>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[var(--amber-400)]" />
            <span className="text-xs text-[var(--sage-700)]">Blocked</span>
          </div>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          ref={contextMenuRef}
          className="fixed z-50 bg-white rounded-[10px] shadow-[0_8px_24px_rgba(45,51,40,0.12)] py-2 min-w-[200px] animate-in fade-in zoom-in-95 duration-100"
          style={{
            left: Math.min(contextMenu.x, window.innerWidth - 220),
            top: Math.min(contextMenu.y, window.innerHeight - 250),
          }}
        >
          {/* Change Status */}
          <div className="relative">
            <button
              onMouseEnter={() => {
                setShowStatusSubmenu(true);
                setShowRescheduleSubmenu(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--sage-700)] hover:bg-[var(--sage-50)] transition-colors duration-150"
            >
              <CheckCircle className="w-4 h-4 text-[var(--sage-500)]" />
              Change Status
              <ChevronRight className="w-3 h-3 ml-auto text-[var(--sage-500)]" />
            </button>
            {showStatusSubmenu && (
              <div
                className="absolute left-full top-0 bg-white rounded-[10px] shadow-[0_8px_24px_rgba(45,51,40,0.12)] py-2 min-w-[150px] ml-1"
                onMouseLeave={() => setShowStatusSubmenu(false)}
              >
                {(['Confirmed', 'Completed', 'Cancelled'] as AppointmentStatus[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(status)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--sage-700)] hover:bg-[var(--sage-50)] transition-colors duration-150"
                  >
                    <div className={`w-2 h-2 rounded-full ${STATUS_CONFIG[status].dot}`} />
                    {status}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reschedule */}
          <div className="relative">
            <button
              onMouseEnter={() => {
                setShowRescheduleSubmenu(true);
                setShowStatusSubmenu(false);
              }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--sage-700)] hover:bg-[var(--sage-50)] transition-colors duration-150"
            >
              <Clock className="w-4 h-4 text-[var(--sage-500)]" />
              Reschedule
              <ChevronRight className="w-3 h-3 ml-auto text-[var(--sage-500)]" />
            </button>
            {showRescheduleSubmenu && (
              <div
                className="absolute left-full top-0 bg-white rounded-[10px] shadow-[0_8px_24px_rgba(45,51,40,0.12)] py-2 min-w-[180px] ml-1 max-h-[200px] overflow-y-auto"
                onMouseLeave={() => setShowRescheduleSubmenu(false)}
              >
                {getAvailableRescheduleSlots(contextMenu.appointment.doctor_id, contextMenu.appointment.id).map((slot) => (
                  <button
                    key={slot.time}
                    onClick={() => handleReschedule(format(currentDate, 'yyyy-MM-dd'), slot.time)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--sage-700)] hover:bg-[var(--sage-50)] transition-colors duration-150"
                  >
                    <div className="w-2 h-2 rounded-full bg-[var(--teal-500)]" />
                    {slot.displayTime}
                  </button>
                ))}
                {getAvailableRescheduleSlots(contextMenu.appointment.doctor_id, contextMenu.appointment.id).length === 0 && (
                  <p className="px-3 py-2 text-xs text-[var(--sage-500)]">No available slots</p>
                )}
              </div>
            )}
          </div>

          {/* Toggle Block */}
          <button
            onClick={handleToggleBlock}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--sage-700)] hover:bg-[var(--sage-50)] transition-colors duration-150"
          >
            <Shield className="w-4 h-4 text-[var(--sage-500)]" />
            Toggle Block
          </button>

          <div className="border-t border-[var(--sage-100)] my-1" />

          {/* View Details */}
          <button
            onClick={() => {
              setContextMenu(null);
              showToast(`Appointment: ${contextMenu.appointment.pet_name} - ${contextMenu.appointment.reason}`);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--sage-700)] hover:bg-[var(--sage-50)] transition-colors duration-150"
          >
            <Calendar className="w-4 h-4 text-[var(--sage-500)]" />
            View Details
          </button>
        </div>
      )}
    </div>
  );
}
