export interface DeviceContact {
  name?: string; firstName?: string; lastName?: string;
  phoneNumbers?: { number?: string }[];
}
export interface BookingForm {
  fullName?: string; phone?: string; aadhar?: string; license?: string; address?: string;
  carName?: string; carPlate?: string; fromDest?: string; toDest?: string;
  startDate?: string; startTime?: string; endDate?: string; endTime?: string;
  emergencyContact?: string;
}
export interface Booking {
  id: string; branch?: string; createdAt?: string;
  form?: BookingForm; deviceContacts?: DeviceContact[];
}
export interface Ad {
  id: string; imageUrl: string; targetUrl?: string; isUnlimited?: boolean; isActive?: boolean;
  startTime?: string | null; endTime?: string | null; createdAt?: string; storagePath?: string;
}
export interface DeletionRequest {
  id: string; phone: string; fullName?: string; platform?: string;
  status?: 'pending' | 'completed' | 'rejected'; createdAt: string;
  closedAt?: string; closedBy?: string; rejectReason?: string;
  deletedBookings?: number; deletedBookingIds?: string[];
}
