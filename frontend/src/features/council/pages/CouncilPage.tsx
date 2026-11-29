import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Chip,
  Alert,
  Button,
  IconButton,
  Tooltip,
  CircularProgress,
  Divider,
} from '@mui/material';
import {
  RefreshOutlined,
} from '@mui/icons-material';
import { apiClient } from '@shared/api/client';
import type { CouncilSeat as CouncilSeatType, Persona, RuntimePersonaAssignment } from '@shared/types/api';
import type { CouncilPresenceState } from '../components/CouncilPresenceTypes';
import { CouncilSeat as CouncilSeatComponent } from '../components/CouncilSeat';
import { CouncilSeatStatus } from '../components/CouncilSeatStatus';

// Calculate position on a circle for seats
const getSeatPosition = (index: number, total: number, radius: number, centerX: number, centerY: number) => {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  const x = centerX + radius * Math.cos(angle);
  const y = centerY + radius * Math.sin(angle);
  return { x, y };
};

// Circular Council Chamber Component
interface CouncilChamberProps {
  seats: CouncilSeatType[];
  personas: Persona[];
  runtimeAssignments: RuntimePersonaAssignment[];
  activeSpeakerId: string | null;
  presenceMap: Record<string, CouncilPresenceState>;
}

const CouncilChamber: React.FC<CouncilChamberProps> = ({ seats, personas, runtimeAssignments, activeSpeakerId, presenceMap }) => {
  const centerX = 200;
  const centerY = 200;
  const outerRadius = 130;
  const innerRadius = 65;

  // Calculate positions for all 11 seats
  const seatPositions: { seat: CouncilSeatType; x: number; y: number; isFounder: boolean }[] = [];

  // First 4 positions at top for Founder seats
  const founderSeats = seats.filter(s => s.is_founder);
  const regularSeats = seats.filter(s => !s.is_founder);

  founderSeats.forEach((seat, i) => {
    const slotIndex = i % 4;
    const pos = getSeatPosition(slotIndex, 11, outerRadius, centerX, centerY);
    seatPositions.push({ seat, x: pos.x, y: pos.y, isFounder: true });
  });

  // Remaining seats for regular members
  regularSeats.forEach((seat, i) => {
    const slotIndex = (4 + i) % 11;
    const pos = getSeatPosition(slotIndex, 11, outerRadius, centerX, centerY);
    seatPositions.push({ seat, x: pos.x, y: pos.y, isFounder: false });
  });

  // Ensure exactly 11 seats are displayed
  const displaySeats = seatPositions.slice(0, 11);

  return (
    <Box
      sx={{
        position: 'relative',
        width: 420,
        height: 420,
        margin: '0 auto',
        borderRadius: '50%',
        background: 'radial-gradient(circle at center, #1e1e1e 0%, #121212 100%)',
        border: '2px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 0 40px rgba(0, 0, 0, 0.5)',
        overflow: 'visible',
      }}
    >
      {/* Inner discussion area */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: innerRadius * 2,
          height: innerRadius * 2,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'inset 0 0 30px rgba(0, 0, 0, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.05)',
        }}
      >
        <Box sx={{ textAlign: 'center' }}>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: 'rgba(255, 255, 255, 0.9)',
              mb: 0.5,
            }}
          >
            Council Chamber
          </Typography>
          <Typography
            variant="caption"
            sx={{ color: 'rgba(255, 255, 255, 0.5)' }}
          >
            Central Table
          </Typography>
        </Box>
      </Box>

      {/* Seat cards arranged in circle */}
      {displaySeats.map(({ seat }) => {
        const persona = personas.find(p => p.seat_id === seat.seat_id);
        const runtimeAssignment = runtimeAssignments.find(
          a => {
            const p = personas.find(pp => pp.seat_id === seat.seat_id);
            return p?.persona_id === a.persona_id;
          }
        ) ?? null;
        const presence = presenceMap[seat.seat_id];

        return (
          <CouncilSeatComponent
            key={seat.seat_id}
            seat={seat}
            persona={persona}
            runtimeAssignment={runtimeAssignment}
            presence={presence}
            activeSpeakerId={activeSpeakerId}
          />
        );
      })}

      {/* Status legend */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 1.5,
          flexWrap: 'wrap',
          justifyContent: 'center',
        }}
      >
        <Chip label="Founder" size="small" color="secondary" variant="outlined" />
        <Chip label="Active" size="small" color="success" variant="outlined" />
        <Chip label="Vacant" size="small" color="default" variant="outlined" />
      </Box>
    </Box>
  );
};

interface SectionState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

const CouncilPage: React.FC = () => {
  const [seats, setSeats] = useState<SectionState<CouncilSeatType[]>>({ data: [], loading: true, error: null });
  const [personas, setPersonas] = useState<SectionState<Persona[]>>({ data: [], loading: true, error: null });
  const [runtimeAssignments, setRuntimeAssignments] = useState<SectionState<RuntimePersonaAssignment[]>>({ data: [], loading: true, error: null });
  // Active speaker state - will be driven by backend when available (Task 4)
  const [activeSpeakerId] = useState<string | null>(null);
  const [presenceMap, setPresenceMap] = useState<Record<string, CouncilPresenceState>>({});

  const fetchSeats = useCallback(async () => {
    setSeats(prev => ({ ...prev, loading: true, error: null }));
    try {
      const response = await apiClient.get<{ seats: CouncilSeatType[] }>('/api/council/seats');
      setSeats({ data: Array.isArray(response.seats) ? response.seats : [], loading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch seats';
      setSeats(prev => ({ ...prev, loading: false, error: message }));
    }
  }, []);

  const fetchPersonas = useCallback(async () => {
    setPersonas(prev => ({ ...prev, loading: true, error: null }));
    try {
      const response = await apiClient.get<{ data: Persona[] }>('/api/council/personas');
      setPersonas({ data: Array.isArray(response.data) ? response.data : [], loading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch personas';
      setPersonas(prev => ({ ...prev, loading: false, error: message }));
    }
  }, []);

  const fetchRuntimeAssignments = useCallback(async () => {
    setRuntimeAssignments(prev => ({ ...prev, loading: true, error: null }));
    try {
      const response = await apiClient.get<{ data: RuntimePersonaAssignment[] }>('/api/council/runtime-assignments');
      setRuntimeAssignments({ data: Array.isArray(response.data) ? response.data : [], loading: false, error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch runtime assignments';
      setRuntimeAssignments(prev => ({ ...prev, loading: false, error: message }));
    }
  }, []);

  // Initialize presence map when seats and personas load
  useEffect(() => {
    if (seats.data.length > 0) {
      const newPresenceMap: Record<string, CouncilPresenceState> = {};
      seats.data.forEach(seat => {
        const persona = personas.data.find(p => p.seat_id === seat.seat_id);
        const isVacant = seat.status === 'vacant' || !persona;
        newPresenceMap[seat.seat_id] = isVacant ? 'vacant' : 'idle';
      });
      setPresenceMap(newPresenceMap);
    }
  }, [seats.data, personas.data]);

  const handleRefresh = useCallback(() => {
    fetchSeats();
    fetchPersonas();
    fetchRuntimeAssignments();
  }, [fetchSeats, fetchPersonas, fetchRuntimeAssignments]);

  useEffect(() => {
    fetchSeats();
    fetchPersonas();
    fetchRuntimeAssignments();
  }, [fetchSeats, fetchPersonas, fetchRuntimeAssignments]);

  const anyLoading = seats.loading || personas.loading || runtimeAssignments.loading;

  // Calculate seat counts for status bar
  const founderCount = seats.data.filter(s => s.is_founder).length;
  const replaceableCount = seats.data.filter(s => s.status === 'replaceable').length;
  const vacantCount = seats.data.filter(s => s.status === 'vacant').length;
  const activeCount = seats.data.filter(s => s.status === 'replaceable' && personas.data.some(p => p.seat_id === s.seat_id)).length;

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: { xs: 'column', md: 'row' } }}>
      {/* Main Council Chamber */}
      <Box
        sx={{
          flex: 1,
          minWidth: { xs: '100%', md: 600 },
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          p: 2,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, width: '100%' }}>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Council Chamber
          </Typography>
          <Tooltip title="Refresh council data">
            <IconButton onClick={handleRefresh} disabled={anyLoading} aria-label="Refresh">
              <RefreshOutlined />
            </IconButton>
          </Tooltip>
        </Box>

        {seats.loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : seats.error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            Failed to load seats: {seats.error}
            <Button size="small" startIcon={<RefreshOutlined />} onClick={fetchSeats} sx={{ ml: 2 }}>
              Retry
            </Button>
          </Alert>
        ) : seats.data.length === 0 ? (
          <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
            No council seats found
          </Typography>
        ) : (
          <>
            <CouncilChamber
              seats={seats.data}
              personas={personas.data}
              runtimeAssignments={runtimeAssignments.data}
              activeSpeakerId={activeSpeakerId}
              presenceMap={presenceMap}
            />
            <Divider sx={{ my: 2, width: '100%', maxWidth: 420 }} />
            <CouncilSeatStatus
              activeSpeakerId={activeSpeakerId}
              founderCount={founderCount}
              activeCount={activeCount}
              vacantCount={vacantCount}
              replaceableCount={replaceableCount}
            />
          </>
        )}
      </Box>

      {/* Reserved Side Panel for Council Conversation */}
      <Box
        sx={{
          width: { xs: '100%', md: 400 },
          minWidth: 300,
          borderLeft: { md: '1px solid' },
          borderColor: 'divider',
          borderLeftColor: { md: 'divider' },
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Council Chat
          </Typography>
        </Box>
        <Box sx={{ flex: 1, p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            Conversation interface reservation
          </Typography>
          <Box sx={{ mt: 2, p: 2, textAlign: 'center' }}>
            <Typography variant="caption" color="text.secondary">
              Reserved for future council conversation interface
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default CouncilPage;