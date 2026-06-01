import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router';
import {
  PawPrint,
  ChevronDown,
  CalendarDays,
  CalendarX,
  X,
  AlertCircle,
  CheckCircle,
  User,
  Mail,
  Phone,
  Dog,
  Cat,
  HelpCircle,
  FileText,
  Shield,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { Doctor, TimeSlot, PetType, BookingFormData } from '@/types';
import {
  getDoctors,
  generateTimeSlots,
  addAppointment,
  addCustomer,
} from '@/lib/db';
import { bookingFormSchema, validateField } from '@/lib/validation';

export default function BookingPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookedAppointment, setBookedAppointment] = useState<{
    date: string;
    time: string;
    doctor: string;
    pet: string;
    petType: string;
  } | null>(null);

  // Form state
  const [formData, setFormData] = useState<BookingFormData>({
    ownerName: '',
    email: '',
    phone: '',
    petName: '',
    petType: 'Dog',
    reason: '',
  });
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof BookingFormData, string>>>({});
  const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setDoctors(getDoctors());
  }, []);

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      const slots = generateTimeSlots(selectedDoctor, selectedDate);
      setTimeSlots(slots);
    } else {
      setTimeSlots([]);
    }
  }, [selectedDoctor, selectedDate]);

  const handleDoctorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDoctor(e.target.value);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  const handleSlotClick = (slot: TimeSlot) => {
    if (!slot.available) return;
    setSelectedSlot(slot);
    setShowModal(true);
    setBookingSuccess(false);
    setFormData({
      ownerName: '',
      email: '',
      phone: '',
      petName: '',
      petType: 'Dog',
      reason: '',
    });
    setFormErrors({});
    setTouchedFields(new Set());
  };

  const handleFieldChange = (field: keyof BookingFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touchedFields.has(field)) {
      const error = validateField(bookingFormSchema, field, value);
      setFormErrors((prev) => ({ ...prev, [field]: error }));
    }
  };

  const handleFieldBlur = (field: keyof BookingFormData) => {
    setTouchedFields((prev) => new Set(prev).add(field));
    const error = validateField(bookingFormSchema, field, formData[field]);
    setFormErrors((prev) => ({ ...prev, [field]: error }));
  };

  const handleSubmit = async () => {
    // Validate all fields
    const result = bookingFormSchema.safeParse(formData);
    if (!result.success) {
      const errors: Partial<Record<keyof BookingFormData, string>> = {};
      result.error.issues.forEach((err) => {
        const field = String(err.path[0]) as keyof BookingFormData;
        errors[field] = err.message;
      });
      setFormErrors(errors);
      setTouchedFields(new Set(Object.keys(formData)));
      return;
    }

    if (!selectedDoctor || !selectedDate || !selectedSlot) return;

    setIsSubmitting(true);

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    const doctor = doctors.find((d) => d.id === selectedDoctor);
    if (!doctor) return;

    // Calculate end time (30 min after start)
    const [startH, startM] = selectedSlot.time.split(':').map(Number);
    const endDate = new Date();
    endDate.setHours(startH, startM + 30);
    const endTimeStr = `${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;

    // Create customer first
    const customer = addCustomer({
      owner_name: formData.ownerName,
      email: formData.email,
      phone: formData.phone,
    });

    // Create appointment
    addAppointment({
      doctor_id: selectedDoctor,
      customer_id: customer.id,
      pet_name: formData.petName,
      pet_type: formData.petType,
      reason: formData.reason,
      date: selectedDate,
      start_time: selectedSlot.time,
      end_time: endTimeStr,
      status: 'Confirmed',
    });

    setBookedAppointment({
      date: selectedDate,
      time: selectedSlot.displayTime,
      doctor: doctor.name,
      pet: formData.petName,
      petType: formData.petType,
    });

    setBookingSuccess(true);
    setIsSubmitting(false);

    // Refresh slots
    const slots = generateTimeSlots(selectedDoctor, selectedDate);
    setTimeSlots(slots);
  };

  const closeModal = useCallback(() => {
    setShowModal(false);
    setSelectedSlot(null);
    setBookingSuccess(false);
    setBookedAppointment(null);
  }, []);

  const selectedDoctorData = doctors.find((d) => d.id === selectedDoctor);
  const showSlots = selectedDoctor && selectedDate;

  const getSlotStatusColor = (slot: TimeSlot) => {
    if (slot.blocked) return { bg: 'bg-[var(--amber-50)]', border: 'border-[var(--sage-200)]', dot: 'bg-[var(--amber-400)]', text: 'text-[var(--amber-500)]', label: 'Unavailable' };
    if (slot.appointment) {
      if (slot.appointment.status === 'Confirmed') return { bg: 'bg-[var(--teal-50)]', border: 'border-[var(--sage-200)]', dot: 'bg-[var(--teal-500)]', text: 'text-[var(--teal-600)]', label: 'Booked' };
      if (slot.appointment.status === 'Completed') return { bg: 'bg-[var(--blue-50)]', border: 'border-[var(--sage-200)]', dot: 'bg-[var(--blue-400)]', text: 'text-[var(--blue-500)]', label: 'Completed' };
      if (slot.appointment.status === 'Cancelled') return { bg: 'bg-[var(--red-50)]', border: 'border-[var(--sage-200)]', dot: 'bg-[var(--red-400)]', text: 'text-[var(--red-500)]', label: 'Cancelled' };
    }
    return { bg: 'bg-white', border: 'border-[var(--sage-100)]', dot: 'bg-[var(--teal-500)]', text: 'text-[var(--teal-600)]', label: 'Available' };
  };

  return (
    <div className="min-h-screen bg-[var(--teal-50)]">
      {/* Header */}
      <header className="bg-[var(--teal-50)] border-b border-[var(--sage-100)]">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--teal-500)] flex items-center justify-center">
              <PawPrint className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-[var(--sage-900)]">Pawfect Care</span>
          </div>
          <button
            onClick={() => navigate('/admin')}
            className="flex items-center gap-2 text-sm font-medium text-[var(--sage-500)] hover:text-[var(--teal-600)] transition-colors duration-150"
          >
            <Shield className="w-4 h-4" />
            Admin Login
          </button>
        </div>
      </header>

      {/* Hero */}
      <div className="max-w-[1200px] mx-auto px-6 pt-10 pb-4">
        <h1 className="text-[28px] font-bold text-[var(--sage-900)] leading-tight">
          Book an Appointment
        </h1>
        <p className="text-sm text-[var(--sage-500)] mt-1">
          Schedule a visit with one of our experienced veterinarians
        </p>
      </div>

      {/* Main Content */}
      <div className="max-w-[1200px] mx-auto px-6 pb-16">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Column - Controls */}
          <div className="w-full lg:w-[360px] flex-shrink-0">
            <div className="bg-white rounded-[14px] border border-[var(--sage-100)] shadow-[0_4px_12px_rgba(45,51,40,0.08)] p-6">
              {/* Doctor Selector */}
              <div className="mb-5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sage-500)] mb-2">
                  Select Veterinarian
                </label>
                <div className="relative">
                  <select
                    value={selectedDoctor}
                    onChange={handleDoctorChange}
                    className="w-full appearance-none bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] px-4 py-3 text-sm text-[var(--sage-900)] focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
                  >
                    <option value="">Choose a doctor...</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.name} — {doctor.specialty}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)] pointer-events-none" />
                </div>
              </div>

              {/* Date Picker */}
              <div className="mb-5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--sage-500)] mb-2">
                  Appointment Date
                </label>
                <div className="relative">
                  <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)]" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={handleDateChange}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-4 py-3 text-sm text-[var(--sage-900)] focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
                  />
                </div>
              </div>

              {/* Selected Info Summary */}
              {showSlots && selectedDoctorData && (
                <div className="bg-[var(--teal-50)] rounded-[10px] p-4">
                  <p className="text-sm text-[var(--sage-700)]">
                    Showing slots for{' '}
                    <span className="font-semibold text-[var(--teal-700)]">
                      {selectedDoctorData.name}
                    </span>{' '}
                    on{' '}
                    <span className="font-semibold text-[var(--teal-700)]">
                      {format(parseISO(selectedDate), 'EEEE, MMM d, yyyy')}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Slot Grid */}
          <div className="flex-1">
            {showSlots ? (
              <>
                <div className="mb-4">
                  <h2 className="text-[20px] font-semibold text-[var(--sage-900)]">
                    {format(parseISO(selectedDate), 'EEEE, MMMM d')}
                  </h2>
                  <p className="text-xs text-[var(--sage-500)] mt-0.5">
                    30-minute appointments
                  </p>
                </div>

                {timeSlots.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {timeSlots.map((slot) => {
                      const colors = getSlotStatusColor(slot);
                      return (
                        <button
                          key={slot.time}
                          onClick={() => handleSlotClick(slot)}
                          disabled={!slot.available}
                          className={`${colors.bg} border ${colors.border} rounded-[10px] p-4 text-left transition-all duration-150 ${
                            slot.available
                              ? 'hover:border-[var(--teal-500)] hover:shadow-[0_4px_12px_rgba(45,51,40,0.08)] cursor-pointer'
                              : 'cursor-default opacity-80'
                          }`}
                        >
                          <p className="font-mono-clinic text-sm font-semibold text-[var(--sage-900)]">
                            {slot.displayTime}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <div className={`w-2 h-2 rounded-full ${colors.dot}`} />
                            <span className={`text-xs font-medium ${colors.text}`}>
                              {colors.label}
                            </span>
                          </div>
                          {slot.appointment && (
                            <p className="text-xs text-[var(--sage-500)] mt-1.5 truncate">
                              {slot.appointment.pet_name} ({slot.appointment.pet_type}) — {slot.appointment.reason.slice(0, 30)}
                              {slot.appointment.reason.length > 30 ? '...' : ''}
                            </p>
                          )}
                          {slot.blocked && (
                            <p className="text-xs text-[var(--amber-500)] mt-1.5">
                              {slot.blocked.reason}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white rounded-[14px] border border-[var(--sage-100)] p-12 text-center">
                    <CalendarX className="w-12 h-12 text-[var(--sage-200)] mx-auto mb-3" />
                    <p className="text-sm text-[var(--sage-500)]">
                      No available slots for this date. Please select another date.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-[14px] border border-[var(--sage-100)] p-16 text-center">
                <CalendarX className="w-12 h-12 text-[var(--sage-200)] mx-auto mb-3" />
                <p className="text-sm text-[var(--sage-500)]">
                  Please select a veterinarian and date to view available slots
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          {/* Overlay */}
          <div className="absolute inset-0 bg-[rgba(45,51,40,0.5)] backdrop-blur-sm" />

          {/* Modal */}
          <div className="relative bg-white rounded-[20px] shadow-[0_16px_48px_rgba(45,51,40,0.18)] w-full max-w-[480px] max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200">
            {!bookingSuccess ? (
              <>
                {/* Modal Header */}
                <div className="flex items-start justify-between p-6 pb-4">
                  <div>
                    <h3 className="text-[20px] font-semibold text-[var(--sage-900)]">
                      Book Appointment
                    </h3>
                    <p className="text-sm text-[var(--sage-500)] mt-0.5">
                      {selectedSlot?.displayTime} with {selectedDoctorData?.name}
                    </p>
                  </div>
                  <button
                    onClick={closeModal}
                    className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--sage-100)] transition-colors duration-150"
                  >
                    <X className="w-5 h-5 text-[var(--sage-500)]" />
                  </button>
                </div>

                {/* Form */}
                <div className="px-6 pb-6 space-y-4">
                  {/* Owner Name */}
                  <div>
                    <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
                      Owner Full Name <span className="text-[var(--red-500)]">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)]" />
                      <input
                        type="text"
                        value={formData.ownerName}
                        onChange={(e) => handleFieldChange('ownerName', e.target.value)}
                        onBlur={() => handleFieldBlur('ownerName')}
                        placeholder="Jane Smith"
                        className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-4 py-2.5 text-sm text-[var(--sage-900)] placeholder:text-[var(--sage-500)]/50 focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
                      />
                    </div>
                    {formErrors.ownerName && touchedFields.has('ownerName') && (
                      <div className="flex items-center gap-1 mt-1">
                        <AlertCircle className="w-3 h-3 text-[var(--red-500)]" />
                        <span className="text-xs font-medium text-[var(--red-500)]">{formErrors.ownerName}</span>
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
                      Email Address <span className="text-[var(--red-500)]">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)]" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        onBlur={() => handleFieldBlur('email')}
                        placeholder="jane@email.com"
                        className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-4 py-2.5 text-sm text-[var(--sage-900)] placeholder:text-[var(--sage-500)]/50 focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
                      />
                    </div>
                    {formErrors.email && touchedFields.has('email') && (
                      <div className="flex items-center gap-1 mt-1">
                        <AlertCircle className="w-3 h-3 text-[var(--red-500)]" />
                        <span className="text-xs font-medium text-[var(--red-500)]">{formErrors.email}</span>
                      </div>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
                      Phone Number <span className="text-[var(--red-500)]">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)]" />
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleFieldChange('phone', e.target.value)}
                        onBlur={() => handleFieldBlur('phone')}
                        placeholder="(555) 123-4567"
                        className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-4 py-2.5 text-sm text-[var(--sage-900)] placeholder:text-[var(--sage-500)]/50 focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
                      />
                    </div>
                    {formErrors.phone && touchedFields.has('phone') && (
                      <div className="flex items-center gap-1 mt-1">
                        <AlertCircle className="w-3 h-3 text-[var(--red-500)]" />
                        <span className="text-xs font-medium text-[var(--red-500)]">{formErrors.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* Pet Name */}
                  <div>
                    <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
                      Pet Name <span className="text-[var(--red-500)]">*</span>
                    </label>
                    <div className="relative">
                      <Dog className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sage-500)]" />
                      <input
                        type="text"
                        value={formData.petName}
                        onChange={(e) => handleFieldChange('petName', e.target.value)}
                        onBlur={() => handleFieldBlur('petName')}
                        placeholder="Buddy"
                        className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-4 py-2.5 text-sm text-[var(--sage-900)] placeholder:text-[var(--sage-500)]/50 focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150"
                      />
                    </div>
                    {formErrors.petName && touchedFields.has('petName') && (
                      <div className="flex items-center gap-1 mt-1">
                        <AlertCircle className="w-3 h-3 text-[var(--red-500)]" />
                        <span className="text-xs font-medium text-[var(--red-500)]">{formErrors.petName}</span>
                      </div>
                    )}
                  </div>

                  {/* Pet Type */}
                  <div>
                    <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
                      Pet Type <span className="text-[var(--red-500)]">*</span>
                    </label>
                    <div className="flex gap-2">
                      {(['Dog', 'Cat', 'Other'] as PetType[]).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleFieldChange('petType', type)}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-[10px] text-sm font-medium transition-all duration-150 ${
                            formData.petType === type
                              ? 'bg-[var(--teal-500)] text-white'
                              : 'bg-[var(--sage-100)] text-[var(--sage-700)] hover:bg-[var(--sage-200)]'
                          }`}
                        >
                          {type === 'Dog' && <Dog className="w-4 h-4" />}
                          {type === 'Cat' && <Cat className="w-4 h-4" />}
                          {type === 'Other' && <HelpCircle className="w-4 h-4" />}
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reason */}
                  <div>
                    <label className="block text-sm font-medium text-[var(--sage-700)] mb-1.5">
                      Reason for Visit <span className="text-[var(--red-500)]">*</span>
                    </label>
                    <div className="relative">
                      <FileText className="absolute left-3 top-3 w-4 h-4 text-[var(--sage-500)]" />
                      <textarea
                        value={formData.reason}
                        onChange={(e) => handleFieldChange('reason', e.target.value)}
                        onBlur={() => handleFieldBlur('reason')}
                        placeholder="Annual checkup, vaccination..."
                        rows={3}
                        className="w-full bg-[var(--sage-50)] border border-[var(--sage-200)] rounded-[10px] pl-10 pr-4 py-2.5 text-sm text-[var(--sage-900)] placeholder:text-[var(--sage-500)]/50 focus:outline-none focus:border-[var(--teal-500)] focus:ring-2 focus:ring-[var(--teal-100)] transition-all duration-150 resize-none"
                      />
                    </div>
                    {formErrors.reason && touchedFields.has('reason') && (
                      <div className="flex items-center gap-1 mt-1">
                        <AlertCircle className="w-3 h-3 text-[var(--red-500)]" />
                        <span className="text-xs font-medium text-[var(--red-500)]">{formErrors.reason}</span>
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="w-full bg-[var(--teal-500)] hover:bg-[var(--teal-600)] disabled:opacity-70 disabled:cursor-not-allowed text-white text-sm font-semibold py-3 rounded-[10px] transition-all duration-150 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Booking...
                      </>
                    ) : (
                      'Confirm Booking'
                    )}
                  </button>
                </div>
              </>
            ) : (
              /* Success Screen */
              <div className="p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-[var(--teal-50)] flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-10 h-10 text-[var(--teal-500)]" />
                </div>
                <h3 className="text-[28px] font-bold text-[var(--sage-900)] mb-2">
                  Booking Confirmed!
                </h3>
                <p className="text-sm text-[var(--sage-500)] mb-6">
                  Your appointment has been scheduled. We've sent a confirmation to your email.
                </p>

                {bookedAppointment && (
                  <div className="bg-[var(--teal-50)] rounded-[10px] p-4 mb-6 text-left">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-[var(--sage-500)]">Date</p>
                        <p className="text-sm font-semibold text-[var(--sage-900)]">
                          {format(parseISO(bookedAppointment.date), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--sage-500)]">Time</p>
                        <p className="text-sm font-semibold text-[var(--sage-900)]">
                          {bookedAppointment.time}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--sage-500)]">Doctor</p>
                        <p className="text-sm font-semibold text-[var(--sage-900)]">
                          {bookedAppointment.doctor}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--sage-500)]">Pet</p>
                        <p className="text-sm font-semibold text-[var(--sage-900)]">
                          {bookedAppointment.pet} ({bookedAppointment.petType})
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  onClick={closeModal}
                  className="w-full bg-[var(--teal-500)] hover:bg-[var(--teal-600)] text-white text-sm font-semibold py-3 rounded-[10px] transition-all duration-150"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
