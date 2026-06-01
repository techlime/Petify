import { z } from 'zod';

export const bookingFormSchema = z.object({
  ownerName: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens and apostrophes'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits')
    .regex(/^[\d\s\-\(\)\+\.]+$/, 'Please enter a valid phone number'),
  petName: z
    .string()
    .min(1, 'Pet name is required')
    .max(50, 'Pet name is too long'),
  petType: z.enum(['Dog', 'Cat', 'Other']),
  reason: z
    .string()
    .min(5, 'Please provide a brief reason (at least 5 characters)')
    .max(500, 'Reason is too long'),
});

export type BookingFormSchema = z.infer<typeof bookingFormSchema>;

export const adminLoginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export type AdminLoginSchema = z.infer<typeof adminLoginSchema>;

export function validateField<T extends Record<string, unknown>>(
  schema: z.ZodSchema<T>,
  field: keyof T,
  value: unknown
): string | undefined {
  const partialSchema = z.object({
    [field]: (schema as z.ZodObject<z.ZodRawShape>).shape[field as string],
  });
  const result = partialSchema.safeParse({ [field]: value });
  if (!result.success) {
    return result.error.issues[0]?.message;
  }
  return undefined;
}
