'use client';
import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Button,
  Typography,
  Alert,
  InputLabel,
  Select,
  MenuItem,
  FormControl,
} from '@mui/material';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/auth-context';

interface SeatOption { value: string; label: string; }
interface StaffOption { value: string; label: string; }
interface DivisionOption { value: string; label: string; }

const OWNER_TYPE_OPTIONS = [
  { value: 'founder', label: 'Founder' },
  { value: 'seat', label: 'Council Seat' },
  { value: 'staff', label: 'Staff Agent' },
  { value: 'division', label: 'Division' },
];

// Hermes removed from new-login runtime options per Task 002
const RUNTIME_OPTIONS = [
  { value: 'claude', label: 'Claude Code' },
];

const getOwnerIdOptions = (type: string, seats: SeatOption[], staff: StaffOption[], divisions: DivisionOption[]) => {
  switch (type) {
    case 'founder': return [{ value: 'founder', label: 'Founder' }];
    case 'seat': return seats;
    case 'staff': return staff;
    case 'division': return divisions;
    default: return [];
  }
};

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, loginError, clearLoginError } = useAuth();
  const [ownerType, setOwnerType] = useState<'founder' | 'seat' | 'staff' | 'division'>('founder');
  const [ownerId, setOwnerId] = useState('founder');
  const [runtime, setRuntime] = useState<'claude'>('claude');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [seatOptions, setSeatOptions] = useState<SeatOption[]>([]);
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [divisionOptions, setDivisionOptions] = useState<DivisionOption[]>([]);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [seatsRes, staffRes, divisionsRes] = await Promise.allSettled([
          fetch('/api/council/seats').then(r => r.json()).catch(() => ({ seats: [] })),
          fetch('/api/staff').then(r => r.json()).catch(() => ({ staff: [] })),
          fetch('/api/divisions').then(r => r.json()).catch(() => ({ divisions: [] })),
        ]);
        // Map backend responses to { value, label } format
        setSeatOptions(
          (seatsRes.status === 'fulfilled' && seatsRes.value?.seats ? seatsRes.value.seats : []).map((s: any) => ({
            value: s.seat_id,
            label: s.name || s.seat_id,
          }))
        );
        setStaffOptions(
          (staffRes.status === 'fulfilled' && staffRes.value?.staff ? staffRes.value.staff : []).map((s: any) => ({
            value: s.staff_id,
            label: s.name || s.staff_id,
          }))
        );
        setDivisionOptions(
          (divisionsRes.status === 'fulfilled' && divisionsRes.value?.divisions ? divisionsRes.value.divisions : []).map((d: any) => ({
            value: d.division_id,
            label: d.name || d.division_id,
          }))
        );
      } catch {
        // Keep empty arrays on error
      }
    };
    fetchOptions();
  }, []);

  useEffect(() => {
    const options = getOwnerIdOptions(ownerType, seatOptions, staffOptions, divisionOptions);
    if (options.length > 0) {
      setOwnerId(options[0].value);
    }
  }, [ownerType, seatOptions, staffOptions, divisionOptions]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    // Validate owner ID belongs to selected owner type
    const validOwnerIds = getOwnerIdOptions(ownerType, seatOptions, staffOptions, divisionOptions);
    const selectedOwner = validOwnerIds.find(opt => opt.value === ownerId);

    if (!selectedOwner) {
      setError(`Selected owner ID "${ownerId}" is not valid for owner type "${ownerType}"`);
      setSubmitting(false);
      return;
    }

    try {
      await login(ownerType, ownerId, runtime);
      clearLoginError();
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
      // Do NOT navigate on failed login - keep user on login page
      // Error is displayed above via the error state
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: 'grey.50' }}>
      <Card sx={{ maxWidth: 420, width: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, gutterBottom: 1 }}>
              Council Bridge
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Sign in to access the command center
            </Typography>
          </Box>

          {loginError && (
            <Alert severity="error" sx={{ mb: 3 }} aria-live="polite">
              {loginError}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            {error && (
              <Alert severity="error" sx={{ mb: 3 }} aria-live="polite">
                {error}
              </Alert>
            )}

            <FormControl fullWidth sx={{ mb: 2 }} size="small">
              <InputLabel id="owner-type-label">Account Type</InputLabel>
              <Select
                labelId="owner-type-label"
                value={ownerType}
                label="Account Type"
                name="owner_type"
                onChange={(e) => setOwnerType(e.target.value as 'founder' | 'seat' | 'staff' | 'division')}
              >
                {OWNER_TYPE_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth sx={{ mb: 2 }} size="small">
              <InputLabel id="owner-id-label">Account ID</InputLabel>
              <Select
                labelId="owner-id-label"
                value={ownerId}
                label="Account ID"
                name="owner_id"
                onChange={(e) => setOwnerId(e.target.value)}
              >
                {getOwnerIdOptions(ownerType, seatOptions, staffOptions, divisionOptions).map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth sx={{ mb: 3 }} size="small">
              <InputLabel id="runtime-label">Runtime</InputLabel>
              <Select
                labelId="runtime-label"
                value={runtime}
                label="Runtime"
                name="runtime"
                onChange={(e) => setRuntime(e.target.value)}
              >
                {RUNTIME_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={submitting || isLoading}
              startIcon={(submitting || isLoading) && <span />}
            >
              {submitting || isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              Preset development accounts — no credentials required
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Account Types: founder, seat, staff, division
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
              Runtime: Claude Code only (Hermes preserved in database, not for new logins)
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}