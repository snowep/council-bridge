// Council Presence State Types
// Separated from member identity model - driven by real application state when available

export type CouncilPresenceState = 'speaking' | 'listening' | 'waiting' | 'idle' | 'vacant';

export interface CouncilMemberPresence {
  seatId: string;
  personaId?: string;
  state: CouncilPresenceState;
  updatedAt: string;
}

// Default neutral presence - used when backend doesn't expose presence state
export const createDefaultPresence = (seatId: string, personaId?: string): CouncilMemberPresence => ({
  seatId,
  personaId,
  state: 'idle',
  updatedAt: new Date().toISOString(),
});

// Presence state configuration for visual representation
export const PRESENCE_CONFIG: Record<CouncilPresenceState, {
  label: string;
  color: string;
  icon: string;
  pulse: boolean;
  emphasis: boolean;
}> = {
  speaking: {
    label: 'Speaking',
    color: '#ff6b00',
    icon: '🎙️',
    pulse: true,
    emphasis: true,
  },
  listening: {
    label: 'Listening',
    color: '#00c853',
    icon: '👂',
    pulse: false,
    emphasis: false,
  },
  waiting: {
    label: 'Waiting',
    color: '#ffd600',
    icon: '⏳',
    pulse: true,
    emphasis: false,
  },
  idle: {
    label: 'Idle',
    color: '#757575',
    icon: '○',
    pulse: false,
    emphasis: false,
  },
  vacant: {
    label: 'Vacant',
    color: '#616161',
    icon: '□',
    pulse: false,
    emphasis: false,
  },
};