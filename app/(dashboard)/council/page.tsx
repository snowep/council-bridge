'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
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
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  RefreshOutlined,
  KeyboardArrowLeft,
  KeyboardArrowRight,
} from '@mui/icons-material';
import { useAuth } from '@/components/providers/auth-context';
import { CouncilViewTemplate } from '@/components/templates/council/CouncilViewTemplate';
import { CouncilSeat } from '@/components/organisms/council/CouncilSeat';
import { CouncilChatPanel } from '@/components/organisms/council/CouncilChatPanel';
import type { CouncilSeat as CouncilSeatType, Persona, RuntimePersonaAssignment, DiscussionState } from '@/types/api';
import { apiGet, getErrorMessage } from '@/lib/api-client';

// Calculate position on a circle for seats
const getSeatPosition = (seatId: number, total: number, radius: number, centerX: number, centerY: number) => {
  // Use seatId as a deterministic position
  const baseIndex = seatId % total;
  const angle = (Math.PI * 2 * baseIndex) / total - Math.PI / 2;
  const x = centerX + radius * Math.cos(angle);
  const y = centerY + radius * Math.sin(angle);
  return { x, y };
};

// Responsive chamber dimensions
const getChamberDimensions = (isMobile: boolean, isTablet: boolean) => {
  if (isMobile) {
    return { width: '100%', height: 340, centerX: 170, centerY: 170, outerRadius: 100, innerRadius: 50 };
  }
  if (isTablet) {
    return { width: 480, height: 480, centerX: 240, centerY: 240, outerRadius: 150, innerRadius: 75 };
  }
  return { width: 420, height: 420, centerX: 200, centerY: 200, outerRadius: 130, innerRadius: 65 };
};

const PRESENCE_CONFIG: Record<string, { label: string; color: string }> = {
  idle: { label: 'Idle', color: '#9e9e9e' },
  vacant: { label: 'Vacant', color: '#757575' },
  speaking: { label: 'Speaking', color: '#2196f3' },
};

interface CouncilChamberProps {
  seats: CouncilSeatType[];
  personas: Persona[];
  runtimeAssignments: RuntimePersonaAssignment[];
  activeSeatId: string | null;
  presenceMap: Record<string, string>;
  focusedSeatIndex: number;
  onFocusSeat: (index: number) => void;
  onActivateSeat: (seat: CouncilSeatType) => void;
  isMobile: boolean;
  isTablet: boolean;
}

const CouncilChamber: React.FC<CouncilChamberProps> = ({
  seats,
  personas,
  runtimeAssignments,
  activeSeatId,
  presenceMap,
  focusedSeatIndex,
  onFocusSeat,
  onActivateSeat,
  isMobile,
  isTablet,
}) => {
  const { width, height, centerX, centerY, outerRadius, innerRadius } = getChamberDimensions(isMobile, isTablet);

  // Create placeholder seat for UI when backend has fewer than 11 seats
  const getPlaceholderSeat = (index: number): CouncilSeatType => ({
    seat_id: `placeholder-${index}`,
    name: `Seat ${index + 1}`,
    status: 'vacant',
    is_founder: false,
    description: 'Placeholder - waiting for assignment',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  // Sort seats in logical order (1-11) for DOM/keyboard navigation, not visual position
  // Create placeholder seats if backend returns fewer than 11
  const sortedSeats = useMemo(() => {
    const founderSeats = seats.filter(s => s.is_founder).sort((a, b) => a.seat_id.localeCompare(b.seat_id));
    const regularSeats = seats.filter(s => !s.is_founder).sort((a, b) => a.seat_id.localeCompare(b.seat_id));

    // Total seats needed: 11, include placeholders for missing ones
    const allSeats = [...founderSeats, ...regularSeats];
    const seatCount = Math.min(allSeats.length, 11);

    // Pad with placeholders to ensure 11 total seats
    const paddedSeats = allSeats.slice(0, seatCount);
    while (paddedSeats.length < 11) {
      paddedSeats.push(getPlaceholderSeat(paddedSeats.length));
    }

    return paddedSeats;
  }, [seats]);

  // Calculate positions for visual layout (separate from DOM order)
  const seatPositions = useMemo(() => {
    const positions: { seat: CouncilSeatType; x: number; y: number; visualIndex: number }[] = [];
    const founderSeats = sortedSeats.filter(s => s.is_founder);
    const regularSeats = sortedSeats.filter(s => !s.is_founder);

    founderSeats.forEach((seat, i) => {
      const slotIndex = i % 4;
      const pos = getSeatPosition(slotIndex, 11, outerRadius, centerX, centerY);
      positions.push({ seat, x: pos.x, y: pos.y, visualIndex: i });
    });

    regularSeats.forEach((seat, i) => {
      const slotIndex = (4 + i) % 11;
      const pos = getSeatPosition(slotIndex, 11, outerRadius, centerX, centerY);
      positions.push({ seat, x: pos.x, y: pos.y, visualIndex: 4 + i });
    });

    return positions.slice(0, 11);
  }, [sortedSeats, outerRadius, centerX, centerY]);

  const presenceLegendItems = [
    { state: 'speaking', label: 'Speaking' },
    { state: 'idle', label: 'Idle' },
    { state: 'vacant', label: 'Vacant' },
  ];

  return (
    <Box
      role="list"
      aria-label="Council Chamber seats arranged in a circle"
      sx={{
        position: 'relative',
        width: '100%',
        maxWidth: width,
        height: height,
        margin: '0 auto',
        borderRadius: '50%',
        background: 'radial-gradient(circle at center, #1e1e1e 0%, #121212 100%)',
        border: '2px solid rgba(255, 255, 255, 0.1)',
        boxShadow: '0 0 40px rgba(0, 0, 0, 0.5)',
        overflow: 'visible',
        touchAction: isMobile ? 'manipulation' : 'auto',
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
        aria-hidden="true"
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

      {/* Seat cards arranged in circle - DOM order = logical order for accessibility */}
      {sortedSeats.map((seat, logicalIndex) => {
        const persona = personas.find(p => p.seat_id === seat.seat_id);
        const runtimeAssignment = runtimeAssignments.find(
          a => {
            const p = personas.find(pp => pp.seat_id === seat.seat_id);
            return p?.persona_id === a.persona_id;
          }
        ) ?? null;
        const presence = presenceMap[seat.seat_id];
        const position = seatPositions.find(p => p.seat.seat_id === seat.seat_id);
        const isFocused = logicalIndex === focusedSeatIndex;

        const presenceConfig = PRESENCE_CONFIG[presence ?? 'idle'] ?? { label: 'Unknown', color: '#9e9e9e' };
        const seatAriaLabel = `${seat.name}${persona ? `, ${persona.name}` : ''}${seat.status === 'vacant' || !persona ? ', vacant' : ''}, ${presenceConfig.label}${activeSeatId === seat.seat_id ? ', active speaker' : ''}`;

        return (
          <Box
            key={seat.seat_id}
            role="listitem"
            aria-label={seatAriaLabel}
            sx={{
              position: 'absolute',
              left: position ? `${position.x}px` : '0',
              top: position ? `${position.y}px` : '0',
              transform: 'translate(-50%, -50%)',
              zIndex: isFocused ? 20 : 1,
            }}
          >
            <CouncilSeat
              seat={seat}
              persona={persona}
              runtimeAssignment={runtimeAssignment}
              presence={presence}
              activeSeatId={activeSeatId}
              onClick={() => onActivateSeat(seat)}
              onFocus={() => onFocusSeat(logicalIndex)}
            />
          </Box>
        );
      })}

      {/* Status legend - text + icon + color (not color-only) */}
      <Box
        sx={{
          position: 'absolute',
          bottom: isMobile ? 8 : 16,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: isMobile ? 0.5 : 1.5,
          flexWrap: 'wrap',
          justifyContent: 'center',
          maxWidth: '90%',
          px: 1,
        }}
        role="region"
        aria-label="Presence status legend"
      >
        {presenceLegendItems.map(({ state, label }) => {
          const config = PRESENCE_CONFIG[state] ?? { label: 'Unknown', color: '#9e9e9e' };
          return (
            <Tooltip key={state} title={label} enterDelay={300}>
              <Chip
                label={label}
                size="small"
                variant="outlined"
                sx={{
                  borderColor: config.color,
                  color: config.color,
                  fontWeight: 600,
                  '& .MuiChip-icon': { color: config.color },
                }}
                icon={
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: state === 'vacant' ? 'transparent' : config.color,
                      border: state === 'vacant' ? '1px solid currentColor' : 'none',
                      backgroundImage: state === 'vacant'
                        ? 'repeating-linear-gradient(45deg, transparent, transparent 3px, currentColor 3px, currentColor 6px)'
                        : 'none',
                    }}
                  />
                }
              />
            </Tooltip>
          );
        })}
      </Box>

      {/* Keyboard navigation hint (mobile only) */}
      {isMobile && (
        <Box
          sx={{
            position: 'absolute',
            bottom: -32,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: 1,
            alignItems: 'center',
            color: 'text.secondary',
            fontSize: '0.7rem',
          }}
          aria-hidden="true"
        >
          <KeyboardArrowLeft fontSize="small" /> Navigate seats <KeyboardArrowRight fontSize="small" />
        </Box>
      )}
    </Box>
  );
};

interface SectionState<T> {
  data: T;
  loading: boolean;
  error: string | null;
}

export default function CouncilPage() {
  const router = useRouter();
  const { authContext, isLoading: authLoading } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  const [seats, setSeats] = useState<SectionState<CouncilSeatType[]>>({ data: [], loading: true, error: null });
  const [personas, setPersonas] = useState<SectionState<Persona[]>>({ data: [], loading: true, error: null });
  const [runtimeAssignments, setRuntimeAssignments] = useState<SectionState<RuntimePersonaAssignment[]>>({ data: [], loading: true, error: null });
  const [discussionState, setDiscussionState] = useState<DiscussionState | null>(null);
  const [focusedSeatIndex, setFocusedSeatIndex] = useState<number>(0);

  useEffect(() => {
    if (!authLoading && !authContext) {
      router.push('/login');
    }
  }, [authLoading, authContext, router]);

  // Derive active seat from the actual persona
  const activePersona = personas.data.find(p => p.persona_id === discussionState?.current_speaker_id);
  const activeSeatId = activePersona?.seat_id ?? null;

  // Derive presence from actual backend discussion state
  const derivedPresenceMap = useMemo(() => {
    if (seats.data.length === 0) return {};
    const newPresenceMap: Record<string, string> = {};
    seats.data.forEach(seat => {
      const persona = personas.data.find(p => p.seat_id === seat.seat_id);
      const isVacant = seat.status === 'vacant' || !persona;
      if (isVacant) {
        newPresenceMap[seat.seat_id] = 'vacant';
      } else if (activeSeatId === seat.seat_id) {
        // Active speaker should be 'speaking' for UI consistency with CouncilSeat
        newPresenceMap[seat.seat_id] = 'speaking';
      } else {
        newPresenceMap[seat.seat_id] = 'idle';
      }
    });
    return newPresenceMap;
  }, [seats.data, personas.data, activeSeatId]);

  const handleActivateSeat = useCallback((seat: CouncilSeatType) => {
    console.log('Seat activated:', seat.name, seat.seat_id);
  }, []);

  const handleFocusSeat = useCallback((index: number) => {
    setFocusedSeatIndex(index);
  }, []);

  const fetchSeats = useCallback(async () => {
    setSeats(prev => ({ ...prev, loading: true, error: null }));
    try {
      const response = await apiGet<{ seats: CouncilSeatType[] }>('/api/council/seats');
      setSeats({ data: Array.isArray(response.seats) ? response.seats : [], loading: false, error: null });
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch seats');
      setSeats(prev => ({ ...prev, loading: false, error: message }));
    }
  }, []);

  const fetchPersonas = useCallback(async () => {
    setPersonas(prev => ({ ...prev, loading: true, error: null }));
    try {
      const response = await apiGet<{ data: Persona[] }>('/api/council/personas');
      setPersonas({ data: Array.isArray(response.data) ? response.data : [], loading: false, error: null });
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch personas');
      setPersonas(prev => ({ ...prev, loading: false, error: message }));
    }
  }, []);

  const fetchRuntimeAssignments = useCallback(async () => {
    setRuntimeAssignments(prev => ({ ...prev, loading: true, error: null }));
    try {
      const response = await apiGet<{ data: RuntimePersonaAssignment[] }>('/api/council/runtime-assignments');
      setRuntimeAssignments({ data: Array.isArray(response.data) ? response.data : [], loading: false, error: null });
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to fetch runtime assignments');
      setRuntimeAssignments(prev => ({ ...prev, loading: false, error: message }));
    }
  }, []);

  const handleRefresh = useCallback(() => {
    fetchSeats();
    fetchPersonas();
    fetchRuntimeAssignments();
  }, [fetchSeats, fetchPersonas, fetchRuntimeAssignments]);

  useEffect(() => {
    if (!authContext) return;
    fetchSeats();
    fetchPersonas();
    fetchRuntimeAssignments();
  }, [authContext, fetchSeats, fetchPersonas, fetchRuntimeAssignments]);

  const anyLoading = seats.loading || personas.loading || runtimeAssignments.loading;

  if (authLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!authContext) {
    return null;
  }

  return (
    <CouncilViewTemplate
      mainContent={
        <Box sx={{ flex: 1, minWidth: 0, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', p: 2 }}>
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
                activeSeatId={activeSeatId}
                presenceMap={derivedPresenceMap}
                focusedSeatIndex={focusedSeatIndex}
                onFocusSeat={handleFocusSeat}
                onActivateSeat={handleActivateSeat}
                isMobile={isMobile}
                isTablet={isTablet}
              />
              <Divider sx={{ my: 2, width: '100%', maxWidth: 420 }} />
            </>
          )}
        </Box>
      }
      chatPanel={
        <CouncilChatPanel
          seats={seats.data}
          personas={personas.data}
          onDiscussionStateChange={setDiscussionState}
        />
      }
    />
  );
}