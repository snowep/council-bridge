import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
import { apiClient } from '@shared/api/client';
import type { CouncilSeat, Persona, RuntimePersonaAssignment } from '@shared/types/api';
import { CouncilChatPanel } from '../components/CouncilChatPanel';
import { CouncilSeat as CouncilSeatComponent } from '../components/CouncilSeat';
import type { CouncilPresenceState } from '../components/CouncilPresenceTypes';
import { PRESENCE_CONFIG } from '../components/CouncilPresenceTypes';

// Calculate position on a circle for seats
const getSeatPosition = (index: number, total: number, radius: number, centerX: number, centerY: number) => {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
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

// Circular Council Chamber Component
interface CouncilChamberProps {
  seats: CouncilSeat[];
  personas: Persona[];
  runtimeAssignments: RuntimePersonaAssignment[];
  activeSpeakerId: string | null;
  presenceMap: Record<string, CouncilPresenceState>;
  focusedSeatIndex: number;
  onFocusSeat: (index: number) => void;
  onActivateSeat: (seat: CouncilSeat) => void;
  isMobile: boolean;
  isTablet: boolean;
}

const CouncilChamber: React.FC<CouncilChamberProps> = ({
  seats,
  personas,
  runtimeAssignments,
  activeSpeakerId,
  presenceMap,
  focusedSeatIndex,
  onFocusSeat,
  onActivateSeat,
  isMobile,
  isTablet,
}) => {
  const { width, height, centerX, centerY, outerRadius, innerRadius } = getChamberDimensions(isMobile, isTablet);

  // Sort seats in logical order (1-11) for DOM/keyboard navigation, not visual position
  const sortedSeats = useMemo(() => {
    const founderSeats = seats.filter(s => s.is_founder).sort((a, b) => a.seat_id.localeCompare(b.seat_id));
    const regularSeats = seats.filter(s => !s.is_founder).sort((a, b) => a.seat_id.localeCompare(b.seat_id));
    return [...founderSeats, ...regularSeats].slice(0, 11);
  }, [seats]);

  // Calculate positions for visual layout (separate from DOM order)
  const seatPositions = useMemo(() => {
    const positions: { seat: CouncilSeat; x: number; y: number; visualIndex: number }[] = [];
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

  const chamberRef = useRef<HTMLDivElement>(null);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent, seatIndex: number) => {
    const totalSeats = sortedSeats.length;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        onFocusSeat((seatIndex + 1) % totalSeats);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        onFocusSeat((seatIndex - 1 + totalSeats) % totalSeats);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        onActivateSeat(sortedSeats[seatIndex]);
        break;
      case 'Home':
        e.preventDefault();
        onFocusSeat(0);
        break;
      case 'End':
        e.preventDefault();
        onFocusSeat(totalSeats - 1);
        break;
      default:
        break;
    }
  };

  // Presence legend with text labels (not color-only)
  const presenceLegendItems = [
    { state: 'speaking' as CouncilPresenceState, label: 'Speaking' },
    { state: 'listening' as CouncilPresenceState, label: 'Listening' },
    { state: 'waiting' as CouncilPresenceState, label: 'Waiting' },
    { state: 'idle' as CouncilPresenceState, label: 'Idle' },
    { state: 'vacant' as CouncilPresenceState, label: 'Vacant' },
  ];

  return (
    <Box
      ref={chamberRef}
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
        // Touch-friendly on mobile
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

        // Accessible seat description
        const presenceConfig = presence ? PRESENCE_CONFIG[presence] : { label: 'Unknown', color: '#757575' };
        const seatAriaLabel = `${seat.name}${persona ? `, ${persona.name}` : ''}${seat.status === 'vacant' || !persona ? ', vacant' : ''}, ${presenceConfig.label}${activeSpeakerId === seat.seat_id ? ', active speaker' : ''}`;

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
            <CouncilSeatComponent
              seat={seat}
              persona={persona}
              runtimeAssignment={runtimeAssignment}
              presence={presence}
              activeSpeakerId={activeSpeakerId}
              onClick={() => onActivateSeat(seat)}
              onFocus={() => onFocusSeat(logicalIndex)}
              onKeyDown={(e) => handleKeyDown(e, logicalIndex)}
              tabIndex={isFocused ? 0 : -1}
              isFocused={isFocused}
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
          const config = PRESENCE_CONFIG[state];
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

      {/* Responsive hint - shows on mobile with keyboard navigation */}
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

const CouncilPage: React.FC = () => {
  const [seats, setSeats] = useState<SectionState<CouncilSeat[]>>({ data: [], loading: true, error: null });
  const [personas, setPersonas] = useState<SectionState<Persona[]>>({ data: [], loading: true, error: null });
  const [runtimeAssignments, setRuntimeAssignments] = useState<SectionState<RuntimePersonaAssignment[]>>({ data: [], loading: true, error: null });
  // Active speaker state - will be driven by backend when available (Task 4)
  const [activeSpeakerId] = useState<string | null>(null);
  const [presenceMap, setPresenceMap] = useState<Record<string, CouncilPresenceState>>({});

  // Keyboard navigation state
  const [focusedSeatIndex, setFocusedSeatIndex] = useState<number>(0);

  // Responsive breakpoints
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));

  // Handle seat activation (open chat, trigger speaking, etc.)
  const handleActivateSeat = useCallback((seat: CouncilSeat) => {
    // If chat panel is visible, scroll to seat in chat history
    // Future: Trigger speaking indicator on backend
    console.log('Seat activated:', seat.name, seat.seat_id);
  }, []);

  // Focus seat for keyboard navigation
  const handleFocusSeat = useCallback((index: number) => {
    setFocusedSeatIndex(index);
  }, []);

  const fetchSeats = useCallback(async () => {
    setSeats(prev => ({ ...prev, loading: true, error: null }));
    try {
      const response = await apiClient.get<{ seats: CouncilSeat[] }>('/api/council/seats');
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

      {/* Chat Panel */}
      <CouncilChatPanel seats={seats.data} />
    </Box>
  );
};

export default CouncilPage;